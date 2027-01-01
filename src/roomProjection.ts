import * as T from 'three'
import type { Uniforms } from './workshop'
import type { V } from './plan'

// A single cube cannot describe a 40 m run of polished doors, or the eight
// storeys reflected in one another. Unfold both passages and the light well
// into eighteen projections taken straight on. Reproject the reflected ray
// at its actual height on the opposite elevation, even from the bridge.
// This is a low-frequency specular cache, not a background for the player.
export function elevations(
  renderer: T.WebGLRenderer,
  shell: T.Mesh,
  models: T.Mesh[],
  u: Uniforms,
  mobile: boolean,
  type: T.TextureDataType
) {
  const dim = mobile ? 1024 : 2048
  const sheet = new T.WebGLRenderTarget(dim, dim, {
    type,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: false,
  })
  sheet.scissorTest = true
  const studio = new T.Scene()
  studio.add(new T.Mesh(shell.geometry, shell.material))
  const objects = models
    .filter((m) => m.geometry.hasAttribute('inn'))
    .map((m) => new T.Mesh(m.geometry, m.material))
  studio.add(...objects)
  const tasks: { cam: T.OrthographicCamera; view: T.Vector4; bounds: T.Box3 }[] = []
  function view(left: number, bottom: number, w: number, h: number, centre: V, extent: V, axes: number) {
    const d = [-1, 1, -1, 1, -1, 1][axes]
    const axis = [2, 2, 0, 0, 1, 1][axes]
    const W = extent[axis === 0 ? 2 : 0] / 2,
      H = extent[axis === 1 ? 2 : 1] / 2
    const reach = extent[axis] * 0.5
    const lens = new T.OrthographicCamera(-W, W, H, -H, 0.016, Math.min(reach, 2.55) + 9.72)
    const normal = new T.Vector3().setComponent(axis, d)
    const hit = new T.Vector3(...centre).addScaledVector(normal, reach)
    lens.position.copy(hit).addScaledVector(normal, -Math.min(reach, 2.55))
    if (axis === 1) lens.up.set(0, 0, 1)
    lens.lookAt(hit)
    const bounds = new T.Box3()
      .setFromCenterAndSize(new T.Vector3(...centre), new T.Vector3(...extent))
      .expandByScalar(0.14)
    tasks.push({ cam: lens, view: new T.Vector4(left, bottom, w, h).multiplyScalar(dim / 2048), bounds })
  }
  for (let j = 0; j < 6; j++)
    view(
      j < 4 ? 352 * j : 1408,
      j < 4 ? 0 : (j - 4) * 352,
      352,
      j < 4 ? 896 : 352,
      [15.45, 13.335, 35.32],
      [10.58, 26.67, 10.76],
      j
    )
  for (const i of [0, 1]) {
    for (let j = 0; j < 6; j++) {
      const end = j === 2 || j === 3
      const row = i * 4 + (j < 2 ? j : j - 2)
      view(
        end ? 1792 : 0,
        end ? 144 * (j - 2 + 2 * i) : 896 + row * 144,
        end ? 144 : 1792,
        144,
        [29.94, 1.58, i ? 42.67 : 27.97],
        [40.32, 3.16, 3.3],
        j
      )
    }
  }
  let cursor = 0
  function prepare(all: boolean) {
    if (cursor === tasks.length) return
    const light = u.flash.value,
      mirror = u.mirror.value,
      previous = renderer.getRenderTarget()
    u.mirror.value = 1
    u.flash.value = 0
    u.elevationReady.value = -1
    const stop = all ? tasks.length : cursor + 1
    try {
      while (cursor < stop) {
        const job = tasks[cursor++]
        for (const obj of objects) obj.visible = obj.geometry.boundingBox?.intersectsBox(job.bounds) ?? true
        sheet.viewport.copy(job.view)
        sheet.scissor.copy(job.view)
        sheet.texture.generateMipmaps = cursor === tasks.length
        renderer.setRenderTarget(sheet)
        renderer.render(studio, job.cam)
      }
    } finally {
      renderer.setRenderTarget(previous)
      u.mirror.value = mirror
      u.flash.value = light
      u.elevationReady.value = cursor === tasks.length ? 1 : 0
    }
    if (cursor === tasks.length) u.tElevations.value = sheet.texture
  }
  return Object.assign(prepare, {
    invalidate() {
      cursor = 0
      u.elevationReady.value = 0
      u.tElevations.value = null
    },
  })
}

export const roomRays = /* glsl */ `
uniform sampler2D tElevations;
uniform float elevationReady;
vec3 elevation(vec3 p,vec3 r,bool outside,float blur){
 if(elevationReady<.5)return vec3(0.);
 bool rear=p.z>35.;
 vec3 span=outside?vec3(10.58,26.67,10.76):vec3(40.32,3.16,3.3);
 vec3 center=outside?vec3(15.45,13.335,35.32):vec3(29.94,1.58,rear?42.67:27.97);
 vec3 a=clamp((p-center)/span,vec3(-.4997),vec3(.4997));
 vec3 direction=r/span;
 vec3 dist=(.5-sign(r)*a)/max(vec3(.000001),abs(direction));
 float t=min(dist.x,min(dist.y,dist.z));
 vec3 b=a+t*direction;
 bool across=dist.z<=dist.x&&dist.z<=dist.y,end=!across&&dist.x<dist.y;
 float plane=across?(r.z>.0?1.:.0):end?(r.x>.0?3.:2.):(r.y>.0?5.:4.);
 // Camera right is the viewing direction crossed with the chosen up.
 vec2 st=.5+(across?vec2(-b.x*sign(r.z),b.y):end?vec2(b.z*sign(r.x),b.y):vec2(b.x*sign(r.y),b.z));
 vec2 corner,size;
 if(outside){
    corner=plane<4.?vec2(plane*352.,.0):vec2(1408.,(plane-4.)*352.);
    size=vec2(352.,plane<4.?896.:352.);
 }else{
    float j=rear?1.:.0;
    corner=end?vec2(1792.,144.*(plane-2.+j*2.)):vec2(.0,896.+144.*(4.*j+(plane<2.?plane:plane-2.)));
    size=vec2(end?144.:1792.,144.);
 }
 float width=float(textureSize(tElevations,0).x);
 float mip=clamp(blur+.28*log2(.673+t*.536)+log2(width/2048.),.0,width>1536.?4.74:3.74);
 float edge=exp2(ceil(mip))*1066./width;
 vec2 px=corner+clamp(st*size,vec2(edge),size-edge);
 return textureLod(tElevations,px/2048.,mip).rgb;
}
`
