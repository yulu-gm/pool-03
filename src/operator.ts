import * as T from 'three'
import { ground, type Plan } from './plan'

// A single articulated operator drives both the pool shadow and the low-light
// security feed. Never add the body to the first-person scene.
export interface Operator {
  x: number
  z: number
  floor: number
  angle: number
  stride: number
  phase: number
  crouch: number
  step: number
  vx: number
  vz: number
}

export const operatorLight = /* glsl */ `
uniform sampler2D tOperator;
uniform mat4 operatorVP;
uniform vec2 waterShift;
uniform float hasOperator;
float castShade(vec3 p){
  if(hasOperator<.01)return 1.;
  p.xz+=waterShift*max(-.115-p.y,0.);
  vec3 q=(operatorVP*vec4(p,1.)).xyz*.5+.5;
  vec2 test=abs(q.xy-.5);
  if(max(test.x,test.y)>.484||q.z<.14)return 1.;
  float distance=max(.0,(q.z-.37)*12.);
  // Penumbra of an extended source. Channel G is premultiplied metric depth.
  float blur=clamp(log2(1.+distance*1.59),.21,3.9);
  vec2 cov=textureLod(tOperator,q.xy,blur).rg;
  float shadow=cov.x*smoothstep(-.001,.0037,q.z-cov.y/max(.002,cov.x));
  return 1.-shadow*.982;
}
`

export function createOperator(plan: Plan, sun: T.Vector3, mobile: boolean) {
  const scene = new T.Scene()
  const size = mobile ? 256 : 512
  const mask = new T.WebGLRenderTarget(size, size, {
    depthBuffer: true,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  const light = new T.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.055, 12.055)
  // Reparameterize the underwater segment so that the bent light ray projects
  // onto the *same* shadow texel on either side of the interface. Depth still
  // increases away from the sun, including below the surface.
  const a = Math.sqrt(1 - 0.7502 * 0.7502 * (1 - sun.y * sun.y))
  const waterShift = { value: new T.Vector2(sun.x, sun.z).multiplyScalar(0.7502 / a - 1 / sun.y) }
  const shader = new T.ShaderMaterial({
    uniforms: { waterShift },
    vertexShader: `uniform vec2 waterShift;
    void main(){
      vec4 w=instanceMatrix*vec4(position,1.);
      w.xz+=waterShift*max(-.115-w.y,0.);
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
    void main(){

      gl_FragColor=vec4(1.,gl_FragCoord.z,0.,1.);
    }`,
  })
  function shapes(g: T.BufferGeometry, limit: number) {
    const m = new T.InstancedMesh(g, shader, limit)
    m.frustumCulled = false
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(m)
    return m
  }
  const round = shapes(new T.SphereGeometry(1, 18, 12), 48)
  const block = shapes(new T.BoxGeometry(), 5)
  const limbs = shapes(new T.CylinderGeometry(1, 0.83, 1, 16), 20)
  const all = [round, block, limbs]
  const uniforms = {
    waterShift,
    tOperator: { value: mask.texture },
    operatorVP: { value: new T.Matrix4() },
    hasOperator: { value: 0 },
  }
  const mat = new T.Matrix4(),
    dims = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const q = new T.Quaternion(),
    yaw = new T.Quaternion()
  const shift = (a: T.Vector3, b: T.Vector3, k: number) => a.clone().addScaledVector(b, k)
  const ell = (a: T.Vector3, x: number, y = x, z = x, rot = yaw) =>
    round.setMatrixAt(round.count++, mat.compose(a, rot, dims.set(x, y, z)))
  function line(a: T.Vector3, b: T.Vector3, r: number) {
    const dir = b.clone().sub(a)
    const length = dir.length()
    q.setFromUnitVectors(up, dir.normalize())
    limbs.setMatrixAt(limbs.count++, mat.compose(a.clone().lerp(b, 0.5), q, dims.set(r, length, r)))
  }
  // Solve two bones from both ends, using an approximate bend direction.
  function bend(a: T.Vector3, b: T.Vector3, pole: T.Vector3, len: number) {
    const axis = b.clone().sub(a)
    const radius = Math.sqrt(Math.max(0.001, len * len - 0.25 * axis.lengthSq()))
    axis.normalize()
    pole.addScaledVector(axis, -axis.dot(pole)).normalize()
    return a.clone().lerp(b, 0.5).addScaledVector(pole, radius)
  }
  function pose(camera: T.PerspectiveCamera, p: Operator) {
    const k = camera.rotation.y
    const right = new T.Vector3(Math.cos(k), 0, -Math.sin(k)),
      fore = new T.Vector3(-Math.sin(k), 0, -Math.cos(k))
    yaw.setFromAxisAngle(up, k)
    const eye = camera.position
    const dir = camera.getWorldDirection(new T.Vector3())
    const top = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
    const local = (base: T.Vector3, x: number, y: number, z: number) =>
      shift(base, right, x).addScaledVector(up, y).addScaledVector(fore, z)
    const motion = new T.Vector3(p.vx, 0, p.vz)
    if (motion.lengthSq() < 0.05) motion.copy(fore)
    motion.normalize()
    const floor = new T.Vector3(p.x, p.floor, p.z)
    const root = local(floor, -0.041, 0.891 - 0.382 * p.crouch, -0.155 - 0.105 * p.crouch)
    const head = local(eye, -0.064, -0.017, -0.198)
    const chest = local(head, 0.006, -0.276, -0.05 - 0.02 * p.crouch)
    const mid = chest.clone().lerp(root, 0.59)
    all.forEach((m) => (m.count = 0))
    // Skull, hair, chin, neck and a loose jacket.
    ell(head, 0.092, 0.126, 0.11)
    ell(local(head, 0, 0.051, -0.016), 0.098, 0.083, 0.108)
    ell(local(head, 0, -0.055, 0.044), 0.079, 0.076, 0.073)
    ell(local(head, 0, -0.007, 0.104), 0.023, 0.024, 0.027)
    line(chest, head, 0.067)
    ell(chest, 0.216, 0.17, 0.132)
    ell(mid, 0.18, 0.246, 0.132)
    ell(root, 0.183, 0.144, 0.136)
    line(root, chest, 0.143)
    for (const sign of [-1, 1]) {
      const shoulder = local(chest, sign * 0.173, 0.017, 0)
      const hand = shift(eye, dir, sign > 0 ? 0.025 : 0.119)
        .addScaledVector(right, sign > 0 ? 0.058 : -0.039)
        .addScaledVector(top, sign > 0 ? -0.033 : -0.072)
      const elbow = bend(shoulder, hand, local(new T.Vector3(), 0.64 * sign, -1, 0.4), 0.289)
      ell(shoulder, 0.081, 0.08, 0.087)
      line(elbow, shoulder, 0.077)
      ell(elbow, 0.061)
      line(hand, elbow, 0.061)
      ell(hand, 0.047, 0.053, 0.072, camera.quaternion)
      const hip = local(root, sign * 0.103, -0.015, 0)
      const swing = Math.cos(p.phase) * sign
      const lift = Math.max(0, -sign * Math.sin(p.phase))
      const ankle = shift(
        local(floor, sign * 0.116 - 0.036, 0, -0.156),
        motion,
        p.stride * swing * (0.346 - 0.152 * p.step)
      )
      const level = T.MathUtils.clamp(ground(plan, ankle.x, ankle.z), p.floor - 0.21, p.floor + 0.22)
      ankle.y = level + 0.075 + p.stride * lift * (0.116 + 0.079 * p.step)
      const knee = bend(hip, ankle, local(new T.Vector3(), sign * 0.24, 0, 1), 0.416)
      line(knee, hip, 0.099)
      ell(knee, 0.081)
      ell(ankle, 0.055)
      line(ankle, knee, 0.076)
      ell(local(ankle, 0, -0.029, 0.055), 0.059, 0.052, 0.139)
    }
    const housing = shift(eye, top, -0.004).addScaledVector(dir, 0.019)
    block.setMatrixAt(block.count++, mat.compose(housing, camera.quaternion, dims.set(0.097, 0.108, 0.185)))
    line(shift(eye, dir, 0.105), shift(eye, dir, 0.166), 0.047)
    ell(shift(eye, dir, -0.094), 0.034, 0.029, 0.048, camera.quaternion)
    ell(shift(housing, top, 0.065), 0.037, 0.018, 0.07, camera.quaternion)
    all.forEach((m) => (m.instanceMatrix.needsUpdate = true))
    return root
  }
  function draw(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, p: Operator | undefined) {
    uniforms.hasOperator.value = 0
    if (
      !p ||
      p.x > 10.7 ||
      p.z > 12.35 ||
      (p.z < -10.6 && p.z > -29.3) ||
      Math.hypot(camera.position.x - p.x, camera.position.z - p.z) > 0.35
    )
      return
    const root = pose(camera, p)
    light.position.copy(root).addScaledVector(sun, 4.5)
    light.lookAt(root)
    light.updateMatrixWorld()
    uniforms.operatorVP.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    renderer.setRenderTarget(mask)
    renderer.render(scene, light)
    uniforms.hasOperator.value = 1
  }
  // Keep the room depth when drawing the operator into the security feed.
  const monitorMaterial = new T.ShaderMaterial({
    vertexShader: `
     varying vec3 n;
     varying vec3 world;
     void main(){
       world=(instanceMatrix*vec4(position,1.)).xyz;
       n=normalize(mat3(instanceMatrix)*normal);
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
     }`,
    fragmentShader: `
     varying vec3 n;
     varying vec3 world;
     void main(){
       float shade=.031+.027*clamp(world.y,.0,1.);
       float facing=max(.0,dot(normalize(n),vec3(-.12,.963,.228)));
       float fleck=fract(sin(dot(floor(world*157.),vec3(56.251,18.65,33.267)))*4582.);
       float rim=1.-abs(dot(normalize(cameraPosition-world),normalize(n)));
       gl_FragColor=vec4(vec3(shade*(.076+.421*facing+.297*rim*rim)*(.89+fleck*.22)),1.);
     }`,
  })
  function monitor(
    renderer: T.WebGLRenderer,
    viewer: T.PerspectiveCamera,
    security: T.PerspectiveCamera,
    p: Operator
  ) {
    pose(viewer, p)
    const clearing = renderer.autoClear
    scene.overrideMaterial = monitorMaterial
    renderer.autoClear = false
    try {
      renderer.render(scene, security)
    } finally {
      renderer.autoClear = clearing
      scene.overrideMaterial = null
    }
  }
  return { uniforms, draw, monitor }
}
