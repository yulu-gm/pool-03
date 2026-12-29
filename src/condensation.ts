import * as T from 'three'
import { beadSites, impact } from './beads'
import { lampVisibility } from './fieldlight'
import { indoorLight } from './reflections'
import { plantLights } from './fixtures'
import type { Plan } from './plan'
import type { Uniforms } from './workshop'

// The corridor probe gives the water an inverted view of the room.
// Resolve the nearby strip separately, too narrow for the probe.
const light =
  /* glsl */ `
uniform float flash, quality, mirror;
uniform vec3 beamDir, beamOrigin;
varying vec3 P;
varying vec4 fixture;
` +
  lampVisibility +
  indoorLight +
  /* glsl */ `
vec3 lamp(vec3 l, vec3 n){
  float beam = max(0.,dot(-l,beamDir));
  return vec3(1.,.97,.84)*flash*pow(beam,37.)*lampShade(P,n,l,distance(beamOrigin,P));
}
vec3 tube(){
  return fixture.z<.5 ? vec3(.57,.93,.87) : fixture.z<1.5 ? vec3(1.,.68,.33) : vec3(1.,.42,.19);
}
`

const vertex = /* glsl */ `
attribute vec4 data;
varying vec3 P,N;
varying vec4 fixture;
void main(){
  fixture=data;
  // Pinch the top towards the metal just before separation.
  vec3 q=position, n=normal;
  float pinch=max(0.,-data.w), y=max(0.,q.y);
  float width=1.-.56*pinch*y*y;
  n.xz/=width;
  n.y=(n.y+1.12*pinch*y*dot(q.xz,n.xz))/(1.+.83*pinch*y);
  q.xz*=width;
  q.y+=.415*pinch*y*y;
  P=(instanceMatrix*vec4(q,1.)).xyz;
  mat3 m=mat3(instanceMatrix);
  N=normalize(m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
const drop =
  light +
  /* glsl */ `
varying vec3 N;
void main(){
  vec3 n=normalize(N), v=normalize(cameraPosition-P);
  vec3 glint=reflect(-v,n);
  // At this scale approximate the second water-air interface by a
  // sphere. A bright inverted image appears opposite the reflection.
  vec3 inside=refract(-v,n,.751);
  vec3 back=normalize(n-2.*dot(inside,n)*inside);
  vec3 outRay=refract(inside,-back,1.3315);
  vec3 bulb=vec3(fixture.x,2.48,fixture.y)-P;
  vec3 l=normalize(bulb);
  float sheen=pow(max(0.,dot(glint,l)),43.);
  float image=pow(max(0.,dot(outRay,l)),23.);
  float edge=.025+.975*pow(1.-clamp(dot(v,n),0.,1.),4.);
  float gain=(.26+.74*smoothstep(-.31,.02,bulb.y))/(1.+.35*dot(bulb,bulb));
  float blur=max(.0,fixture.w);
  vec3 reflected=localGlint(P,glint,.41+blur);
  vec3 inverted=localGlint(P,outRay,.84+blur);
  vec3 r=mix(inverted,reflected,edge)*.77;
  r+=tube()*gain*(.017+2.12*sheen+2.9*image+.107*edge);
  if(flash>.001){
    vec3 a=normalize(beamOrigin-P);
    r+=lamp(a,n)*(.016+2.69*pow(max(0.,dot(glint,a)),64.)+.209*edge);
  }
  gl_FragColor=vec4(r,(.61+.31*edge)*(1.-.39*blur));
}
`
const stain =
  light +
  /* glsl */ `
uniform sampler2D tField;
void main(){
  vec2 p=P.xz-fixture.xy;
  vec2 pores=texture2D(tField,P.xz*5.62).rg-.5;
  vec2 tooth=texture2D(tField,P.xz*17.32).rg-.5;
  float d=length(p*vec2(1.,1.17)+pores*.061)+.178*pores.x+.067*tooth.y;
  float fringe=1.-smoothstep(.089,.181,d);
  if(fringe<.002) discard;
  float damp=1.-smoothstep(.027,.132,d);
  // Only wet pores reflect the lamp. A wave perturbs these normals
  // briefly, fading into the peripheral patch of damp concrete.
  float wave=length(p)+.002*pores.y-.42*fixture.w;
  float kick=sin(766.*wave)*exp(-168.*abs(wave)-11.*fixture.w);
  vec2 slope=tooth*.47+p*kick/(.004+length(p));
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 v=normalize(cameraPosition-P),a=normalize(beamOrigin-P);
  vec3 r=localGlint(P,reflect(-v,n),1.9)*.113*damp+tube()*(.002+.016*abs(kick));
  if(flash>.001)r+=lamp(a,n)*(.012+.196*pow(max(0.,dot(n,normalize(a+v))),32.)*damp);
  gl_FragColor=vec4(r,fringe*(.16+.33*damp));
}
`

export function condensation(plan: Plan, u: Uniforms) {
  const sites = beadSites(plan).map((site) => {
    const dist = ([x, z]: (typeof plantLights)[number]) => Math.hypot(site.x - x, site.z - z)
    const source = plantLights.reduce((a, b) => (dist(a) < dist(b) ? a : b))
    const satellites = Array.from({ length: 18 }, (_, j) => {
      const across = 0.77 * Math.sin(j * 17.521 + site.x) * (0.58 + 0.42 * Math.cos(j * 15.78))
      // Intersect the radial ray with the facet, not an ideal cylinder.
      const wall = site.radius > 0.1
      const delta = Math.PI / (wall ? 12 : 9)
      const facet = wall ? Math.floor(across / delta) + 0.5 : Math.round(across / delta)
      const radius = (site.radius * Math.cos(delta * 0.5)) / Math.cos(across - facet * delta)
      const a = 0.11 * Math.cos(j * 7.32 + site.z) - 0.033
      const b = radius * Math.sin(across)
      const base = site.radius * (wall ? 1 : Math.cos(delta * 0.5))
      return {
        x: site.x + a * site.dx - b * site.dz,
        z: site.z + a * site.dz + b * site.dx,
        y: site.h + base - radius * Math.cos(across),
        scale: 0.00066 + 0.0016 * Math.cos(j * 2.69) ** 4,
      }
    })
    return { ...site, source, satellites }
  })
  const group = new T.Group()
  function batch(g: T.BufferGeometry, fragmentShader: string, capacity: number) {
    const data = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
    g.setAttribute('data', data)
    const mesh = new T.InstancedMesh(
      g,
      new T.ShaderMaterial({
        uniforms: u,
        vertexShader: vertex,
        fragmentShader,
        transparent: true,
        depthWrite: false,
      }),
      capacity
    )
    mesh.frustumCulled = false
    group.add(mesh)
    return { mesh, data }
  }
  const stains = batch(new T.PlaneGeometry(0.54, 0.54).rotateX(-Math.PI / 2), stain, sites.length)
  const beads = batch(new T.SphereGeometry(1, 16, 12), drop, sites.length * 27)
  const m = new T.Matrix4()
  for (const [i, s] of sites.entries()) {
    stains.mesh.setMatrixAt(i, m.makeTranslation(s.x, 0.0013, s.z))
    stains.data.setXYZW(i, s.x, s.z, s.source[2], 0)
  }
  stains.mesh.material.polygonOffset = true
  stains.mesh.material.polygonOffsetFactor = -1
  stains.mesh.material.polygonOffsetUnits = -1
  function tick(now: number, eye: T.Vector3) {
    group.visible = eye.y < 3.35 && eye.x > 33 && eye.x < 60 && eye.z > 1 && eye.z < 30
    if (!group.visible) return
    let count = 0
    for (const [i, s] of sites.entries()) {
      const { x, z, h, source } = s
      const { age, next } = impact(s, now)
      stains.data.setW(i, Math.min(age, 0.77))
      if (Math.hypot(eye.x - x, eye.z - z) > 7.3) continue
      function place(px: number, y: number, pz: number, r: number, l: number, blur = 0) {
        beads.mesh.setMatrixAt(count, m.makeScale(r, l, r).setPosition(px, y, pz))
        beads.data.setXYZW(count++, source[0], source[1], source[2], blur)
      }
      // Small beads pinned either side of the wet spot, inside the
      // length of uninterrupted pipe before the nearest pipe strap.
      for (const pearl of s.satellites) {
        const r = pearl.scale * (0.94 + 0.06 * Math.sin(now * 0.46 + pearl.x * 7.16))
        place(pearl.x, pearl.y - 0.19 * r, pearl.z, r, 0.89 * r)
      }
      const release = h - 0.01
      const fall = Math.sqrt((2 * release) / 9.81)
      const t = fall - next
      const growth = T.MathUtils.smoothstep(t, -1.84, 0)
      const r = 0.00123 + 0.00328 * growth
      const stretch = T.MathUtils.smoothstep(t, -0.23, 0)
      const l = r * (1.15 + 0.54 * stretch)
      place(x, h - 0.0011, z, 0.0026 - 0.0012 * stretch, 0.0019 + 0.0038 * stretch)
      if (t < 0) {
        place(x, h - l * (0.62 + 0.69 * stretch), z, r, l, -stretch)
      } else {
        // Integrate the last few milliseconds of motion along gravity.
        place(x, release - 4.905 * t * t, z, r, 0.0046 + 0.026 * t, Math.min(1, t * 2))
      }
      if (age < 0.2)
        for (let j = 0; j < 7; j++) {
          const a = 2.401 * j + 1.16 * i
          const t = age - j * 0.002
          const v = 0.604 + 0.194 * Math.sin(4.25 * j + i)
          const y = t * (v - 4.905 * t)
          if (t < 0 || y <= 0) continue
          const d = t * (0.697 + 0.341 * Math.cos(11.7 * j))
          place(x + d * Math.sin(a), 0.0016 + y, z + d * Math.cos(a), 0.0016, 0.0028)
        }
    }
    beads.mesh.count = count
    beads.mesh.instanceMatrix.needsUpdate = true
    beads.data.needsUpdate = stains.data.needsUpdate = true
  }
  return { group, tick }
}
