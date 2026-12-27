import * as T from 'three'
import type { Uniforms } from './workshop'
import type { scenery } from './scenery'
import type { Operator, createOperator } from './operator'
import { around } from './blocking'
import { hingeX, hingeZ, leafAngle } from './swivel'
import { unit, dial } from './deposition'

const { sin, cos, min, max, PI } = Math
const ramp = (a: number, b: number, t: number) => T.MathUtils.smoothstep(t, a, b)
type View = (at: T.Vector3) => void
export type Negative = number[]
export const end17 = 10.59
export const end07 = 7.41

// The LCD has its own transfer curve, scan jitter and overlaid date. It
// exists in the room, so a zoom or an exported clip records the display.
function lcd(clock: T.IUniform) {
  const screen = document.createElement('canvas')
  screen.width = 360
  screen.height = 270
  const g = screen.getContext('2d')!
  const stamp = new T.CanvasTexture(screen)
  stamp.anisotropy = 4
  const signal = { value: null as T.Texture | null },
    lit = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { stamp: { value: stamp }, clock, signal, lit },
    vertexShader: /* glsl */ `varying vec2 tc;
 void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: /* glsl */ `varying vec2 tc;
 uniform sampler2D stamp,signal;
 uniform float clock,lit;
 float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*vec3(.197,.246,.132));v+=dot(v,v.zyx+9.337);return fract((v.x+v.y)*v.z);}
 void main(){
    vec2 line=floor(tc*vec2(354.,252.));
    float field=floor(clock*25.);
    float n=hash(line+field)-.5;
    vec2 q=tc;
    q.x+=.004*(hash(vec2(field,line.y))-.5)+.003*step(.946,tc.y)*sin(19.*clock);
    vec3 p=texture2D(signal,q).rgb;
    float l=dot(p,vec3(.227,.687,.086));
    vec3 c=vec3(.41,.591,.532)*(l/(l+.307))+.029*n;
    c=mix(c,c.bgr,.26);
    c=max(c,texture2D(stamp,q).rgb*.694);
    c*=.96+.067*cos(1578.*tc.y);
    c*=1.-.611*dot(tc-.5,tc-.5);
    gl_FragColor=vec4(max(vec3(.0),mix(vec3(.002,.004,.005),c,lit)),1.);
 }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(0.174, 0.1305), material)
  mesh.position.set(0, 0.004, 0.0298)
  let shown = -1
  function print(second: number, freeze: boolean) {
    const key = second + (freeze ? 100 : 0)
    if (shown === key) return
    shown = key
    g.fillStyle = '#000'
    g.fillRect(0, 0, 360, 270)
    g.fillStyle = '#e7eee2'
    g.font = 'bold 19px monospace'
    g.fillText('CAM 04', 14, 29)
    g.fillText(freeze ? 'STILL' : 'PLAY ►', 269, 29)
    g.fillText('1998. 7.17', 14, 253)
    g.fillText('23:10:' + second, 248, 253)
    stamp.needsUpdate = true
  }
  return { mesh, signal, lit, print }
}
// Record only a short history of the local rig. A second camera can replay
// the original footfall phase, turns, crouch and cabinet door. No microphone,
// screen recording or media permission is necessary.
export function historian(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  objects: ReturnType<typeof scenery>,
  body: ReturnType<typeof createOperator>,
  u: Uniforms,
  showRoom: View
) {
  const { evidence, reader } = objects
  const film = new T.PerspectiveCamera(46, 4 / 3, 0.043, 52)
  const witness = new T.PerspectiveCamera(66, 4 / 3, 0.081, 54)
  const view = lcd(u.time)
  evidence.monitor.add(view.mesh)
  let shelf: T.WebGLRenderTarget | undefined, field: T.WebGLRenderTarget | undefined
  let history: Negative[] = [],
    receipt = -1,
    started = -1,
    projected = -100,
    paused = -1
  let frames = 0,
    locks = 0,
    finalFrame = -1,
    firstFrame = -1,
    clipAge = -1
  const operator: Operator = {
    x: 0,
    z: 0,
    floor: 0,
    angle: 0,
    stride: 0,
    phase: 0,
    crouch: 0,
    step: 0,
    vx: 0,
    vz: 0,
  }
  const anchor = new T.Vector3(),
    direction = new T.Vector3(),
    base = new T.Vector3()
  const grip = { at: new T.Vector3(), amount: 0 }
  const anchorEye = new T.Vector3()
  let doorAt = 0,
    shelfAt = 0
  const startLedger = (now: number, roll: Negative[]) => {
    history = roll
    doorAt = (history.find((v) => v[16] > 0.011)?.[0] ?? Infinity) - 0.093
    shelfAt = (history.find((v) => v[17] > 0.013)?.[0] ?? Infinity) - 0.069
    if (history[0]?.[16] > 0.93) doorAt = -Infinity
    started = now
    finalFrame = -1
    view.lit.value = 1
  }
  function stop() {
    started = -1
    view.lit.value = 0
    firstFrame = finalFrame = -1
    clipAge = -1
  }
  function configureLobby(t: number) {
    // Four short, imperfect reframings. Mid-pan field loss is timed to
    // the old counter and the hotel bell. The last eleven fields repeat.
    const time = Math.floor(min(10.453, t) * 24) / 24
    const jolt = 0.0029 * sin(time * 2.826) + 0.0016 * sin(time * 15.476)
    const hand = 0.0042 * cos(time * 3.564) + 0.0029 * sin(time * 6.618 + cos(time))
    if (time < 1.989) {
      film.position.set(29.423, 1.591, 35.539)
      film.rotation.set(0.229 + hand + jolt, -1.485 + hand, -0.027 + jolt, 'YXZ')
      film.fov = 32.37
    } else if (time < 5.709) {
      const dip = ramp(2.071, 3.127, time),
        step = ramp(0.712, 3.716, time)
      const bow = 0.039 * sin(step * PI)
      film.position.set(26.322 - 1.437 * step, 1.611 - bow + 0.016 * sin(step * 13), 35.674 - 0.416 * step)
      film.rotation.set(
        0.117 - 0.402 * dip + jolt,
        1.468 + 0.129 * dip + hand,
        -0.017 + 0.023 * sin(time * 1.49),
        'YXZ'
      )
      film.fov = 51.6 - 21.9 * ramp(2.929, 4.791, time)
    } else {
      const rise = ramp(6.71, 8.877, time)
      film.position.set(29.342 + 0.384 * rise, 1.152 + 0.136 * rise, -43.237 + 0.063 * cos(time * 1.461))
      anchor.set(dial[0], 1.851 + 1.42 * rise, dial[2])
      film.lookAt(anchor)
      film.rotateZ(-0.022 + 0.007 * sin(time * 2.841))
      film.rotateY(jolt)
      film.rotateX(hand)
      film.fov = 46 - 29.4 * ramp(7.31, 9.847, time)
    }
    film.updateProjectionMatrix()
    film.updateMatrixWorld()
  }
  function configureRoom(age: number) {
    const end = history[history.length - 1][0]
    const recordLength = min(end07, Math.max(0.06, end - history[0][0]))
    // Keep the original clock rate even if the visitor used a shortcut.
    // A short leader holds its first field until the door sequence starts.
    const seek = max(end - recordLength, end - end07 + min(age, end07))
    let n = 0
    while (n < history.length - 2 && history[n + 1][0] < seek) n++
    const a = history[n],
      b = history[n + 1] || a
    const u = T.MathUtils.clamp((seek - a[0]) / max(0.0001, b[0] - a[0]), 0, 1)
    const mix = (j: number) => a[j] + u * (b[j] - a[j])
    operator.x = mix(1)
    operator.z = mix(2)
    operator.floor = mix(3)
    operator.angle = a[4] + u * around(b[4] - a[4])
    operator.phase = a[5] + u * around(b[5] - a[5])
    operator.stride = mix(6)
    operator.step = mix(7)
    operator.crouch = mix(8)
    operator.vx = mix(9)
    operator.vz = mix(10)
    // Solve the last step and coat sleeve locally. A macro shot through
    // the lens is not a head position. Feet stay down while the torso leans.
    const open = mix(16),
      gone = mix(17)
    const handle = ramp(-0.571, -0.038, seek - doorAt) * (1 - ramp(0.704, 1.179, seek - doorAt))
    const reel = ramp(-0.499, 0.012, seek - shelfAt)
    const touch = max(handle, reel)
    const comeIn =
      doorAt === -Infinity ? 0 : ramp(-1.14, -0.09, seek - doorAt) * (1 - ramp(2.43, 3.83, seek - doorAt))
    const lean = max(comeIn, ramp(-1.143, -0.091, seek - shelfAt))
    const bow = max(
      ramp(0.492, 1.396, seek - doorAt) * (1 - ramp(1.62, 2.34, seek - doorAt)),
      ramp(-0.71, -0.03, seek - shelfAt)
    )
    const carry = ramp(0.068, 0.543, seek - shelfAt)
    const dx = 0.763 - operator.x,
      dz = 13.563 - operator.z
    const walk = Math.min(1, Math.hypot(dx, dz) * 1.19) * Math.sin(Math.PI * lean)
    operator.phase += lean * 6.32
    operator.stride = operator.stride * (1 - lean) + 0.71 * walk
    operator.vx += (dx - operator.vx) * walk
    operator.vz += (dz - operator.vz) * walk
    operator.x += dx * lean
    operator.z += dz * lean
    operator.crouch += (0.387 + 0.41 * bow - operator.crouch) * lean
    operator.angle += around(0.197 - operator.angle) * lean
    witness.position.set(mix(11), mix(12), mix(13))
    anchorEye.set(
      0.747 + 0.042 * open,
      1.394 - 0.156 * bow + 0.128 * carry + 0.011 * sin(7.1 * age),
      13.383 - 0.203 * bow + 0.231 * carry
    )
    witness.position.lerp(anchorEye, lean)
    witness.rotation.set(
      mix(14) * (1 - lean) - (0.387 - 0.159 * bow) * lean,
      operator.angle,
      mix(15) - 0.061 * lean,
      'YXZ'
    )
    witness.updateMatrixWorld()
    evidence.setLocker(open, gone, seek - doorAt)
    const aDoor = leafAngle(open)
    grip.at.set(
      hingeX + 0.349 * cos(aDoor) - 0.036 * sin(aDoor),
      0.957,
      hingeZ + 0.349 * sin(aDoor) + 0.036 * cos(aDoor)
    )
    if (reel > 0) {
      const paper = evidence.video
      paper.visible = true
      paper.position.x += 0.064 * carry
      paper.position.z += 0.418 * carry
      paper.position.y -= 0.142 * carry
      paper.rotation.y += 0.707 * carry
      paper.rotation.x -= 0.972 * carry
      grip.at.lerp(paper.position.clone().add(new T.Vector3(-0.052, 0.008, 0.039)), reel / (handle + reel))
    }
    grip.amount = touch
    operator.grip = grip
    film.position.set(3.421, 2.613, 15.423)
    film.rotation.set(-0.429, 0.982, 0.017, 'YXZ')
    film.fov = 31.69
    film.updateProjectionMatrix()
    film.updateMatrixWorld()
  }
  function shoot(
    now: number,
    viewer: T.PerspectiveCamera,
    tripod: boolean,
    time: number,
    target: T.WebGLRenderTarget
  ) {
    const save = renderer.getRenderTarget()
    const flash = u.flash.value,
      mirror = u.floorMirror.value,
      held = u.hasOperator.value
    const floor = u.liftSignal.value.x
    const old = objects.parts.cap.position.y
    const door = objects.leaves.map((v) => v.mesh.position.z)
    const previous = u.contacts.value[1].clone()
    try {
      u.flash.value = u.floorMirror.value = u.hasOperator.value = 0
      if (tripod) configureRoom(time)
      else configureLobby(time)
      showRoom(film.position)
      if (tripod) evidence.restore()
      objects.tick(now, film.position)
      if (tripod) {
        configureRoom(time)
        u.contacts.value[1].set(operator.x, operator.floor, operator.z, 0.41)
      } else {
        u.liftSignal.value.x = time < 5.709 ? 5 : 0
        for (const v of objects.leaves) v.mesh.position.z = v.z + 0.432 * v.sign
        if (time > 3.313 && time < 3.616)
          objects.parts.cap.position.y -= 0.019 * sin(((time - 3.313) * PI) / 0.303)
      }
      reader.screen.visible = false
      view.mesh.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, film)
      if (tripod) {
        body.monitor(renderer, witness, film, operator)
        locks++
      } else frames++
    } finally {
      u.flash.value = flash
      u.floorMirror.value = mirror
      u.hasOperator.value = held
      u.liftSignal.value.x = floor
      u.contacts.value[1].copy(previous)
      for (let i = 0; i < door.length; i++) objects.leaves[i].mesh.position.z = door[i]
      objects.parts.cap.position.y = old
      renderer.setRenderTarget(save)
      view.mesh.visible = true
      evidence.restore()
      showRoom(viewer.position)
      objects.tick(now, viewer.position)
    }
  }
  function update(now: number, viewer: T.PerspectiveCamera) {
    const clip = reader.monitor()
    const p = viewer.position
    if (clip.roll && reader.screen.visible && p.distanceTo(reader.screen.position) < 8.34) {
      viewer.getWorldDirection(direction)
      if (direction.dot(base.subVectors(reader.screen.position, p).normalize()) > 0.136) {
        if (receipt !== clip.since) {
          firstFrame = -1
          receipt = clip.since
          clipAge = -1
        }
        const age = max(0, now - clip.since)
        const id = age >= end17 ? 160 : Math.floor(age * 15)
        if (id !== firstFrame) {
          if (!shelf) shelf = new T.WebGLRenderTarget(448, 336, { depthBuffer: true })
          reader.osd(age)
          reader.security.value = shelf.texture
          shoot(now, viewer, false, age, shelf)
          firstFrame = id
          clipAge = age
        }
      }
    }
    if (started >= 0 && history.length && Math.hypot(p.x - unit[0], p.z - unit[2]) < 5.71) {
      const age = max(0, now - started)
      const id = age >= end07 ? 90 : Math.floor(age * 12)
      if (id !== finalFrame) {
        if (!field) field = new T.WebGLRenderTarget(404, 303, { depthBuffer: true })
        view.signal.value = field.texture
        view.print(min(32, 25 + Math.floor(age)), age >= end07 - 0.02)
        shoot(now, viewer, true, age, field)
        finalFrame = id
        projected = now
        paused = age
      }
    }
  }
  return {
    update,
    startLedger,
    stop,
    state: () => ({ frames, locks, receipt, age: clipAge, started, projected, paused }),
  }
}
