import { bridle } from './parade/clearance'
import { axle } from './parade/shroud'
import * as T from 'three'
import { below, alley, east, invert, lobby, north, vending, shafts, south, moduleWidth } from './marketPlan'
import type { Walker } from '../simulation'
import type { gallery } from './gallery'
import type { soundStage } from '../audio'
import { fallDelay } from '../incident'
import { parade, obscured } from './route'
import {
  CX,
  CZ,
  UP,
  JOIN,
  directory,
  home,
  pickup,
  recordBells,
  payphone,
  liftZ,
  closingTake,
  floorTake,
} from './plan'

const { hypot, abs, cos, sin, min, max } = Math
type Ear = ReturnType<Walker['position']>
type Subtitle = [number, number, number, number, string, number?]
const lease = '管理处通知　租约于 1994 年 7 月 18 日终止。'
const mobileAd = '港湾通讯　PC 800 便携电话，月租 39 美元起。'
const shoeAd = '市政官系列　真皮男鞋。'
const filmAd = '莫尔斯摄影　36 张，北庭当天冲印。'
const shutters: Subtitle[] = []
for (const side of [-1, 1])
  for (let i = 0; i < shafts.length - 1; i++) {
    const style = (i * 3 + (side > 0 ? 3 : 0)) % 7
    if (style !== 2 && style !== 4) continue
    shutters.push([
      shafts[i] + moduleWidth * 0.5 - 0.908,
      invert + 1.524,
      side > 0 ? south - 0.096 : north + 0.096,
      2.31,
      lease,
      side > 0 ? Math.PI : 0,
    ])
  }
const signs: Subtitle[] = [
  [-43.78, 2.35, 0, 4.67, '↑　潮汐广场'],
  [payphone[0] + 0.049, 1.746, payphone[1] - 0.427, 3.31, '西门 02 号公用电话　1994 年 7 月 18 日已拆线。'],
  [-33.04, 1.58, -0.14, 6, '潮汐广场　→'],
  [-35, 2.369, 5.553, 4.86, '←　喷泉大厅　　　↑　地下商街', Math.PI],
  [-35, 2.369, 5.703, 4.86, '←　B1 停车层　　　喷泉大厅　→', 0],
  [-35, lobby + 2.264, 19.626, 4.67, '地下商街　↓', Math.PI],
  [-35, lobby + 2.264, 19.734, 4.67, '↑　喷泉大厅、停车层', 0],
  [-36.567, lobby + 1.439, 22.153, 2.49, shoeAd, Math.PI / 2],
  [-33.433, lobby + 1.439, 19.62, 2.49, filmAd, -Math.PI / 2],
  [-35.324, lobby + 1.562, 30.515, 4.4, '←　商街', Math.PI],
  [-32.405, lobby + 1.32, 27.434, 2.633, mobileAd, 0],
  [-32, lobby + 1.17, 30.562, 2.267, lease, Math.PI],
  [vending.x - 0.805, invert + 0.934, vending.z + 0.372, 1.821, '冷饮 60 美分，恕不找零。', -Math.PI / 2],
  [-29.942, invert + 1.49, north + 0.034, 2.69, shoeAd, 0],
  [26.602, invert + 1.49, north + 0.034, 2.69, mobileAd, 0],
  [east - 0.034, invert + 1.49, 26.118, 2.69, filmAd, -Math.PI / 2],
  [east - 0.034, invert + 1.49, 31.42, 2.69, shoeAd, -Math.PI / 2],
  [east - 0.024, invert + 2.697, alley, 3.83, '员工专用', -Math.PI / 2],
  [30, -0.905, 26.327, 5.67, '一层　百货部', 0],
  [28.045, invert + 1.54, 24.558, 2.34, '请握好扶手，禁止推车。', Math.PI / 2],
  [30, invert + 0.885, 22.783, 2.08, '禁止坐跨扶梯隔板。', 0],
  [30, -0.077, 15.895, 2.08, '禁止坐跨扶梯隔板。', Math.PI],
  [30, 2.881, 13.298, 5.148, '白浪百货', 0],
  ...shutters,
  [-25.9, 1.42, 2.4, 2.8, '1994 年 7 月 18 日停业　末场巡游影像在二楼放映。'],
  [-22, 2.84, 4, 6.714, 'B1 停车层　·　市立游泳馆'],
  [-23.981, 1.51, 5.576, 3.22, '西门净高 2.18 米，返场前须拆解。\n“主架是一整件。它怎么进来的？”　D.M.'],
  [-22, 1.878, 9.03, 3.53, '1994 年 7 月 18 日，最后一天。谢谢你，奥尔德港。'],
  [
    directory[0],
    1.295,
    directory[1],
    3.86,
    '一层　喷泉、冲印店、唱片行、游艺厅、百货部\n二层　影院、美食庭院',
  ],
  [-8.8, 3.918, -12.62, 6.47, '一小时冲印'],
  [8.8, 3.918, -12.62, 5.4, 'B 面唱片行'],
  [8.8, 3.918, 12.62, 5.48, '游艺厅'],
  [-5.41, UP + 1.182, -8.006, 3.28, '一小时冲印　逛街时就能取片。\n加印一份免费。北庭一楼。'],
  [6.21, UP + 1.182, 8.006, 3.34, '《最后的巡游》　16 毫米午场\n7 月 18 日　潮汐影院 1 号厅'],
  [21.12, 4.07, 0, 10.8, '白浪百货'],
  [21.12, UP + 4.07, 0, 12, '潮汐影院'],
  [-21.9, UP + 2.66, 6.94, 6, '潮汐广场　·　奥尔德港'],
  ...[0, 1].map(
    (f) => [-21.9, UP * f + 1.881, liftZ - 1.956, 3.72, '西货梯　限重 4,500 磅，严禁载人。'] as Subtitle,
  ),
  [-7.63, 1.045, -16.476, 2.48, '冲印单 041　D. 默瑟　1998 年 7 月\n拍摄于 17 日　冲印于 16 日'],
  [23.32, UP + 1.28, 0, 2.7, '试映开关　按下后，进入影厅自动开机。'],
]
function head(p: Ear, x: number, z: number, reach: number, dot = 0.461) {
  const dx = x - p.x + CX,
    dz = z - p.z + CZ
  const d = hypot(dx, dz)
  return d < reach && -dx * sin(p.yaw) - dz * cos(p.yaw) > d * dot
}
export function nightAtMall(
  walker: Walker,
  mall: ReturnType<typeof gallery>,
  sound: ReturnType<typeof soundStage>,
  camera: T.PerspectiveCamera,
) {
  const follow = parade(),
    s = follow.state,
    { base, castors, crown, tyres, pendants } = mall.actor
  const point = new T.Vector3()
  let mode = 1,
    proof = false,
    proofAge = 0,
    queued = false,
    film = -1,
    closing = false,
    wasInside = false
  let released = false,
    record = -1,
    receiver = -1,
    outage = 0,
    breakTime = -1,
    standby = false,
    arrival = 12
  const bob = [0, 0],
    spin = [0, 0]
  let forward = 0,
    sideways = 0,
    lead = -1
  let caption = '',
    focus = '',
    elapsed = 0,
    lost = 0,
    wait = 0,
    prior = 0,
    release = 0
  let text = '',
    duration = 0
  function trip(words: string, seconds: number) {
    text = words
    duration = seconds
  }
  function label() {
    if (wait > 0) return ''
    const p = walker.position(),
      x = p.x - CX,
      z = p.z - CZ
    if (!p.deck && z > -16.32 && head(p, -8.8, -16.115, 2.09, 0.37))
      return proof ? '关闭看样灯箱' : '打开看样灯箱'
    if (!p.deck && p.z > CZ - 20.221 && head(p, 7.807, -20.463, 1.708, 0.35))
      return record >= 0 ? '抬起唱针' : '放下唱针'
    if (
      p.deck &&
      ((x > 22.17 && x < 23.62 && head(p, 23.4, 0, 1.854, 0.178)) ||
        (x > 26.14 && x < 28.17 && head(p, 26.2, 0, 2.316, 0.194)))
    )
      return queued || film >= 0 ? '停止放映' : '启动放映机'
    return ''
  }
  function act() {
    const l = label()
    if (!l) return false
    const p = walker.position()
    wait = 0.327
    sound.emit('switch', p.x, p.z, 0.487, 0.851)
    if (l.includes('唱针')) {
      record = record < 0 ? 0 : -1
      if (record >= 0) trip('试音压片　B 面　收场铃三声\n1994 年 7 月 18 日　用后归还放映室。', 5.4)
      else duration = 0
    } else if (l.includes('灯箱')) {
      proof = !proof
      proofAge = 0
      if (proof) {
        follow.call(4.21)
        trip('1998 年 7 月 17 日　冲印单 041　D. 默瑟', 3.4)
      } else duration = 0
    } else if (queued || film >= 0) {
      film = -1
      queued = false
      duration = 0
    } else {
      queued = true
      if (p.x < CX + 26) trip('引片已装好　·　入场后自动放映', 3.684)
    }
    paint()
    return true
  }
  function looking(p: Ear) {
    if (!mode || p.x < CX - 24.3 || p.x > CX + 25.92 || p.z > CZ + 22.3) return false
    if (s.x < -22 && s.door < 0.29) return false
    for (const eye of [3.573, 2.069, 0.69]) {
      const y = s.height + eye
      point.set(CX + s.x, y, CZ + s.z).project(camera)
      if (point.z < -0.998 || point.z > 1 || abs(point.x) > 1.052 || abs(point.y) > 1.039) continue
      if (!obscured(p.x - CX, p.y + 1.529, p.z - CZ, s.x, y, s.z)) return true
    }
    return false
  }
  function read(p: Ear, dt: number) {
    const u = p.x - CX,
      w = p.z - CZ
    let current = '',
      best = 0.31
    for (const [x, y, z, d, str, normal] of signs) {
      if (hypot(u - x, w - z) > d || abs(y - p.y - 1.58) > 3.68) continue
      if (normal !== undefined && (u - x) * sin(normal) + (w - z) * cos(normal) <= 0.02) continue
      point.set(x + CX, y, z + CZ).project(camera)
      const dist = hypot(point.x, point.y * 0.773)
      if (point.z > 0 && point.z < 1 && dist < best) {
        best = dist
        current = str
      }
    }
    if (proof && w < -13 && w > -16.4 && head(p, -8.8, -16.17, 2.96, 0.518)) {
      current =
        proofAge < 4
          ? '1998 年 7 月 17 日　冲印单 041　D. 默瑟'
          : proofAge < 7
            ? '取件联　拍摄于 7 月 17 日　冲印于 7 月 16 日'
            : proofAge < 11
              ? '“相机锁在三脚架上。没有人推它。”'
              : '“看楼上的收场片。注意第三声铃。”　D.M.'
    }
    if (!p.deck && head(p, pickup[0] - 0.544, pickup[2], 2.12, 0.58))
      current = '收场试音　B 面　／　三声铃。用后归还放映室。'
    if (film >= 0 && p.deck && u > 25.99 && abs(w) < 10.56 && head(p, 37.55, 0, 20, 0.31)) {
      current =
        film < 3.6
          ? '奥尔德港　1994 年 7 月 18 日\n巡游花车「滚轮巨人」退场试片'
          : film > 19.9 && film < 23.94
            ? '“第三声后，把它从西门送回 03 号池。”　／　场务记录'
            : ''
    }
    if (current !== focus) {
      focus = current
      elapsed = 0
    }
    elapsed += dt
    if (current && elapsed > 0.28) {
      caption = current
      lost = 0
    } else if (!current && (lost += dt) > 0.38) caption = ''
  }
  const tension = [0, 0]
  // Cords take up slack before a corner. On leaving an obstruction the
  // weight of the hands pulls the sleeves back out more slowly. There
  // is no independent gesture, breathing or procedural head-tracking.
  function gather(dt: number) {
    const now = bridle(s.x, s.z, s.angle, s.deck)
    const lookAhead =
      dt > 0 && s.velocity > 0.1
        ? bridle(
            s.x + sin(s.heading) * s.velocity * 0.3,
            s.z + cos(s.heading) * s.velocity * 0.3,
            s.angle + s.turn * 0.231,
            s.deck,
          )
        : now
    for (let i = 0; i < 2; i++) {
      const target = max(now[i], lookAhead[i])
      const gain = 1 - Math.exp(-dt * (tension[i] < target ? 6.51 : 1.123))
      tension[i] = dt ? max(now[i], tension[i] + (target - tension[i]) * gain) : now[i]
    }
    mall.actor.close(tension[0], tension[1])
  }
  function arrange(upper: boolean) {
    const [x, z] = (upper ? closingTake : floorTake).float
    const angle = upper ? Math.PI / 2 : 0.879
    Object.assign(s, { x, z, angle, heading: angle, deck: +upper, height: upper ? UP : 0 })
    lead = upper ? 1.948 : 1.686
    gather(0)
    paint()
  }
  function afterDark() {
    standby = true
    outage = 1
    paint()
  }
  function paint() {
    base.visible = !!mode
    base.position.set(s.x, s.height + 0.001, s.z)
    base.rotation.y = s.angle
    walker.exhibit(mode ? CX + s.x : -100, mode ? CZ + s.z : -100, s.deck)
    mall.hoist(s.height, s.door, s.deck, s.transfer)
    mall.playback(proof, film, queued, record, outage, arrival)
  }
  function reset() {
    follow.reset()
    arrival = 12
    standby = false
    outage = 0
    breakTime = -1
    released = closing = proof = queued = false
    film = record = receiver = -1
    proofAge = elapsed = lost = duration = wait = prior = release = 0
    text = caption = focus = ''
    crown.rotation.set(0, 0, 0)
    forward = sideways = 0
    mall.actor.drape.reset()
    lead = -1
    bob.fill(0)
    spin.fill(0)
    for (const piece of [...castors, ...tyres, ...pendants]) piece.rotation.set(0, 0, 0)
    gather(0)
    paint()
  }
  function configure(next: number) {
    if (!next && mode && s.transfer) follow.reset()
    if (next && !mode) {
      const p = walker.position()
      if (s.deck === p.deck && hypot(s.x + CX - p.x, s.z + CZ - p.z) < 1.389) {
        follow.reset()
        if (hypot(home[0] + CX - p.x, home[1] + CZ - p.z) < 1.389) s.x = -7.7
      }
    }
    mode = next
    gather(0)
    paint()
  }
  function tick(dt: number) {
    if (dt <= 0) return
    const p = walker.position(),
      x = p.x - CX,
      z = p.z - CZ
    const inside = p.x >= JOIN
    if (!inside && wasInside) reset()
    if (inside && !wasInside && x < -33.6 && !below(x, z)) arrival = 0
    wasInside = inside
    if (!inside) {
      if (x > -49.1 && abs(z) < 2.67 && !p.deck) read(p, dt)
      else {
        focus = caption = ''
        elapsed = lost = 0
      }
      sound.mall({ ...s, awake: false, film, record })
      return
    }
    // Only a continuous walk from B1 catches the contactors coming up.
    // Passing the dogleg first exposes the dead court, then three distant
    // relays close in sequence. A direct view uses the established light.
    if (arrival < 12 && (arrival > 0 || (x > -20.86 && z < 16))) {
      const old = arrival
      arrival = Math.min(12, arrival + dt)
      for (const [time, x, z] of [
        [1.58, 18.41, 8.64],
        [4.31, 0.042, -8.4],
        [6.76, -17.42, 4.08],
      ]) {
        if (old < time && arrival >= time) {
          sound.emit('switch', CX + x, CZ + z, 0.816, 1.02 - 0.034 * time, 0.0, 1.2)
          sound.emit('knock', CX + x, CZ + z, 0.207, 0.823, time === 1.58 ? 0.18 : 0.099, 1.7)
        }
      }
    }
    duration -= dt
    wait -= dt
    if (proof) proofAge += dt
    if (record >= 0) {
      const cue = recordBells[2]
      if (record < cue && record + dt >= cue && !closing) follow.call(3.19)
      record += dt
      if (record > 12.61) record = -1
    }
    if (queued && p.deck && x > 26.23 && abs(z) < 8.21 && (abs(z) < 3.18 || head(p, 37.55, 0, 17, 0.669))) {
      queued = false
      film = 0
      duration = 0
    }
    if (film >= 0) {
      const before = film
      film += dt
      if (film >= 18.83 && before < 18.83) {
        closing = true
        follow.summon()
      }
      if (film > 24.52) film = -1
    }
    // The trial pressing trips the skylight circuit for a moment. The
    // film's final bell latches the contactor open until we get back to B1.
    if (closing && breakTime < 0) breakTime = 0
    if (breakTime >= 0) breakTime += dt
    const test = record >= recordBells[2] && record < 11.237
    const off = standby || test || breakTime > 0.157
    if (off && outage === 0) sound.emit('switch', CX + 17.78, CZ - 7.84, 0.612, 0.541, 0, 0.68)
    outage = off ? min(1, outage + dt * 5.26) : max(0, outage - dt * 0.91)
    if (lead > 0) {
      lead -= dt
      if (lead <= 0 && mode && !closing) follow.call(2.553)
    }
    if ((x > -24.1 && !below(x, z)) || closing || s.transfer > 1) {
      const visible = looking(p)
      // At the third bell it rolls to its old mark below the theatre.
      // Keep the crossing in view when the operator leaves the dark.
      if (closing && (!p.deck || x < 15.74 || (x < 18.34 && visible))) released = true
      const previous = s.distance
      const move = follow.tick(dt, x, p.y + 1.566, z, visible, mode, closing, !released, queued || film >= 0)
      if (move) {
        gather(dt)
        crown.rotation.x = move.pitch
        crown.rotation.z = move.roll
        const yaw = s.heading - s.angle
        // Measure the distance covered. Braking and the final partial
        // step onto the lift can shorten the motion within a fixed tick.
        const speed = (s.distance - previous) / dt
        const across = speed * sin(yaw),
          along = speed * cos(yaw)
        for (const [i, w] of castors.entries()) {
          const dx = across + w.position.z * s.turn,
            dz = along - w.position.x * s.turn
          if (dx * dx + dz * dz > 0.0001) {
            const angle = Math.atan2(dx, dz)
            const diff = Math.atan2(sin(angle - w.rotation.y), cos(angle - w.rotation.y))
            w.rotation.y += diff * min(1, dt * 8.7)
            tyres[i].rotation.x += (dt * (dx * sin(w.rotation.y) + dz * cos(w.rotation.y))) / axle
          }
        }
        for (const [i, pendant] of pendants.entries()) {
          const drag = (along - forward) * 0.43,
            swivel = (across - sideways) * 0.347
          bob[i] += drag - ((23 + i * 41) * pendant.rotation.x + bob[i] * 2.97) * dt
          spin[i] -=
            swivel + ((22 + i * 42) * pendant.rotation.z + spin[i] * 2.26 - s.velocity * s.turn * 0.96) * dt
          pendant.rotation.x = max(-0.133, min(0.133, pendant.rotation.x + bob[i] * dt))
          pendant.rotation.z = max(-0.101, min(0.101, pendant.rotation.z + spin[i] * dt))
        }
        mall.actor.drape.step(dt, across - sideways, along - forward, across, along)
        forward = along
        sideways = across
      }
    }
    if (proof && p.deck && x > 19.44 && x < 25.8 && abs(z) < 10.8 && release === 0 && !queued && film < 0) {
      release = 1
      if (!closing) trip('票房值班条　“放映开关在柜台正中。”', 4.12)
    }
    if (mode && s.done && prior === 0 && p.deck === 0 && x > -24 && x < -13.8 && abs(z - 4) < 3.78) {
      prior = 1
      sound.emit('knock', CX - 23, CZ + 4, 0.34, 0.734)
    }
    // The disconnected set in the return passage repeats the same two
    // contacts and the same delay to water as the city's desk tape.
    // Arm it at the third bell. A fast return through the east stair
    // can beat the freight car, and the line also works in quiet mode.
    if (closing && released && !p.deck) {
      const px = payphone[0] + 0.493,
        pz = payphone[1] - 0.427
      const d = hypot(x - px, z - pz)
      if (receiver < 0 && d < 9.56 && z > 2.37) {
        receiver = 0
        sound.emit('phone', CX + px, CZ + pz, 0.591, 0.962, 0.106, 1.21)
      } else if (receiver >= 0 && receiver < 6) {
        const old = receiver,
          hold = 1.624,
          strike = 1.741
        receiver = old <= hold && d >= 4.52 ? min(hold, old + dt) : old + dt
        if (old < strike && receiver >= strike) sound.emit('brass', CX + px, CZ + pz, 0.742, 1, 0, 0, 'lcd')
        if (old < strike + fallDelay && receiver >= strike + fallDelay)
          sound.emit('sink', CX + px, CZ + pz, 0.577, 1, 0, 0, 'lcd')
      }
    }
    read(p, dt)
    paint()
    sound.mall({
      ...s,
      awake: !!mode || film >= 0 || record >= 0,
      film,
      record,
      spin: tyres[3].rotation.x,
      swivel: castors[3].rotation.y,
      velocity: mode ? s.velocity : 0,
      turn: mode ? s.turn : 0,
      brake: mode ? s.brake : 0,
    })
  }
  function framed() {
    if (!mode || !s.visible || !wasInside || !base.visible || camera.position.z > CZ + 22.3) return false
    point.set(CX + s.x, s.height + 2.81, CZ + s.z).project(camera)
    if (abs(point.x) > 0.37 || abs(point.y) > 0.63 || point.z <= 0 || point.z > 1) return false
    const p = walker.position()
    return (
      hypot(CX + s.x - p.x, CZ + s.z - p.z) < 19.61 &&
      !obscured(p.x - CX, p.y + 1.56, p.z - CZ, s.x, s.height + 2.81, s.z)
    )
  }
  return {
    label,
    act,
    tick,
    configure,
    reset,
    framed,
    afterDark,
    arrange,
    subtitle: () => (duration > 0 ? text : caption),
    state: () => ({
      ...s,
      proof,
      proofAge,
      queued,
      film,
      record,
      closing,
      mode,
      released,
      receiver,
      outage,
      arrival,
    }),
  }
}
