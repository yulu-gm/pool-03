// All transport in linear RGB, lengths in metres. Store E / pi, not
// outgoing radiance. Finish colour and specular remain view dependent.
#include <metal_stdlib>
#include <metal_raytracing>
using namespace metal;
using namespace raytracing;
struct Patch {
  float4 p, u, v, n;
};
struct Tri {
  packed_float3 colour;
  packed_float2 a, b, c;
};
struct Light {
  float4 centre, flux;
};
struct Job {
  uint pass, offset, samples, sources;
};
struct Surface {
  float3 p, n;
};
uint permute(uint i) {
  i ^= i >> 16;
  i *= 0x7feb352du;
  i ^= i >> 15;
  i *= 0x846ca68bu;
  return i ^ (i >> 16);
}
float random(uint v) { return float(permute(v) >> 8) * 0x1p-24f; }
float2 shift(uint seed) { return float2(random(seed), random(seed + 117071u)); }
float2 pair(uint i, uint count, float2 rot) {
  return fract(float2(float(i + .5f) / float(count), float(reverse_bits(i)) * 0x1p-32f) + rot);
}
float2 disk(float2 t) {
  float c;
  float s = sincos(t.y * 6.28318530718f, c);
  return sqrt(t.x) * float2(c, s);
}
Surface site(Patch a, uint2 px) {
  float2 uv = float2(px) - float2(a.p.w, a.u.w);
  float2 span = float2(a.v.w, a.n.w) - 1;
  float2 metres = float2(length(a.u.xyz), length(a.v.xyz));
  float2 inset = min(float2(.275f), .0026f / max(metres, float2(.0001)));
  uv = select(clamp(uv / max(span, 1.f), inset, 1.f - inset), float2(.5f), span < .5f);
  float3 N = normalize(a.n.xyz);
  return {a.p.xyz + uv.x * a.u.xyz + uv.y * a.v.xyz + .00044f * N, N};
}
bool visible(float3 p, float3 direction, float range, primitive_acceleration_structure world) {
  intersector<triangle_data> probe;
  probe.assume_geometry_type(geometry_type::triangle);
  probe.accept_any_intersection(true);
  auto hit = probe.intersect(ray(p, direction, .00018f, range), world);
  return hit.type == intersection_type::none;
}
// COURT_SUN
#ifndef TIDELINE
// Normalised radiance at a finite patch. The outline and emitting
// area are generated from the same lathe as the visible lamp. Hardware
// stays in the acceleration structure all the way up to the patch.
float transfer(Surface s, float3 rayToLight, float3 emittingNormal,
               primitive_acceleration_structure world) {
  float r2 = dot(rayToLight, rayToLight);
  if (r2 < .000001f) return 0.f;
  float inv = rsqrt(r2);
  float3 direction = rayToLight * inv;
  float cosines = max(0.f, dot(s.n, direction)) * max(0.f, dot(emittingNormal, -direction));
  if (cosines <= 0.f || !visible(s.p, direction, max(.0004f, r2 * inv - .0006f), world)) return 0.f;
  return cosines / max(.000036f, r2);
}
// As seen from the ceiling, most of the bowl is back-facing. Trim
// only rings that cannot contribute at any azimuth and integrate the
// near half of the remainder. The PDF correction preserves the flux.
// x is the rejected area, y the start of the visible half-turn.
// A full turn beginning at 1 is the untrimmed case.
float2 bowlRange(float3 d) {
  if (-d.y < bowl[lastRing].y) return float2(0.f, 1.f);
  float rho = length(d.xz);
  for (uint i = 1; i <= lastRing; ++i) {
    float3 a = bowl[i - 1], b = bowl[i];
    if ((rho - a.x) * (b.y - a.y) > (-d.y - a.y) * (b.x - a.x)) {
      return float2(a.z, atan2(-d.z, -d.x) / (2.f * M_PI_F) - .25f);
    }
  }
  return float2(bowl[lastRing].z, 1.f);
}
float opaline(Surface s, float3 d, float2 xi, float2 range, primitive_acceleration_structure world) {
  float area = bowl[lastRing].z - range.x;
  float target = range.x + xi.x * area;
  if (range.y < .5f) {
    xi.y = range.y + .5f * xi.y;
    area *= .5f;
  }
  uint j = 1;
  while (j < lastRing && target > bowl[j].z) ++j;
  float3 a = bowl[j - 1], b = bowl[j];
  float u = saturate((target - a.z) / (b.z - a.z));
  float r = sqrt(mix(a.x * a.x, b.x * b.x, u));
  float h = mix(a.y, b.y, (r - a.x) / (b.x - a.x));
  float c, t = sincos(2.f * M_PI_F * xi.y, c);
  float2 profile = normalize(b.xy - a.xy);
  float3 normal = float3(profile.y * c, -profile.x, profile.y * t);
  float3 arm = d + float3(r * c, h, r * t);
  float oblique = saturate(-dot(normalize(arm), normal));
  return transfer(s, arm, normal, world) * (area / (bowl[lastRing].x * bowl[lastRing].x)) *
         (.72f + .28f * oblique);
}
// The fabric and the two openings have different luminous surfaces.
// Radiate from the outside of the cloth. For a direct ray to the bulb,
// test the actual opening on its way out of the truncated cone.
float wallLight(Surface s, float3 d, float2 xi, primitive_acceleration_structure world) {
  float c, t = sincos(2.f * M_PI_F * xi.y, c);
  float3 across(c, 0.f, t);
  float r = mix(cotton.x, cotton.y, xi.x);
  float slope = (cotton.x - cotton.y) / cotton.z;
  float3 patch = d + r * across;
  patch.y += (xi.x - .5f) * cotton.z;
  // The factor r/r_mean is the Jacobian for sampling by height.
  float lining = .32f + .68f * sin(M_PI_F * xi.x);
  float3 outside(c, slope, t);
  float cloth = (.88f * lining * 2.f * r / (cotton.x + cotton.y)) *
                transfer(s, patch, normalize(outside), world);

  // Sample a sphere stretched to the actual frosted bulb. Include
  // its differential area in the transformed normal (cofactor map).
  float axial = 2.f * xi.x - 1.f;
  float3 radial = -sqrt(max(0.f, 1.f - axial * axial)) * across;
  float3 light = bulb.x * radial;
  light.y = bulb.y * axial + bulb.z;
  float3 arm = d + light;
  float sign = arm.y > 0.f ? -1.f : 1.f;
  float lip = .5f * sign * cotton.z;
  float through = abs(lip - light.y) / max(.00001f, abs(arm.y));
  if (through > 1.f) {
    if (length(d.xz) > mix(cotton.x, cotton.y, .5f - d.y / cotton.z)) return cloth;
  } else {
    float aperture = sign > 0.f ? cotton.y : cotton.x;
    if (length(light.xz - through * arm.xz) > .979f * aperture) return cloth;
  }
  radial.y = axial * (bulb.x / bulb.y);
  return cloth + 4.f * .89f * transfer(s, arm, radial, world);
}
float3 lamps(Surface s, constant Light *lights, Job work, uint seed,
             primitive_acceleration_structure world) {
  float3 answer = 0.f;
  for (uint j = 0; j < work.sources; j++) {
    Light l = lights[j];
    uint kind = uint(l.centre.w);
    bool shade = kind == 3 || kind == 5, down = kind == 1 || kind == 4;
    float3 d = l.centre.xyz - s.p;
    float R = l.flux.w, dd = dot(d, d);
    // Conservative sphere for the back-face test at the edge of the hem.
    float bound = kind == 5 ? length(float2(R, .5f * cotton.z)) : R;
    if (dd > (down ? 168.f : shade ? 46.f : 99.f) || dot(s.n, d) < -bound ||
        (kind == 1 && d.y <= 0.f))
      continue;
    float dia = R * rsqrt(max(.0001f, dd));
    uint count =
        max(1u, uint(work.samples * min(1.f, .041f + dia * 6.f + .79f * saturate(1.f - dd * .23f))));
    float2 range = kind == 4 ? bowlRange(d) : float2(0, 1);
    if (range.x >= bowl[lastRing].z) continue;
    float3 z = d * rsqrt(max(dd, .0000001f));
    float3 x =
        down ? float3(1, 0, 0) : normalize(cross(z, abs(z.y) < .99f ? float3(0, 1, 0) : float3(1, 0, 0)));
    float3 y = down ? float3(0, 0, 1) : cross(x, z);
    float2 offset = shift(seed + j * 157u);
    float energy = 0;
    for (uint i = 0; i < count; i++) {
      float2 sample = pair(i, count, offset);
      if (kind == 4) {
        energy += opaline(s, d, sample, range, world);
        continue;
      }
      if (kind == 5) {
        energy += wallLight(s, d, sample, world);
        continue;
      }
      // The small room beyond a window uses a simpler fixture.
      float2 uv = R * disk(sample);
      float3 arm = d + x * uv.x + y * uv.y;
      float dist = length(arm);
      float3 w = arm / max(.001f, dist);
      float cosine = saturate(dot(w, s.n));
      if (cosine <= 0.f || dist < .0005f)
        continue;
      float aperture = down ? saturate(w.y) : 1.f;
      if (shade) {
        float open = w.y < 0.f ? smoothstep(.781f, .89f, -w.y) : smoothstep(.533f, .716f, w.y);
        aperture = .194f + .806f * open;
      }
      float power = cosine * aperture / (dist * dist + R * R * (shade ? 4.f : 1.f));
      // A small glowing sphere contains the lamp socket. Only stop a
      // shadow ray short by its glass thickness, not by the shade radius.
      float stop = max(.0004f, dist - (down ? .006f : shade ? .018f : R * .57f));
      if (visible(s.p, w, stop, world))
        energy += power;
    }
    // Nominal photographic white of 3900 K. The wall lights are
    // warmer than the fluorescents in the translucent ceiling pans.
    float3 balance = down ? float3(.559f, .779f, 1.259f) : float3(.696f, .853f, 1.15f);
    answer += balance * l.flux.xyz * (energy / float(count));
  }
  return answer;
}
// The jambs frame a much brighter field high up in the court. Meter
// a rectangular soft fill on the exterior face of each opening. Only
// the solid angle not blocked by architraves or furniture contributes.
float3 courtFill(Surface s, Job work, uint seed, primitive_acceleration_structure world) {
  if (s.p.y > 3.176f || s.p.z < 26.23f || s.p.z > 44.36f)
    return 0.f;
  bool front = s.p.z < 35.3f;
  float3 d = float3(front ? 15.38f : 19.06f, 1.35f, front ? 29.936f : 40.708f) - s.p;
  if (abs(d.x) > 6.f || d.z * (front ? 1.f : -1.f) < .018f)
    return 0.f;
  float2 offset = shift(seed + 87931u);
  const uint count = work.samples;
  float sum = 0.f;
  for (uint i = 0; i < count; i++) {
    float2 q = pair(i, count, offset) - .5f;
    float3 arm = d + float3(1.709f * q.x, 2.064f * q.y, 0.f);
    float dist = length(arm);
    float3 w = arm / dist;
    float j = saturate(dot(s.n, w)) * abs(w.z);
    if (j > .0001f && visible(s.p, w, dist, world))
      sum += j * (.8f + .4f * q.y) / (.029f + dist * dist);
  }
  return float3(.163f, .292f, .493f) * (sum * 1.1228f / float(count));
}
bool well(float3 p) { return p.x >= 10.12f && p.x <= 20.78f && p.z >= 29.91f && p.z <= 40.72f; }
float3 beam(Surface s, Job work, uint seed, primitive_acceleration_structure world) {
  if (dot(s.n, solar) < -.012f || s.p.x > 22.f || s.p.z < 28.3f || s.p.z > 41.94f)
    return 0.f;
  float h = (26.67f - s.p.y) / solar.y;
  float2 q = s.p.xz + h * solar.xz - float2(15.45f, 35.32f);
  if (any(abs(q) > float2(5.29f, 5.38f) + .008f * h))
    return 0.f;
  float power = 0.f;
  float2 offset = shift(seed + 634u);
  const uint count = 2 * work.samples;
  for (uint i = 0; i < count; i++) {
    float2 uv = disk(pair(i, count, offset));
    float3 w = normalize(solar + .0053f * float3(uv.x, 0, uv.y));
    float d = (26.67f - s.p.y) / w.y;
    if (well(s.p + d * w) && visible(s.p, w, d, world))
      power += saturate(dot(s.n, w));
  }
  return float3(5.64f, 5.131f, 4.109f) * (power / float(count));
}
float3 sky(float2 q, float y) {
  float2 cell = fract((q - float2(15.45f, 35.32f)) / float2(1.213f, 1.211f));
  float dirt = .93f + .058f * cos(q.x * .98f + q.y * 1.97f) -
               .165f * (1.f - smoothstep(0.f, .23f, length(cell - .5f)));
  return float3(3.279f, 4.196f, 5.201f) * (.58f + .42f * y) * dirt;
}
// Light from the 26-metre-high clerestory has a small solid angle at
// ground level. Sample area down there and switch to projected solid
// angle in the last two storeys where the roof nearly fills a hemisphere.
float3 skylight(Surface s, Job work, uint seed, primitive_acceleration_structure world) {
  if (!well(s.p) || s.p.y > 19.f)
    return 0.f;
  float2 offset = shift(seed + 0x4491u);
  float3 sum = 0.f;
  uint n = work.samples;
  for (uint i = 0; i < n; i++) {
    float2 q = float2(10.16f, 29.94f) + pair(i, n, offset) * float2(10.58f, 10.76f);
    float3 d = float3(q.x, 26.67f, q.y) - s.p;
    float dist = length(d);
    float3 w = d / dist;
    float proj = saturate(dot(s.n, w)) * w.y;
    if (proj > 0 && visible(s.p, w, dist, world))
      sum += sky(q, w.y) * (proj / (dist * dist));
  }
  return sum * ((10.58f * 10.76f / M_PI_F) / float(n));
}
#endif
// Each two-sided sheet is one surface in the acceleration structure.
// Read the two independently lit sides in a fixed order.
float3 sheet(texture2d<float> field, float2 pairUV, bool front) {
  uint2 id = uint2(abs(pairUV)) - 1u;
  uint2 xy = id % field.get_width(), row = id / field.get_width();
  float3 a = field.read(uint2(xy.x, row.x)).rgb;
  float3 b = field.read(uint2(xy.y, row.y)).rgb;
  if (pairUV.x < 0.f)
    return front ? a : b;
  float3 through = float3(.25f, .38f, .137f);
  return front ? a + through * b : b + through * a;
}
float3 gather(Surface s, Job work, uint seed, primitive_acceleration_structure world,
              device const Tri *materials, texture2d<float> field) {
  constexpr sampler filter(coord::pixel, address::clamp_to_edge, filter::linear);
  float3 total = 0;
  float3 X = normalize(cross(s.n, abs(s.n.z) < .99f ? float3(0, 0, 1) : float3(1, 0, 0)));
  float3 Y = cross(s.n, X);
  float2 offset = shift(seed + work.pass * 28387u);
  intersector<triangle_data> tester;
  tester.assume_geometry_type(geometry_type::triangle);
  tester.set_triangle_front_facing_winding(winding::counterclockwise);
  const bool first = work.pass == 1;
  for (uint i = 0; i < work.samples; i++) {
    float2 r = pair(i, work.samples, offset);
    float2 uv = disk(r);
    float3 direction = uv.x * X + uv.y * Y + sqrt(1.f - r.x) * s.n;
    auto hit = tester.intersect(ray(s.p, direction, .00021f, 70.f), world);
    if (hit.type == intersection_type::none) {
#ifdef TIDELINE
      if (first && direction.y > 0.f && throughVault(s.p, direction))
        total += roofLight(direction);
#else
      if (first && direction.y > 0.f && s.p.y > 19.f) {
        float3 q = s.p + direction * ((26.67f - s.p.y) / direction.y);
        if (well(q))
          total += sky(q.xz, direction.y);
      }
#endif
      continue;
    }
    Tri m = materials[hit.primitive_id];
    if (m.a.x == 0) {
      if (first)
        total += float3(m.colour);
    } else {
      float2 st = hit.triangle_barycentric_coord;
      float2 p = float2(m.a) * (1.f - st.x - st.y) + float2(m.b) * st.x + float2(m.c) * st.y;
      // Each vertex of round metalwork has a separate entry. Three
      // independent reads avoid crossing islands along a curved bevel.
      float3 incoming;
      if (m.a.y < 0.f) {
        bool front = hit.triangle_front_facing;
        incoming = sheet(field, float2(m.a), front) * (1.f - st.x - st.y) +
                   sheet(field, float2(m.b), front) * st.x +
                   sheet(field, float2(m.c), front) * st.y;
      } else if (m.a.x < 0.f)
        incoming = field.sample(filter, abs(float2(m.a))).rgb * (1.f - st.x - st.y) +
                   field.sample(filter, abs(float2(m.b))).rgb * st.x +
                   field.sample(filter, abs(float2(m.c))).rgb * st.y;
      else
        incoming = field.sample(filter, p).rgb;
      total += float3(m.colour) * incoming;
    }
  }
  return total / float(work.samples);
}
kernel void transport(primitive_acceleration_structure world [[buffer(0)]],
                      device const Patch *patches [[buffer(1)]], device const uint *lookup [[buffer(2)]],
                      device const Tri *materials [[buffer(3)]], constant Light *lights [[buffer(4)]],
                      constant Job &work [[buffer(5)]], texture2d<float> field [[texture(0)]],
                      texture2d<float, access::write> dest [[texture(1)]],
                      uint2 px [[thread_position_in_grid]]) {
  px.y += work.offset;
  uint index = px.y * dest.get_width() + px.x, id = lookup[index];
  if (id == 0) {
    dest.write(0, px);
    return;
  }
  Surface s = site(patches[id - 1], px);
  float3 light;
  if (work.pass == 0)
    light = lamps(s, lights, work, index, world) + beam(s, work, index, world);
  else {
#ifdef TIDELINE
    if (s.p.x > 96.f) {
      dest.write(float4(0), px);
      return;
    }
#endif
    light = gather(s, work, index, world, materials, field);
#ifndef TIDELINE
    if (work.pass == 1)
      light += skylight(s, work, index, world) + courtFill(s, work, index, world);
#endif
  }
  dest.write(float4(min(float3(32.f), light), 1), px);
}
// Separable, chart-constrained, edge-aware reconstruction. Preserve the
// direct visibility term. Give diffuse bounces a larger footprint.
kernel void reconstruct(device const uint *lookup [[buffer(0)]], constant uint2 &job [[buffer(1)]],
                        texture2d<float, access::read> src [[texture(0)]],
                        texture2d<float, access::write> dst [[texture(1)]],
                        uint2 px [[thread_position_in_grid]]) {
  uint w = src.get_width(), id = lookup[px.y * w + px.x];
  float3 centre = src.read(px).rgb;
  if (id == 0) {
    dst.write(0, px);
    return;
  }
  float3 sum = centre;
  float weight = 1.f;
  int r = (job.x == 0 ? 2 : job.x == 1 ? 4 : 6);
  for (int i = -r; i <= r; i++) {
    if (i == 0)
      continue;
    uint2 q = px + (job.y == 0 ? uint2(i, 0) : uint2(0, i));
    if (q.x >= w || q.y >= src.get_height() || lookup[q.y * w + q.x] != id)
      continue;
    float3 other = src.read(q).rgb;
    float edge = abs(other.g - centre.g) / ((job.x == 0 ? .017f : .031f) + centre.g + other.g);
    float k = exp(-float(i * i) * (job.x == 0   ? .79f
                                   : job.x == 1 ? .152f
                                                : .086f) -
                  edge * edge * (job.x == 0 ? 19.f : 3.2f));
    sum += other * k;
    weight += k;
  }
  dst.write(float4(sum / weight, 1), px);
}
kernel void accumulate(texture2d<float, access::read> layer [[texture(0)]],
                       texture2d<float, access::read_write> total [[texture(1)]],
                       uint2 px [[thread_position_in_grid]]) {
  total.write(total.read(px) + layer.read(px), px);
}
