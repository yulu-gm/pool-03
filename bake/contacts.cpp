// Offline cosine-weighted, finite-radius ambient visibility of the prop
// meshes. Dimensions are metres. No acceleration data ships to the client.
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <thread>
#include <vector>
using namespace std;
struct Vec {
  float x, y, z;
  Vec operator+(Vec v) const { return {x + v.x, y + v.y, z + v.z}; }
  Vec operator-(Vec v) const { return {x - v.x, y - v.y, z - v.z}; }
  Vec operator*(float s) const { return {x * s, y * s, z * s}; }
  float dot(Vec v) const { return x * v.x + y * v.y + z * v.z; }
  Vec cross(Vec v) const { return {y * v.z - z * v.y, z * v.x - x * v.z, x * v.y - y * v.x}; }
  Vec unit() const { return *this * (1.f / sqrtf(dot(*this))); }
  float length() const { return sqrtf(dot(*this)); }
  float get(int d) const { return d == 0 ? x : d == 1 ? y : z; }
};
Vec low(Vec a, Vec b) { return {min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)}; }
Vec high(Vec a, Vec b) { return {max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)}; }
struct BBox {
  Vec lo{1.e9f, 1.e9f, 1.e9f}, hi{-1.e9f, -1.e9f, -1.e9f};
  void add(Vec p) {
    lo = low(lo, p);
    hi = high(hi, p);
  }
  void grow(BBox b) {
    lo = low(lo, b.lo);
    hi = high(hi, b.hi);
  }
  float area() const {
    Vec d = hi - lo;
    return d.x * d.y + d.y * d.z + d.z * d.x;
  }
  bool hit(Vec p, Vec inv, float cut) const {
    const Vec a = lo - p, b = hi - p;
    const float x = a.x * inv.x, y = a.y * inv.y, z = a.z * inv.z;
    const float X = b.x * inv.x, Y = b.y * inv.y, Z = b.z * inv.z;
    const float nearT = max(max(min(x, X), min(y, Y)), min(z, Z));
    const float farT = min(min(max(x, X), max(y, Y)), max(z, Z));
    return nearT <= min(cut, farT) && farT > 0.f;
  }
};
struct Facet {
  Vec a, u, v;
  Vec middle() const { return a + (u + v) * (1.f / 3); }
  void bound(BBox &b) const {
    b.add(a);
    b.add(a + u);
    b.add(a + v);
  }
};
struct Cell {
  BBox box;
  int left = 0, right = 0, first = 0, last = 0, axis = 0;
};
vector<Cell> tree;
vector<Facet> facets;
int split(int a, int b) {
  const int id = int(tree.size());
  tree.emplace_back();
  Cell &node = tree.back();
  BBox centers;
  for (int i = a; i < b; i++) {
    facets[i].bound(node.box);
    centers.add(facets[i].middle());
  }
  int axis = -1;
  float cost = node.box.area() * (b - a), where = 0;
  if (b - a > 5)
    for (int k = 0; k < 3; k++) {
      constexpr int bins = 12;
      const float span = (centers.hi - centers.lo).get(k), start = centers.lo.get(k);
      if (span < .0005f)
        continue;
      BBox bucket[bins], prefix;
      int n[bins] = {}, total = 0;
      for (int i = a; i < b; i++) {
        const int q = clamp(int((facets[i].middle().get(k) - start) * (bins / span)), 0, bins - 1);
        n[q]++;
        facets[i].bound(bucket[q]);
      }
      BBox suffix[bins + 1];
      for (int i = bins - 1; i >= 0; i--) {
        suffix[i] = suffix[i + 1];
        if (n[i])
          suffix[i].grow(bucket[i]);
      }
      for (int i = 0; i < bins - 1; i++) {
        if (!n[i])
          continue;
        total += n[i];
        prefix.grow(bucket[i]);
        if (total == b - a)
          break;
        float w = prefix.area() * total + suffix[i + 1].area() * (b - a - total) + node.box.area() * .89f;
        if (w < cost) {
          cost = w;
          axis = k;
          where = start + span * ((i + 1.f) / bins);
        }
      }
    }
  if (axis >= 0) {
    int mid = int(partition(facets.begin() + a, facets.begin() + b,
                            [&](const Facet &f) { return f.middle().get(axis) < where; }) -
                  facets.begin());
    if (mid > a && mid < b) {
      node.axis = axis;
      node.left = split(a, mid);
      node.right = split(mid, b);
      return id;
    }
  }
  node.first = a;
  node.last = b;
  return id;
}
inline float reciprocal(float x) { return abs(x) > 1.e-11f ? 1.f / x : 1.e12f; }
float cast(Vec p, Vec d, float distance) {
  Vec inv = {reciprocal(d.x), reciprocal(d.y), reciprocal(d.z)};
  int stack[128] = {0};
  int n = 1;
  while (n) {
    const auto &node = tree[stack[--n]];
    if (!node.box.hit(p, inv, distance))
      continue;
    if (node.left) {
      const bool pos = d.get(node.axis) > 0;
      stack[n++] = pos ? node.right : node.left;
      stack[n++] = pos ? node.left : node.right;
      continue;
    }
    for (int j = node.first; j < node.last; j++) {
      const auto &f = facets[j];
      const Vec h = d.cross(f.v);
      const float det = f.u.dot(h);
      if (abs(det) < 1.e-10f)
        continue;
      const Vec delta = p - f.a;
      const float u = delta.dot(h) / det;
      if (u < 0 || u > 1)
        continue;
      const Vec v = delta.cross(f.u);
      const float t = d.dot(v) / det;
      if (t < 0 || u + t > 1)
        continue;
      const float hit = f.v.dot(v) / det;
      if (hit > .00057f && hit < distance)
        distance = hit;
    }
  }
  return distance;
}
struct Surface {
  int x, y, w, h;
  Vec o, a, b;
  float radius, strength, fade;
};
float smooth(float a) {
  a = clamp(a, 0.f, 1.f);
  return a * a * (3 - 2 * a);
}
int main(int argc, char **argv) {
  const auto start = chrono::steady_clock::now();
  const int samples = argc > 1 ? max(2, atoi(argv[1])) : 64;
  int width, height, pad, triangles, count;
  ifstream meta("bake/tmp/planes.txt");
  meta >> width >> height >> pad >> triangles >> count;
  if (!meta || height < 1 || width < 1 || triangles <= 0)
    return 1;
  vector<Surface> patches(count);
  for (auto &s : patches) {
    meta >> s.x >> s.y >> s.w >> s.h;
    for (auto p : {&s.o, &s.a, &s.b})
      meta >> p->x >> p->y >> p->z;
    meta >> s.radius >> s.strength >> s.fade;
    s.a = s.a - s.o;
    s.b = s.b - s.o;
    if (!meta || s.w < 1 || s.h < 1 || s.x < pad || s.y < pad || s.x + s.w + pad > width ||
        s.y + s.h + pad > height)
      return 1;
  }
  ifstream blob("bake/tmp/shell.f32", ios::binary);
  facets.reserve(triangles);
  for (int i = 0; i < triangles; i++) {
    Vec p[3];
    blob.read(reinterpret_cast<char *>(p), sizeof(p));
    if (!blob)
      return 2;
    Facet f{p[0], p[1] - p[0], p[2] - p[0]};
    if (f.u.cross(f.v).length() > 1.e-8f)
      facets.push_back(f);
  }
  tree.reserve(facets.size() * 2);
  split(0, int(facets.size()));
  vector<Vec> dome;
  for (int i = 0; i < samples; i++) {
    float phi = i * 2.39996323f, t = (float(i) + .5f) / samples;
    dome.push_back({cosf(phi) * sqrtf(t), sinf(phi) * sqrtf(t), sqrtf(1 - t)});
  }
  vector<unsigned char> img(width * height, 255);
  atomic<int> cursor{0};
  auto worker = [&]() {
    for (;;) {
      const int which = cursor++;
      if (which >= count)
        return;
      const auto &s = patches[which];
      const Vec n = s.a.cross(s.b).unit(), a = s.a.unit(), b = s.b.unit();
      const float la = s.a.length(), lb = s.b.length();
      vector<float> shade(s.w * s.h);
      for (int y = 0; y < s.h; y++)
        for (int x = 0; x < s.w; x++) {
          const float u = (x + .5f) / s.w - .5f, v = (y + .5f) / s.h - .5f;
          Vec p = s.o + s.a * u + s.b * v + n * .00058f;
          const unsigned seed = (x * 1664525u + y * 177883u + which * 3281u) * 3345333119u;
          const float angle = (seed >> 16) * .0000958738f;
          const float sn = sinf(angle), cs = cosf(angle);
          Vec rx = a * cs + b * sn, ry = b * cs - a * sn;
          float occlusion = 0, sum = 0;
          for (Vec h : dome) {
            const Vec d = rx * h.x + ry * h.y + n * h.z;
            const float weight = .445f + 1.22f * max(.0f, d.y);
            const float dist = cast(p, d, s.radius) / s.radius;
            occlusion += weight * (1.f - smooth(dist)) * (1.f - .42f * dist);
            sum += weight;
          }
          const float border = min((.5f - abs(u)) * la, (.5f - abs(v)) * lb);
          const float fade = s.fade <= 0.f ? 1.f : smooth(border / s.fade);
          shade[x + y * s.w] = 1.f - s.strength * occlusion / sum * fade;
        }
      for (int y = -pad; y < s.h + pad; y++)
        for (int x = -pad; x < s.w + pad; x++) {
          int a = clamp(x, 0, s.w - 1), b = clamp(y, 0, s.h - 1);
          float value = shade[a + b * s.w], acc = 0, wt = 0;
          for (int i = max(0, a - 1); i <= min(a + 1, s.w - 1); i++)
            for (int j = max(0, b - 1); j <= min(b + 1, s.h - 1); j++) {
              const float v = shade[i + j * s.w], diff = v - value;
              const float w = (i == a ? 2.f : 1.f) * (j == b ? 2.f : 1.f) / (1 + diff * diff * 81);
              acc += v * w;
              wt += w;
            }
          img[(y + s.y) * width + x + s.x] = clamp(int(acc / wt * 255.f + .5f), 12, 255);
        }
    }
  };
  vector<thread> workers;
  for (unsigned i = 0; i < min(16u, max(2u, thread::hardware_concurrency())); i++)
    workers.emplace_back(worker);
  for (auto &t : workers)
    t.join();
  ofstream raw("bake/tmp/shadows.raw", ios::binary);
  raw.write(reinterpret_cast<char *>(img.data()), img.size());
  fprintf(stderr, "%zu nodes, %d rays per texel in %.2f s\n", tree.size(), samples,
          chrono::duration<double>(chrono::steady_clock::now() - start).count());
  return raw ? 0 : 3;
}
