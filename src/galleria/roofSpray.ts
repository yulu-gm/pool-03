import * as T from 'three'
import { impact } from '../beads'
import { CX, CZ } from './plan'
import { falling, dropTime, leaks } from './roofLeaks'

// One transparent draw for both leaks and the small crown of droplets.
// The floor shader uses the same positions even when looking at a still.
export function roofSpray(scene: T.Scene, u: Record<string, T.IUniform>) {
  const clock = leaks.map((a) => new T.Vector3(a.x, a.z, 60))
  u.roofDrops = { value: clock }
  const material = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
      varying vec3 tint;
      varying float alpha;
      uniform float houseLoss,flash;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        float trail=length(instanceMatrix[1].xyz);
        vec3 v=normalize(cameraPosition-p.xyz);
        float glint=pow(max(dot(normal,normalize(v+vec3(-.1,1.,.14))),0.),5.);
        float edge=pow(1.-abs(dot(normal,v)),2.);
        tint=vec3(.403,.751,.912)*(.22+1.91*glint+.36*edge)*(1.-.88*houseLoss+.29*flash);
        alpha=(.45+.26*edge)/(1.+trail*27.);
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: `
      uniform float probeBake;
      varying vec3 tint;
      varying float alpha;
      void main(){
        if(probeBake>.5)discard;
        gl_FragColor=vec4(tint,alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), material, leaks.length * 10)
  mesh.position.set(CX, 0, CZ)
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)
  const transform = new T.Matrix4()
  return (active: boolean, x: number, z: number) => {
    mesh.visible = false
    if (!active) return
    let count = 0
    const place = (x: number, y: number, z: number, r: number, l: number) =>
      mesh.setMatrixAt(count++, transform.makeScale(r, l, r).setPosition(x, y, z))
    for (let i = 0; i < leaks.length; i++) {
      const site = leaks[i]
      const { age, next } = impact(site, u.time.value)
      clock[i].z = age
      if (Math.hypot(site.x - x, site.z - z) > 12.4) continue
      if (next < dropTime) {
        const { height, speed } = falling(next)
        const l = Math.min(height, 0.0048 + speed * 0.0043)
        if (l > 0.0003) place(site.x, height, site.z, 0.0034, l)
      }
      if (age > 0.247) continue
      for (let j = 0; j < 9; j++) {
        const v = 0.549 + 0.544 * Math.sin(37.9 * j + 1.79 * i) ** 2
        const t = age - 0.0017 * j,
          y = t * (v - 4.905 * t)
        if (t <= 0 || y <= 0) continue
        const d = t * (0.339 + 0.79 * Math.sin(j * 6.875 + i) ** 2)
        const a = j * 2.4 + i * 0.782
        place(site.x + d * Math.cos(a), y + 0.003, site.z + d * Math.sin(a), 0.00185, 0.00317)
      }
    }
    mesh.count = count
    mesh.visible = count > 0
    if (count) mesh.instanceMatrix.needsUpdate = true
  }
}
