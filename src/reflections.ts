import * as T from 'three'
import type { Plan } from './plan'
import { behindWall } from './batches'
import type { Uniforms } from './workshop'

// Capture a small local environment once, on the way into a room. Only
// static geometry is visible here. Visitors and the player are never baked
// into furnishings, and the probe cannot sample its own render target.
export function indoorProbes(
  renderer: T.WebGLRenderer,
  plan: Plan,
  architecture: T.Mesh[],
  dressing: T.Mesh[],
  u: Uniforms,
  mobile: boolean,
  type: T.TextureDataType
) {
  const studio = new T.Scene()
  for (const part of architecture) studio.add(new T.Mesh(part.geometry, part.material))
  const props = dressing.map((model) => {
    const mesh = new T.Mesh(model.geometry, model.material)
    studio.add(mesh)
    return mesh
  })
  const stations = [
    [24.12, 1.62, 34.832, 21.75, 0, 29.62, 32.63, 7.04, 41.02],
    [47.28, 1.523, -50.91, 36.91, 0, -55.96, 62.12, 3.62, -37.32],
    [41.693, 1.426, 20.793, 39.14, 0, 14.94, 44.4, 3.04, 26.0],
    [54.03, 1.584, 15.11, 51.6, 0, 5.32, 56.58, 3.04, 26],
    [50.61, 5.671, -0.614, 48.7, 4.08, -4.26, 53.22, 7.74, 2.02],
    [-0.51, 1.753, 35.501, -10, 0, 26.32, 9.46, 4.18, 44.32],
    [44.02, 5.6, 19.01, 40.42, 4.08, 16.2, 47.15, 7.74, 22.24],
    [43.27, 5.57, 11.711, 32.84, 4.08, 7.42, 53.22, 7.74, 16.2],
    [15.45, 1.725, 35.467, 10.16, 0, 29.94, 20.74, 8.16, 40.7],
    [15.45, 9.71, 35.253, 10.16, 8.16, 29.94, 20.74, 26.67, 40.7],
  ].map(([x, y, z, a, b, c, d, e, f]) => ({
    at: new T.Vector3(x, y, z),
    min: new T.Vector3(a, b, c),
    max: new T.Vector3(d, e, f),
    cube: null as T.WebGLCubeRenderTarget | null,
  }))
  let active = -1
  function select(eye: T.Vector3) {
    // Fade as the lens leaves the capture volume. Where two rooms
    // touch, let the box-projected light die away at their common door
    // instead of switching the sampled room in a single frame.
    let index = -1,
      nearest = Infinity,
      next = Infinity
    for (const [i, s] of stations.entries()) {
      if (eye.y < s.min.y || eye.y >= s.max.y) continue
      const gap = Math.max(s.min.x - eye.x, eye.x - s.max.x, s.min.z - eye.z, eye.z - s.max.z)
      if (gap < nearest) {
        next = nearest
        nearest = gap
        index = i
      } else next = Math.min(next, gap)
    }
    if (nearest >= 1) index = -1
    const blend =
      index < 0
        ? 0
        : T.MathUtils.smoothstep(1 - nearest, 0, 0.895) * T.MathUtils.smoothstep(next - nearest, 0, 1.097)
    if (index === active) {
      u.reflectRegion.value = blend
      return
    }
    active = index
    u.indoor.value = null
    u.reflectRegion.value = 0
    if (index < 0) return
    const s = stations[index]
    if (!s.cube) {
      const tex = new T.WebGLCubeRenderTarget(mobile ? 64 : 128, {
        type,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      const capture = new T.CubeCamera(0.08, 23.7, tex)
      capture.position.copy(s.at)
      const light = u.flash.value,
        mirror = u.mirror.value
      u.flash.value = 0
      u.mirror.value = 1
      for (const obj of props) {
        const box = obj.geometry.boundingBox!
        obj.visible = box.distanceToPoint(s.at) < 20.2 && (s.at.y > 4 || !behindWall(plan, box, s.at))
      }
      try {
        capture.update(renderer, studio)
        s.cube = tex
      } finally {
        u.flash.value = light
        u.mirror.value = mirror
      }
    }
    u.indoor.value = s.cube.texture
    u.reflectOrigin.value.copy(s.at)
    u.reflectRoomMin.value.copy(s.min)
    u.reflectRoomMax.value.copy(s.max)
    u.reflectRegion.value = blend
  }
  return Object.assign(select, {
    invalidate() {
      active = -1
      u.indoor.value = null
      u.reflectRegion.value = 0
      for (const s of stations) s.cube = null
    },
  })
}
export const indoorLight = /* glsl */ `
uniform samplerCube indoor;
uniform vec3 reflectOrigin,reflectRoomMin,reflectRoomMax;
uniform float reflectRegion;
vec3 localGlint(vec3 P,vec3 ray,float roughness){
   if(reflectRegion<.001)return vec3(0.);
   vec3 outside=max(reflectRoomMin-P,P-reflectRoomMax);
   if(max(max(outside.x,outside.y),outside.z)>.07)return vec3(0.);
   vec3 bound=mix(reflectRoomMin,reflectRoomMax,step(vec3(0.),ray));
   vec3 dt=abs(bound-P)/max(abs(ray),vec3(.001));
   vec3 hit=P+ray*min(dt.x,min(dt.y,dt.z));
   vec3 env=textureLod(indoor,hit-reflectOrigin,roughness).rgb;
   return min(env,vec3(3.67))*reflectRegion;
}
`
