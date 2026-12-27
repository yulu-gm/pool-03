// Offline diffuse interreflection solver. World units are metres, radiance is linear RGB.
// Compiles with clang++ -O3 -ffast-math -std=c++20. No runtime dependency.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <ctime>
#include <thread>
#include <vector>
using namespace std;
using Clock = chrono::steady_clock;
auto epoch = Clock::now();
double timer() { return chrono::duration<double>(Clock::now() - epoch).count(); }
struct V {
  float x, y, z;
  float &operator[](int i) { return i == 0 ? x : (i == 1 ? y : z); }
  float operator[](int i) const { return i == 0 ? x : (i == 1 ? y : z); }
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
  V operator*(float f) const { return {x * f, y * f, z * f}; }
  V operator/(float f) const { return *this * (1 / f); }
  void operator+=(V b) { *this = *this + b; }
  float dot(V b) const { return x * b.x + y * b.y + z * b.z; }
  float len() const { return sqrtf(dot(*this)); }
  V unit() const { return *this / len(); }
};
V vmin(V a, V b) { return {min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)}; }
V vmax(V a, V b) { return {max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)}; }
constexpr float pi = 3.14159265359f, sea = -.115f;
constexpr V white{1, 1, 1};
inline float fract(float x) { return x - floorf(x); }
inline float saturate(float x) { return clamp(x, 0.f, 1.f); }
inline float rand01(unsigned int v) {
  v ^= v >> 16;
  v *= 0x7feb352d;
  v ^= v >> 15;
  v *= 0x846ca68b;
  v ^= v >> 16;
  return (v >> 8) * 5.960464478e-8f;
}
struct Box {
  V l = white * 10000.f, h = white * -10000.f;
  void expand(V p) {
    l = vmin(l, p);
    h = vmax(h, p);
  }
  void join(Box b) {
    expand(b.l);
    expand(b.h);
  }
  float surf() {
    V w = h - l;
    return w.x * w.y + w.x * w.z + w.y * w.z;
  }
};
struct Grid {
  int w, h;
  vector<V> c;
  void make(int i, int j) {
    w = i;
    h = j;
    c.resize(i * j);
  }
  V &at(int i, int j) { return c[w * j + i]; }
  V sample(float u, float v) const {
    float a = clamp(u * w - .5f, 0.f, w - 1.f), b = clamp(v * h - .5f, 0.f, h - 1.f);
    int i = (int)a, j = (int)b, x = min(w - 1, i + 1), y = min(h - 1, j + 1);
    const V *r0 = c.data() + j * w;
    const V *r1 = c.data() + y * w;
    return (r0[i] * (1 + i - a) + r0[x] * (a - i)) * (1 + j - b) +
           (r1[i] * (1 + i - a) + r1[x] * (a - i)) * (b - j);
  }
};
struct Surface {
  V p, u, v, n;
  float w, h, hole;
  int m;
  V base, emission, mid;
  float area;
  Box box;
  bool light, sky;
  Grid direct, flux, scratch, lm;
  vector<int> lights;
};
vector<Surface> surfaces;
vector<int> lamps, indices;
struct Node {
  Box b;
  int l, r, k, c, axis;
};
vector<Node> tree;
struct Geo {
  V p, n, un, vn;
  float w2, h2, hole;
  int id, primary, uaxis, vaxis;
};
vector<Geo> shapes;
int axis(V v) { return abs(v.x) > .9999f ? 0 : abs(v.y) > .9999f ? 1 : abs(v.z) > .9999f ? 2 : -1; }
int build(int l, int r) {
  int id = (int)tree.size();
  tree.push_back({});
  Node t{};
  for (int i = l; i < r; i++)
    t.b.join(surfaces[indices[i]].box);
  int size = r - l;
  if (size <= 3) {
    t.k = l;
    t.c = size;
    for (int i = l; i < r; i++) {
      auto &f = surfaces[indices[i]];
      shapes[i] = {f.p,
                   f.n,
                   f.u * (1 / (f.w * f.w)),
                   f.v * (1 / (f.h * f.h)),
                   f.w * f.w,
                   f.h * f.h,
                   f.hole,
                   indices[i],
                   axis(f.n),
                   axis(f.u.unit()),
                   axis(f.v.unit())};
    }
  } else {
    float best = 1e30;
    int mid = l + size / 2, order = 0;
    vector<float> costs(size);
    for (int k = 0; k < 3; k++) {
      sort(indices.begin() + l, indices.begin() + r, [k](int a, int b) {
        auto va = surfaces[a].mid[k], vb = surfaces[b].mid[k];
        return va == vb ? a < b : va < vb;
      });
      Box pre{}, post{};
      for (int i = l; i < r; i++) {
        pre.join(surfaces[indices[i]].box);
        costs[i - l] = pre.surf() * (i - l + 1);
      }
      for (int i = r - 1; i > l; i--) {
        post.join(surfaces[indices[i]].box);
        float c = costs[i - l - 1] + post.surf() * (r - i);
        if (c < best) {
          best = c;
          mid = i;
          order = k;
        }
      }
    }
    sort(indices.begin() + l, indices.begin() + r, [order](int a, int b) {
      auto va = surfaces[a].mid[order], vb = surfaces[b].mid[order];
      return va == vb ? a < b : va < vb;
    });
    t.l = build(l, mid);
    t.r = build(mid, r);
    t.axis = order;
  }
  tree[id] = t;
  return id;
}
struct Hit {
  int i = -1;
  float t = 1e5f, u = 0, v = 0;
};
template <bool any> inline Hit shoot(V o, V d, float t = 1e4f) {
  const V inv = {1.f / (d.x + 1e-23f), 1.f / (d.y + 1e-23f), 1.f / (d.z + 1e-23f)};
  Hit h;
  h.t = t;
  int q[96], j = 0;
  q[j++] = 0;
  while (j) {
    const Node &b = tree[q[--j]];
    const V a = (b.b.l - o) * inv, c = (b.b.h - o) * inv;
    const V hi = vmax(a, c), lo = vmin(a, c);
    float znear = max(max(lo.x, lo.y), max(lo.z, 0.f)), zfar = min(min(hi.x, hi.y), min(hi.z, h.t));
    if (znear > zfar)
      continue;
    if (!b.c) {
      bool first = d[b.axis] > 0;
      q[j++] = first ? b.r : b.l;
      q[j++] = first ? b.l : b.r;
      continue;
    }
    for (int k = b.k; k < b.k + b.c; k++) {
      const Geo &g = shapes[k];
      float dst = g.primary >= 0 ? (g.p[g.primary] - o[g.primary]) * inv[g.primary]
                                 : g.n.dot(g.p - o) / (g.n.dot(d) + 1e-24f);
      if (dst <= .00012f || dst >= h.t)
        continue;
      const V dp = o + d * dst - g.p;
      float u = dp.dot(g.un), v = dp.dot(g.vn);
      if (u < -.000003f || v < -.000003f || u > 1.000003f || v > 1.000003f)
        continue;
      if (g.hole > 0 && ((u - .5f) * (u - .5f) * g.w2 + v * v * g.h2) < g.hole * g.hole)
        continue;
      h = {g.id, dst, u, v};
      if (any)
        return h;
    }
  }
  return h;
}
V sun, solar;
int threads = 8, baseSamples = 20, finalSamples = 42, passes = 4;
V water(V p, V dir, float length) {
  if (p.x > 36.f && p.z > 29.f)
    return white;
  float h = sea - p.y, k = h - dir.y * length;
  if (h <= 0 && k <= 0)
    return white;
  float a = min(length, (h > 0 && k > 0) ? length : max(h, k) / (abs(dir.y) + 1e-4f));
  // Evaluate only the submerged part of the ray. Its midpoint is the same
  // for a ray from a light or for a reverse path from an underwater floor.
  V middle = p + dir * (h > 0 ? .5f * a : length - .5f * a);
  a *= dir.len();
  if (middle.z < -30.54f && middle.z > -48.46f && middle.x > 4.97f && middle.x < 20.55f) {
    // The same shallow sheet crosses three thresholds. Suspended fines
    // in the flooded wing attenuate all channels, including the blue.
    float f = saturate((middle.x - 4.97f) / 3.68f);
    f = f * f * (3.f - 2.f * f);
    return V{expf((-1.16f + .488f * f) * a), expf((-.24f - .215f * f) * a),
             expf((-.13f - .299f * f) * a)};
  }
  return V{expf(-1.16f * a), expf(-.24f * a), expf(-.13f * a)};
}
V direct(const Surface &f, V p, unsigned seed, int ns, bool bounce) {
  const V n = f.n;
  V rgb{};
  if (bounce && n.dot(sun) > 0) {
    auto h = shoot<false>(p, sun);
    if (h.i != -1 && surfaces[h.i].sky)
      rgb += solar * water(p, sun, h.t) * n.dot(sun);
  }
  for (int k : f.lights) {
    auto &l = surfaces[k];
    V delta = l.mid - p;
    float D = delta.dot(delta), cos0 = n.dot(delta), cos1 = -l.n.dot(delta);
    if (cos1 <= .001f || D < .000001f || (!l.sky && D > 190.f) ||
        cos0 < -.5f * (abs(n.dot(l.u)) + abs(n.dot(l.v))))
      continue;
    int count = clamp(int(ns * (l.sky ? .9f : .19f) + ns * 1.4f * l.area / max(.5f, D)), 2, ns * 4);
    if (l.sky && D > 425)
      count = 2;
    float jitter = rand01(seed ^ k), spin = rand01(seed * 1733u + k * 971u);
    V sum{};
    for (int i = 0; i < count; i++) {
      float u = (i + jitter) / count, v = fract((i + .5f) * .61803399f + spin);
      V dir = delta + l.u * (u - .5f) + l.v * (v - .5f);
      float nd = n.dot(dir), r = dir.dot(dir);
      if (nd <= 0.f || shoot<true>(p, dir, .99994f).i >= 0)
        continue;
      sum += water(p, dir, 1.f) * (nd * cos1 / (r * r));
    }
    rgb += sum * l.emission * (l.area / (pi * count));
  }
  return rgb;
}
struct Sample {
  float x, y, z;
};
vector<Sample> rays;
void makeRays(int count) {
  rays.clear();
  for (int j = 0; j < count; j++) {
    float rad = sqrtf((j + .5f) / count), angle = j * 2.399963f;
    rays.push_back({rad * cosf(angle), rad * sinf(angle), sqrtf(1.f - rad * rad)});
  }
}
V gather(const Surface &f, V p, unsigned seed) {
  float angle = rand01(seed + 12345) * 2 * pi;
  float a = cosf(angle), b = sinf(angle);
  V s = f.u / f.w, t = f.v / f.h, u = s * a + t * b, v = t * a - s * b;
  V ret{};
  float occ = 0;
  for (auto r : rays) {
    V d = u * r.x + v * r.y + f.n * r.z;
    auto h = shoot<false>(p, d);
    if (h.i < 0)
      continue;
    auto &l = surfaces[h.i];
    if (!l.light && l.n.dot(d) < 0.f) {
      V radiance = l.flux.sample(h.u, h.v);
      V c = water(p, d, h.t);
      ret += radiance * c;
    }
    occ += 1.f / (1.f + h.t * h.t * 5.f);
  }
  float inv = 1.f / rays.size();
  return ret * inv * (1.f - .22f * occ * inv);
}
template <typename Fn> void parallelRows(bool fine, const Fn &fn) {
  vector<pair<int, int>> jobs;
  for (int i = 0; i < surfaces.size(); i++) {
    auto &f = surfaces[i];
    if (f.light)
      continue;
    auto &g = fine ? f.lm : f.direct;
    for (int j = 0; j < g.h; j++)
      jobs.emplace_back(i, j);
  }
  atomic<int> next(0);
  vector<thread> pool;
  for (int k = 0; k < threads; k++)
    pool.emplace_back([&]() {
      int id = 0;
      while ((id = next.fetch_add(1, memory_order_relaxed)) < jobs.size()) {
        auto [i, y] = jobs[id];
        auto &f = surfaces[i];
        auto &g = fine ? f.lm : f.direct;
        for (int x = 0; x < g.w; x++) {
          float u = (x + .5f) / g.w, v = (y + .5f) / g.h;
          V p = f.p + f.u * u + f.v * v + f.n * .003f;
          if (f.hole > 0 && ((u - .5f) * (u - .5f) * f.w * f.w + v * v * f.h * f.h) < f.hole * f.hole) {
            float dist = sqrtf((u - .5f) * (u - .5f) * f.w * f.w + v * v * f.h * f.h);
            float k = (f.hole + .005f) / max(.00001f, dist);
            p = f.p + f.u * (.5f + (u - .5f) * k) + f.v * (v * k) + f.n * .004f;
          }
          fn(f, x, y, p, (unsigned)(id * 902129u + x * 1664525u));
        }
      }
    });
  for (auto &t : pool)
    t.join();
}
void filter(Grid &g, int r, float sharpness) {
  vector<V> out(g.c.size());
  for (int j = 0; j < g.h; j++)
    for (int i = 0; i < g.w; i++) {
      V c = g.at(i, j), sum{};
      float w = 0.f, scale = sharpness / (.0035f + c.dot(c));
      for (int y = max(0, j - r); y <= min(g.h - 1, j + r); y++)
        for (int x = max(0, i - r); x <= min(g.w - 1, i + r); x++) {
          V p = g.at(x, y), q = p - c;
          int dist = (i - x) * (i - x) + (j - y) * (j - y);
          float k = expf(-dist * (1.6f / (r * r)) - q.dot(q) * scale);
          w += k;
          sum += p * k;
        }
      out[j * g.w + i] = sum / w;
    }
  g.c.swap(out);
}
void report(const char *msg) {
  printf("%6.2fs  %s\n", timer(), msg);
  fflush(stdout);
}
// Six hemispherical irradiance lobes at each point in the air. Filtered
// along xz on the GPU, then interpolated across height and surface normal.
// This lets a moving face or a rotating pipe wheel pass from light into shade.
void bakeVolume() {
  constexpr int W = 111, D = 152, H = 11;
  const int stride = W * 6;
  vector<unsigned char> data(stride * D * H * 3);
  atomic<int> row(0);
  vector<thread> pool;
  const int count = clamp(baseSamples * 2, 72, 384);
  const float levels[] = {.18f, 1.03f, 1.87f, 2.68f, 3.86f, 4.52f, 5.93f, 7.15f, 8.58f, 9.92f, 11.04f};
  vector<V> dir;
  for (int i = 0; i < count; i++) {
    float y = 2 * (i + .5f) / count - 1, r = sqrtf(1 - y * y), a = 2.399963f * i;
    dir.push_back({r * sinf(a), y, r * cosf(a)});
  }
  for (int k = 0; k < threads; k++)
    pool.emplace_back([&]() {
      for (int id; (id = row.fetch_add(1)) < D * H;) {
        for (int x = 0; x < W; x++) {
          V p = {-10.33f + x * (2.f / 3), levels[id / D], -56.f + (id % D) * (2.f / 3)};
          // Above the original ceiling height, only retain probes inside
          // the two additional galleries, stair tower and hotel atrium.
          if (id / D > 6 && !((p.x>31 && p.x<62.5f && p.z>-22 && p.z<31) ||
               (p.x>9 && p.x<48 && p.z>25 && p.z<42))) continue;
          V l[6]{};
          auto scatter = [&](V d, V c) {
            for (int j = 0; j < 3; j++)
              l[j * 2 + int(d[j] < 0)] += c * abs(d[j]);
          };
          for (V d : dir) {
            auto hit = shoot<false>(p, d);
            if (hit.i == -1)
              continue;
            const auto &f = surfaces[hit.i];
            if (f.n.dot(d) >= 0)
              continue;
            if (!f.light)
              scatter(d, f.flux.sample(hit.u, hit.v) * water(p, d, hit.t) * (4.f / count));
            else if (f.sky || f.m == 36)
              scatter(d, f.emission * (4.f / count));
          }
          // Direct light from compact sources converges faster by sampling area.
          for (int i : lamps) {
            const auto &f = surfaces[i];
            V b = f.mid - p;
            if (f.sky || f.m == 36 || b.dot(b) > 170.f || f.n.dot(b) >= 0)
              continue;
            int n = clamp((int)(f.area * 19.f / max(.26f, b.dot(b))), 4, 24);
            for (int a = 0; a < n; a++) {
              V d = b + f.u * ((a + .5f) / n - .5f) + f.v * (fract((a + .5f) * .618034f) - .5f);
              float D2 = max(.021f, d.dot(d));
              if (shoot<true>(p, d, .99995f).i >= 0)
                continue;
              scatter(d, f.emission * (f.area * (-f.n.dot(d)) / (D2 * D2 * n * pi)));
            }
          }
          for (int i = 0; i < 6; i++)
            for (int ch = 0; ch < 3; ch++) {
              float e = log2f(1.f + 30.f * l[i][ch]) / 8.f;
              data[(id * stride + x + i * W) * 3 + ch] = (unsigned char)roundf(255.f * saturate(e));
            }
        }
      }
    });
  for (auto &t : pool)
    t.join();
  FILE *file = fopen("bake/tmp/light-volume.raw", "wb");
  fwrite(data.data(), 1, data.size(), file);
  fclose(file);
}
int main(int argc, char **argv) {
  threads = clamp(int(thread::hardware_concurrency()) - 2, 1, 14);
  int n;
  float density;
  auto readV = []() {
    V a;
    scanf("%f%f%f", &a.x, &a.y, &a.z);
    return a;
  };
  scanf("%d%f%d%d%d", &n, &density, &baseSamples, &finalSamples, &passes);
  sun = readV().unit();
  solar = readV();
  surfaces.resize(n);
  shapes.resize(n);
  int coarse = 0, full = 0;
  for (int i = 0; i < n; i++) {
    auto &f = surfaces[i];
    f.p = readV();
    f.u = readV();
    f.v = readV();
    f.n = readV();
    f.base = readV();
    f.emission = readV();
    int w, h;
    scanf("%d%f%d%d", &f.m, &f.hole, &w, &h);
    f.mid = f.p + (f.u + f.v) * .5f;
    f.w = f.u.len();
    f.h = f.v.len();
    f.area = f.w * f.h;
    f.light = f.emission.len() > .01f;
    f.sky = f.m == 10;
    f.box.expand(f.p);
    f.box.expand(f.p + f.u);
    f.box.expand(f.p + f.v);
    f.box.expand(f.p + f.u + f.v);
    f.box.l = f.box.l - white * .0001f;
    f.box.h = f.box.h + white * .0001f;
    indices.push_back(i);
    if (f.light)
      lamps.push_back(i);
    int cw = max(1, (int)ceilf(f.w * density)), ch = max(1, (int)ceilf(f.h * density));
    f.flux.make(cw, ch);
    f.scratch.make(cw, ch);
    f.direct.make(cw, ch);
    f.lm.make(w, h);
    if (!f.light) {
      coarse += cw * ch;
      full += w * h;
    }
  }
  for (auto &f : surfaces)
    for (int i : lamps) {
      auto &light = surfaces[i];
      V d = light.mid - f.mid;
      if (f.n.dot(d) + .5f * (abs(f.n.dot(light.u)) + abs(f.n.dot(light.v))) <= .001f)
        continue;
      if (-light.n.dot(d) + .5f * (abs(light.n.dot(f.u)) + abs(light.n.dot(f.v))) <= .001f)
        continue;
      if (!light.sky && (vmin(vmax(light.mid, f.box.l), f.box.h) - light.mid).len() > 14)
        continue;
      f.lights.push_back(i);
    }
  build(0, n);
  printf("%d threads | %d faces / %zu lights | %d diffuse patches | %d final texels\n", threads, n,
         lamps.size(), coarse, full);
  report("direct");
  parallelRows(false, [&](Surface &f, int x, int y, V p, unsigned seed) {
    f.direct.at(x, y) = direct(f, p, seed, max(14, baseSamples / 3), true);
    f.flux.at(x, y) = f.direct.at(x, y) * f.base;
  });
  for (int i = 0; i < passes; i++) {
    report("diffuse bounce");
    makeRays(baseSamples);
    parallelRows(false, [&](Surface &f, int x, int y, V p, unsigned seed) {
      f.scratch.at(x, y) = (f.direct.at(x, y) + gather(f, p, seed + i * 7312167u)) * f.base;
    });
    for (auto &f : surfaces)
      f.scratch.c.swap(f.flux.c);
  }
  makeRays(finalSamples);
  report("final gather");
  parallelRows(true, [&](Surface &f, int x, int y, V p, unsigned seed) {
    V c = direct(f, p, seed, max(7, finalSamples / 6), false) + gather(f, p, seed);
    f.lm.at(x, y) = c;
  });
  report("filter and encode");
  FILE *output = fopen("bake/tmp/lm.raw", "wb");
  for (auto &f : surfaces) {
    if (!f.light) {
      filter(f.lm, 2, 1.6f);
      filter(f.lm, 1, 2.6f);
    }
    for (auto &c : f.lm.c)
      for (int k = 0; k < 3; k++) {
        float enc = log2f(1.f + 30.f * c[k]) / 8.f;
        putc((int)roundf(255.f * saturate(enc)), output);
      }
  }
  fclose(output);
  report("lighting volume");
  bakeVolume();
  report("done");
}
