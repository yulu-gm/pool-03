import * as T from 'three'
import type { createRenderer } from './render'
import type { afterHours } from './afterhours'
import type { Walker, Pose } from './simulation'
import { clamp, smooth } from './simulation'
import type { Effect } from './audio'
import { unit, dial, rack } from './deposition'
import { type Negative, end17, end07 } from './rewind'
import { around } from './blocking'
import { READER } from './archive'
import { COUNTER } from './annex'
import type { Plan } from './plan'
import { obscured } from './visibility'

export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6
type Destination = { name: string; stop: number; x: number; z: number; route: string }
export type Capture = { stamp: string; jpg: string }
export type CaseFile = {
  stage: Stage
  stills: (Capture | null)[]
  open: boolean
  power: boolean
  arrived: boolean
}
type State = CaseFile & { trail: Negative[]; version: number }
const store = 'pool03.nightshift.1'
const { abs, min, max, sin, cos, hypot } = Math
const ease = (u: number) => {
  const q = clamp(u, 0, 1)
  return q * q * (3 - 2 * q)
}
const digits = (v: number) => String(v).padStart(2, '0')
const code = (s: number) =>
  digits(Math.floor(s / 3600)) + ':' + digits(Math.floor(s / 60) % 60) + ':' + digits(Math.floor(s % 60))
const blank = (): State => ({
  version: 1,
  stage: 0,
  stills: [],
  trail: [],
  open: false,
  power: false,
  arrived: false,
})
export const evidenceLabels = [
  '交班存根',
  '锁上的钥匙',
  '磁带标签',
  '17 号带末帧',
  '前台值班簿',
  '对时照片',
  '机内残段',
]
export function destination(s: CaseFile): Destination | null {
  if (s.stage <= 1)
    return {
      name: '04 更衣室 · 17 号柜',
      stop: 3,
      x: rack[0],
      z: 13.26,
      route: '从 03 号池起点回头，穿过右侧拱门。穿过拱门就向左转，沿窄走廊找绿色铁柜。17 号在靠右第二格。',
    }
  if (s.stage === 2) {
    if (!s.open)
      return {
        name: 'B1 停车层 · 06 卷帘门',
        stop: 16,
        x: 47.16,
        z: -30.16,
        route:
          '面对铁柜往右，走到尽头前左转。回到 03 号池，从右手的拱门进入办公室。穿过黄墙长廊，到 B1 停车层北墙找 06 卷帘门。',
      }
    if (!s.power)
      return {
        name: '06 停电通道 · 电闸',
        stop: 16,
        x: 47.16,
        z: -33.38,
        route: '进卷帘门后直走。打开机灯，正前方的隔墙上有一只电闸。合闸后绕过隔墙，从中央的门进去。',
      }
    return {
      name: '06 录像资料室 · 旧电视',
      stop: 17,
      x: 47.08,
      z: -51.816,
      route:
        '面对电闸往左走，穿过隔墙尽头的门，右转回到走廊中段。沿两排书架之间的过道走到头，长桌上有台接着录像机的电视。',
    }
  }
  if (s.stage === 3)
    return {
      name: '05 旅馆大堂 · 前台',
      stop: 10,
      x: COUNTER[0],
      z: COUNTER[2],
      route:
        '回到停车层，从南墙靠西的 02 门穿过管道间，进 05 门右转。走到 188 中庭前左转进大堂。按响铜铃，等几秒再翻看值班簿。',
    }
  if (s.stage === 4 && !s.arrived)
    return {
      name: '05 旅馆大堂 · 电梯',
      stop: 10,
      x: 32.61,
      z: 35.32,
      route: '前台正对面就是电梯。呼叫，等门开，进轿厢再按一次按钮。出电梯走下台阶，回头看门顶的钟。',
    }
  if (s.stage === 4)
    return {
      name: '00 月池 · 电梯上方的钟',
      stop: 13,
      x: 32.53,
      z: -43.32,
      route:
        '沿中央扶手走到水里，回头对准电梯上方的圆钟。把表盘留在取景框中央一会儿，和那盘磁带的最后一帧对时。',
    }
  if (s.stage === 5)
    return {
      name: '00 月池 · 北岸的三脚架',
      stop: 13,
      x: unit[0],
      z: unit[2],
      route: '面对外海往右走，沿水下台阶上北岸。00 号牌靠海的一侧架着一台摄像机。靠近后，看它的侧屏。',
    }
  return null
}
export function nightShift(
  walker: Walker,
  estate: ReturnType<typeof afterHours>,
  engine: Awaited<ReturnType<typeof createRenderer>>,
  effect: Effect,
  scan: HTMLCanvasElement,
  plan: Plan,
  silenceDeck: () => void
) {
  let file = blank(),
    saved = true
  try {
    const data = JSON.parse(localStorage.getItem(store) || 'null')
    if (
      data &&
      data.version === 1 &&
      Number.isInteger(data.stage) &&
      data.stage >= 0 &&
      data.stage <= 6 &&
      Array.isArray(data.trail) &&
      Array.isArray(data.stills)
    ) {
      const trail = data.trail
        .filter((v: unknown) => Array.isArray(v) && v.length === 18 && v.every(Number.isFinite))
        .slice(-106)
      file = {
        ...blank(),
        stage: data.stage,
        trail,
        open: !!data.open,
        power: !!data.power,
        arrived: !!data.arrived,
        stills: data.stills
          .slice(0, 7)
          .map((f: Capture | null) =>
            typeof f?.jpg === 'string' &&
            f.jpg.startsWith('data:image/jpeg;base64,') &&
            /^\d\d:\d\d:\d\d$/.test(f.stamp)
              ? f
              : null
          ),
      }
      if (file.stage >= 2 && !trail.length && file.stage < 6) file.stage = 1
    }
  } catch {
    saved = false
  }
  const { objects, review } = engine
  const memoir = document.getElementById('memo')!,
    caption = document.getElementById('intro-clue')!
  let t = 0,
    duration = 0,
    rest = 0,
    hold = 0,
    prompt = -20,
    wait = 0,
    remembered = false
  let opened = file.stage >= 1 ? -10 : Infinity,
    removed = file.stage >= 2 ? -10 : Infinity
  let roll = -1,
    watch = -1,
    focus = 0,
    looking = false,
    lens: 'crt' | 'lcd' | null = null
  let still = -1,
    calibrated = -1,
    firstSee = 0,
    fired = 0
  let door = file.stage ? 1 : 0,
    lost = file.stage >= 2 ? 1 : 0
  let insert: 'locker' | 'book' | null = null,
    lean = 0,
    leaf = -12,
    cut = -1,
    peek = -10
  let afterView = '',
    unlatched = Infinity,
    drawn = Infinity
  let noticed = -1,
    answered = -1,
    latest = -20,
    met = false
  let inspectKey = false,
    keyFrame = false,
    keyClicks = 0
  const offset = file.stills.reduce(
    (s, f) => Math.max(s, f ? f.stamp.split(':').reduce((a, n) => 60 * a + Number(n), 0) : 0),
    0
  )
  const records: Negative[] = []
  const to = new T.Vector3()
  const speak = (line: string, seconds = 4.91) => {
    memoir.textContent = line
    prompt = t + seconds
    memoir.hidden = false
  }
  function title() {
    caption.textContent =
      file.stage === 0
        ? '陈师傅没来交班。钥匙上写着「更衣室 17」。'
        : file.stage === 6
          ? '7 月 18 日　交班记录已封存。'
          : '交班记录未完　·　' + destination(file)?.name
  }
  function persist() {
    try {
      localStorage.setItem(store, JSON.stringify(file))
      saved = true
    } catch {
      try {
        localStorage.setItem(store, JSON.stringify({ ...file, stills: [] }))
      } catch {}
      saved = false
    }
    title()
  }
  function next(stage: Stage, message: string, seconds = 4.93) {
    if (file.stage >= stage) return
    file.stage = stage
    still = stage
    if (looking || stage === 4) afterView = message
    else if (message) speak(message, seconds)
    title()
  }
  function take(n: number) {
    if (!scan.width || !scan.height) return
    const proof = document.createElement('canvas')
    proof.width = 448
    proof.height = 336
    const g = proof.getContext('2d')
    if (!g) return
    const k = Math.max(448 / scan.width, 336 / scan.height)
    const w = k * scan.width,
      h = k * scan.height
    g.drawImage(scan, (448 - w) / 2, (336 - h) / 2, w, h)
    const jpg = proof.toDataURL('image/jpeg', 0.816)
    if (jpg.startsWith('data:image/jpeg;')) file.stills[n] = { stamp: code(offset + duration), jpg }
  }
  function head(p: ReturnType<Walker['position']>, x: number, z: number, r: number, dot = 0.196) {
    const dx = x - p.x,
      dz = z - p.z,
      dist = hypot(dx, dz)
    return dist <= r && (-sin(p.yaw) * dx - cos(p.yaw) * dz > dist * dot || dist < 0.326)
  }
  // Only the full-height piers can interrupt this line to a high dial.
  // A submerged handrail must not shadow a clock above head height.
  const pillars = plan.walls.filter(
    ([a, b, c, d]) => a > 22.9 && b < 30.62 && c > -55.96 && d < -30.68 && b - a > 1 && d - c > 1
  )
  const clockInSight = (p: ReturnType<Walker['position']>) => {
    if (p.zone !== '00 号池' || p.x >= 30.732 || hypot(p.x - dial[0], p.z - dial[2]) > 10.9) return false
    return !obscured(pillars, p.x, p.z, dial[0], dial[2], 0.089)
  }
  function label() {
    const p = walker.position(),
      s = file.stage
    if (looking) return lens === 'crt' ? '离开电视' : '放下寻像器'
    if (t < wait || estate.inTransit() || insert === 'book') return ''
    if (s === 1 && insert === 'locker' && cut < 0 && lean > 0.987) return '取出 17 号带'
    if (s <= 1 && p.z > 12.99 && p.z < 15.51 && head(p, rack[0], rack[2], 2.225, 0.469)) {
      if (!s) return '拉开 17 号柜'
      if (door > 0.846 && !insert) return '查看柜内'
    }
    if (s === 2 && p.z > -51.84 && head(p, READER[0], READER[2] + 0.32, 2.33)) {
      return file.power ? '回放 17 号带' : '查看 06 号机电源'
    }
    if (
      s >= 3 &&
      file.power &&
      objects.reader.state().current === 7 &&
      p.z > -51.84 &&
      head(p, READER[0], READER[2] + 0.32, 2.33)
    )
      return '重播 17 号带'
    if (s === 3 && p.x > 23.71 && head(p, 23.531, 35.4, 2.411, -0.017) && met) return '翻看值班簿'
    if (s === 4 && clockInSight(p) && head(p, dial[0], dial[2], 10.9, 0.757)) return '对照录像里的钟'
    if (s >= 5 && head(p, unit[0] + 0.176, unit[2] + 0.197, 2.1, -0.017)) return '回放机内录像'
    return estate.nearby()
  }
  const detach = (immediate = false) => {
    if (lens === 'crt') {
      objects.reader.eject()
      roll = -1
    }
    if (lens === 'lcd' && file.stage === 5) objects.evidence.tally(true)
    if (looking) silenceDeck()
    document.body.classList.remove('reading')
    if (!immediate && afterView) {
      speak(afterView, 5.937)
      afterView = ''
    }
    if (immediate) {
      afterView = ''
      insert = null
      lean = 0
      cut = -1
      inspectKey = keyFrame = false
      keyClicks = 0
    }
    if (immediate) {
      lens = null
      focus = 0
    }
    looking = false
    wait = t + 0.346
  }
  function resume() {
    if (file.stage >= 1) opened = t - 3
    if (file.stage >= 2) removed = t - 3
    walker.locker(file.stage ? 1 : 0)
    objects.evidence.locker(file.stage ? 1 : 0, file.stage >= 2 ? 1 : 0)
    objects.evidence.tally(file.stage === 5)
    if (file.stage >= 2) estate.recover(file.open, file.power)
    title()
  }
  const start = (screen: 'crt' | 'lcd') => {
    document.body.classList.add('reading')
    lens = screen
    looking = true
    wait = t + 0.527
    firstSee = t
    fired = 0
    memoir.hidden = true
    prompt = t
    if (screen === 'crt') {
      roll = t
      objects.reader.insert(t)
      effect('load', READER[0], READER[2], 0.64, 0.972)
    } else {
      watch = t
      review.startLedger(watch, file.trail)
      objects.evidence.tally(false)
      const end = file.trail.at(-1)?.[0] ?? 0
      const onset = (i: number) => {
        if (file.trail[0]?.[i] > 0.71) return Infinity
        const v = file.trail.find((row) => row[i] > 0.021)
        return v ? end07 + v[0] - end : Infinity
      }
      unlatched = onset(16)
      drawn = onset(17)
      effect('switch', unit[0], unit[2], 0.26, 1.28)
      effect('rewind', unit[0], unit[2], 0.189, 1.52, 0.183, 1.12)
    }
  }
  function act() {
    const name = label()
    if (!name || t < wait) return
    const p = walker.position()
    switch (name) {
      case '放下寻像器':
      case '离开电视':
        detach()
        if (file.stage === 6 && prompt <= t) speak('交班单已附上最后一帧。', 3.8)
        return
      case '拉开 17 号柜':
        next(1, '')
        opened = t + 1.076
        peek = t
        wait = t + 2.231
        insert = 'locker'
        cut = -1
        inspectKey = keyFrame = true
        keyClicks = 7
        return
      case '查看柜内':
        inspectKey = false
        insert = 'locker'
        peek = t
        cut = -1
        wait = t + 0.934
        effect('creak', 0.41, 13.08, 0.119, 1.13, 0.11, 0.468)
        return
      case '取出 17 号带':
        add(p, true)
        removed = t
        wait = t + 0.814
        cut = t + 0.071
        file.trail = records.slice(-101)
        next(2, '标签上是今晚的日期。B1 停车层，06 资料室回放。')
        effect('load', 0.532, 13.09, 0.273, 1.347, 0.518, 0.821)
        return
      case '查看 06 号机电源':
        effect('switch', READER[0], READER[2], 0.336, 1.231)
        speak('没有电。卷帘门内侧的隔墙上有只电闸。')
        wait = t + 1.22
        return
      case '重播 17 号带':
      case '回放 17 号带':
        start('crt')
        return
      case '翻看值班簿':
        effect('pull', COUNTER[0], COUNTER[2], 0.224, 1.429, 0.391, 0.834)
        insert = 'book'
        leaf = t
        cut = t + 4.842
        memoir.hidden = true
        prompt = t
        next(4, '陈师傅的字。「00 层。站在水里，回头拍门上的钟。」')
        wait = t + 1.23
        return
      case '对照录像里的钟':
        hold = t + 2.637
        wait = t + 2.92
        return
      case '回放机内录像':
        start('lcd')
        return
    }
    estate.act()
    if (name === '按响前台铃' && file.stage === 3 && answered < 0) {
      answered = t
    }
  }
  function add(p: ReturnType<Walker['position']>, force = false) {
    if (!force && t - latest < 0.071) return
    latest = t
    // Record the physical stance before any lens moves for inspection.
    const r = walker.operator(),
      v = walker.pose(engine.camera.aspect)
    const data = [
      t,
      p.x,
      p.z,
      p.y,
      p.yaw,
      r.phase,
      r.stride,
      r.step,
      r.crouch,
      r.vx,
      r.vz,
      v.x,
      v.y,
      v.z,
      v.pitch,
      v.roll,
      door,
      lost,
    ]
    records.push(data.map((v) => Math.round(v * 10000) / 10000))
    while (records.length > 102 || (records.length > 1 && records[0][0] < t - 7.55)) records.shift()
  }
  function interrupt() {
    detach(true)
    wait = 0
    watch = -1
    hold = rest = 0
    records.length = 0
    memoir.hidden = true
    prompt = t
    review.stop()
    if (file.stage === 5) objects.evidence.tally(true)
  }
  function reset() {
    interrupt()
    file = blank()
    answered = noticed = calibrated = -1
    met = remembered = false
    opened = removed = Infinity
    door = lost = 0
    still = -1
    walker.locker(0)
    objects.evidence.locker(0, 0)
    objects.evidence.tally(false)
    persist()
  }
  function tick(now: number, dt: number, seconds: number, moving: boolean) {
    t = now
    duration = seconds
    if (t >= prompt) memoir.hidden = true
    if (insert) {
      const book = insert === 'book'
      const start = book ? leaf : peek
      if (moving && ((cut < 0 && t - peek > 0.51) || (book && t - leaf > 0.493 && t < cut))) cut = t
      const k = cut < 0 ? 1 : 1 - ease((t - cut) / 0.567)
      lean = k * ease((t - start) / (book ? 0.942 : inspectKey ? 0.766 : 0.883))
      if (cut >= 0 && t - cut > 0.571) {
        insert = null
        lean = 0
        inspectKey = false
        if (afterView) {
          speak(afterView, 5.7)
          afterView = ''
        }
      }
    }
    if (hold > t && moving) {
      hold = 0
      wait = 0
    }
    if (looking && moving && t - firstSee > 0.363) detach()
    if (looking && !lens) looking = false
    focus = smooth(focus, looking ? 1 : 0, looking ? 5.73 : 8.661, dt)
    if (!looking && focus < 0.00054) {
      focus = 0
      lens = null
    }
    const p = walker.position(),
      u = estate.report()
    if (u.raised > 0.998 !== file.open || u.on !== file.power) {
      file.open = u.raised > 0.998
      file.power = u.on
      if (file.stage >= 2) persist()
    }
    if (file.stage === 4 && !file.arrived && p.zone === '00 号池') {
      file.arrived = true
      persist()
      speak('走下台阶，回头看一眼电梯上方。', 4.149)
    }
    const doorAge = t - opened
    door = ease(doorAge / 0.848) + 0.019 * sin(min(0.32, max(0, doorAge - 0.848)) * 19.635)
    lost = ease((t - removed) / 0.433)
    walker.locker(door)
    objects.evidence.locker(door, lost, doorAge)
    if (keyClicks & 1 && doorAge >= 0) {
      keyClicks &= ~1
      effect('switch', 0.719, 13.03, 0.147, 1.125)
      effect('creak', 0.41, 13.08, 0.268, 0.91, 0.055, 1.281)
    }
    // Two small impacts against the handle after the hinge hits its stop.
    if (keyClicks & 2 && doorAge >= 0.839) {
      keyClicks &= ~2
      effect('bell', 0.37, 13.29, 0.087, 1.963, 0.022, 0.236)
    }
    if (keyClicks & 4 && doorAge >= 0.974) {
      keyClicks &= ~4
      effect('bell', 0.37, 13.29, 0.046, 1.771, 0.021, 0.193)
    }
    if (file.stage < 2 || t - removed < 0.669) {
      if (abs(p.x - 0.62) < 5.7 && p.z > 12.51 && p.z < 15.78) add(p)
      else if (file.stage < 2 && t - latest > 1.003) records.length = 0
      if (file.stage === 2 && t - removed > 0.517 && !remembered) {
        file.trail = records.slice(-101)
        remembered = true
        persist()
      }
    }
    if (roll >= 0 && looking) {
      const elapsed = t - roll
      if (elapsed >= 2.284 && !(fired & 16)) {
        fired |= 16
        effect('step', 47.075, -51.8, 0.257, 0.912, 0.015, 0.53, 'tv')
      }
      if (elapsed >= 2.829 && !(fired & 32)) {
        fired |= 32
        effect('step', 47.075, -51.8, 0.226, 0.988, 0.023, 0.48, 'tv')
      }
      if (elapsed >= 3.31 && !(fired & 1)) {
        fired |= 1
        effect('bell', 47.04, -51.87, 0.37, 0.977, 0, 2.261, 'tv')
      }
      if (elapsed >= 5.683 && !(fired & 2)) {
        fired |= 2
        effect('switch', 47.1, -51.632, 0.207, 1.18, 0.09, 0.277, 'tv')
      }
      if (elapsed >= 6.153 && !(fired & 64)) {
        fired |= 64
        effect('splash', 47.075, -51.796, 0.255, 0.846, 0.018, 0.61, 'tv')
      }
      if (elapsed >= end17 && !(fired & 4)) {
        fired |= 4
        effect('knock', 47.11, -51.893, 0.23, 1.161)
      }
    }
    if (file.stage === 3 && answered >= 0 && t - answered > 5.483 && !met) {
      met = true
      if (hypot(p.x - 23.41, p.z - 35.314) < 5.13) speak('铜铃旁边的簿子翻开着。', 3.371)
    }
    if (file.stage === 5 && calibrated >= 0 && t - calibrated > 2.743 && noticed < 0) {
      noticed = t
      effect('rewind', unit[0], unit[2], 0.47, 1.013, 0.426, 1.2)
    }
    if (looking && watch >= 0 && lens === 'lcd') {
      if (t - watch >= unlatched && !(fired & 1)) {
        fired |= 1
        effect('creak', unit[0], unit[2], 0.312, 0.998, 0.067, 1.181, 'lcd')
      }
      if (t - watch >= unlatched + 0.753 && !(fired & 512)) {
        fired |= 512
        effect('bell', unit[0], unit[2], 0.122, 1.895, 0.022, 0.236, 'lcd')
      }
      if (t - watch >= drawn && !(fired & 2)) {
        fired |= 2
        effect('load', unit[0], unit[2], 0.29, 1.38, 0.518, 0.821, 'lcd')
      }
    }
    if (looking && watch >= 0 && lens === 'lcd' && t - watch >= end07 && !(fired & 8)) {
      fired |= 8
      effect('knock', unit[0], unit[2], 0.216, 1.082)
    }
  }
  function view(v: Pose, aspect: number) {
    if (hold > t && !looking && clockInSight(walker.position())) {
      const p = walker.position()
      const x = dial[0] - v.x,
        z = dial[2] - v.z
      const aim = Math.atan2(-x, -z),
        pitch = Math.atan2(dial[1] - v.y, hypot(x, z))
      const u = ease((2.637 - hold + t) / 0.621) * ease((hold - t) / 0.614)
      return {
        ...v,
        yaw: v.yaw + u * around(aim - p.yaw),
        pitch: v.pitch + u * (pitch - v.pitch),
        fov: v.fov + u * (min(26, v.fov) - v.fov),
      }
    }
    if (insert && lean > 0.0001) {
      // Lean over the desk or look into the steel locker. Keep the paper,
      // its lighting and shadows in the same scene as the player's lens.
      const book = insert === 'book'
      const q = book ? [23.711, 1.673, 36.33, 1.66, -1.23, 37.2] : [0.688, 1.236, 13.376, 0.178, -0.177, 27.7]
      if (!book && inspectKey) {
        // One beat on the duplicate key, then follow the door past the lock.
        const leave = ease((t - opened - 0.112) / 0.937)
        const insertPose = [0.958, 1.143, 13.539, 0.515, -0.42, 21.61]
        for (let i = 0; i < 6; i++) q[i] = insertPose[i] + leave * (q[i] - insertPose[i])
        q[1] += 0.043 * sin(leave * Math.PI)
        q[4] += 0.046 * sin(leave * Math.PI)
      }
      const fov = (2 * Math.atan(Math.tan((q[5] * Math.PI) / 360) * max(1, 4 / 3 / aspect)) * 180) / Math.PI
      const u = lean
      // Round the outer tip of the open steel door on a left-side approach.
      const detour = book ? 0 : ease((0.714 - v.x) / 0.355) * max(0.349, 13.973 - v.z) * sin(Math.PI * u)
      return {
        ...v,
        x: v.x + u * (q[0] - v.x),
        y: v.y + u * (q[1] - v.y),
        z: v.z + u * (q[2] - v.z) + detour,
        yaw: v.yaw + u * (around(q[3] - v.yaw) + 0.0042 * sin(t * 2.416)),
        pitch: v.pitch + u * (q[4] - v.pitch + 0.003 * cos(3.14 * t)),
        roll: v.roll + u * (-0.013 - v.roll),
        fov: v.fov + u * (fov - v.fov),
      }
    }
    if (!lens || focus <= 0) return v
    const tv = lens === 'crt'
    const q = tv ? [47.069, 1.574, -50.763, 0.0, 0.016, 35] : [24.487, 1.389, -54.604, 0.232, -0.111, 18.6]
    const fov =
      (2 * Math.atan(Math.tan((q[5] * Math.PI) / 360) * Math.max(1, 4 / 3 / aspect)) * 180) / Math.PI
    const u = ease(focus)
    return {
      x: v.x + u * (q[0] - v.x),
      y: v.y + u * (q[1] - v.y) + u * 0.0017 * sin(2 * t),
      z: v.z + u * (q[2] - v.z),
      yaw: v.yaw + u * (around(q[3] - v.yaw) + 0.0017 * sin(t * 1.587)),
      pitch: v.pitch + u * (q[4] - v.pitch + 0.0018 * cos(t * 1.986)),
      fov: v.fov + u * (fov - v.fov),
      roll: v.roll + u * (0.005 * sin(t * 1.776) - 0.006 - v.roll),
    }
  }
  function expose(dt: number) {
    const p = walker.position(),
      mon = review.state()
    if (keyFrame && t >= opened - 0.181) {
      keyFrame = false
      if (insert === 'locker' && lean > 0.955 && inspectKey && file.stage === 1) {
        take(1)
        persist()
      }
    }
    if (
      file.stage === 2 &&
      roll >= 0 &&
      mon.receipt === roll &&
      mon.age >= end17 - 0.1 &&
      t - roll > end17 + 0.275
    ) {
      next(3, '7 月 17 日，23:10:32。带子开头那声铃，是 05 层前台。')
    }
    if (file.stage === 4 && clockInSight(p)) {
      to.set(...dial).project(engine.camera)
      const fit =
        to.z > 0 &&
        to.z < 1 &&
        abs(to.x) < 0.249 &&
        abs(to.y) < 0.272 &&
        !obscured(pillars, engine.camera.position.x, engine.camera.position.z, dial[0], dial[2], 0.065)
      rest = clamp(rest + (fit ? dt : -dt * 2), 0, 4)
      if (rest > 1.143) {
        next(5, '秒针停在 32 秒。北岸那台摄像机的红灯亮了。', 5.931)
        calibrated = t
        objects.evidence.tally(true)
        effect('switch', 32.5, -43.32, 0.413, 0.867)
      }
    } else rest = 0
    if (
      file.stage === 5 &&
      watch >= 0 &&
      looking &&
      lens === 'lcd' &&
      mon.paused >= end07 - 0.12 &&
      t - watch > end07 + 0.267
    ) {
      next(6, '7 月 17 日。我是今天才拿到那把钥匙的。')
    }
    if (still >= 0) {
      if (still === 4 && insert && lean < 0.994 && t - leaf < 1.13) return
      take(still)
      still = -1
      persist()
    }
  }
  function approach() {
    const s = file.stage
    if (s <= 1) return [0.91, 15.301, 0.136, -0.279]
    if (s === 2)
      return !file.open
        ? [47.154, -27.919, 0, -0.061]
        : !file.power
          ? [47.16, -31.365, 0, -0.144]
          : [47.29, -48.721, 0.061, -0.068]
    if (s === 3) return [26.33, 35.362, 1.59, -0.126]
    if (s === 4)
      return file.arrived ? [29.18, -43.32, -Math.PI * 0.5, 0.331] : [29.69, 35.31, -Math.PI * 0.5, -0.067]
    if (s === 5) return [24.896, -53.54, 0.421, -0.051]
  }
  resume()
  return {
    approach,
    tick,
    expose,
    label,
    act,
    view,
    interrupt,
    reset,
    report: () => ({
      stage: file.stage,
      saved,
      door,
      lost,
      looking,
      lens,
      track: file.trail.length,
      rest,
      matched: file.stage >= 5,
      evidence: file.stills.filter(Boolean).length,
      following: destination(file)?.name || '',
      prompt: label(),
    }),
    current: () => file as CaseFile,
  }
}
export type NightShift = ReturnType<typeof nightShift>
