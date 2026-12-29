import { readMeters, type Meters } from './returnRoute'
import { retrace } from './retrace'
import { originalPlant, restorePlant, type Plant } from './officeState'
import * as T from 'three'
import type { createRenderer } from './render'
import type { afterHours } from './afterhours'
import type { Walker, Pose } from './simulation'
import { clamp, smooth } from './simulation'
import type { Effect, soundStage } from './audio'
import { recorder, stripCenter, feedAngle, stripWidth, stripHeight } from './exchange'
import { unit, dial, rack } from './deposition'
import { type Negative, end17, end07 } from './rewind'
import { around } from './blocking'
import { READER } from './archive'
import { COUNTER } from './annex'
import type { Plan } from './plan'
import { obscured } from './visibility'
import { subtitle, takenFromLocker } from './subtitles'

import {
  deskPhone,
  book,
  rail,
  note,
  layDown,
  sense,
  cutToB1,
  cutToDesk,
  cutToPool,
  ringAt,
  lockerRun,
  rollOver,
  catchAt,
  tapes,
  fallDelay,
  pulse,
  type CaseFile,
  type Capture,
  type Stage,
} from './incident'
export { evidenceLabels, type CaseFile, type Capture, type Stage } from './incident'
type Destination = { name: string; stop: number; x: number; z: number; route: string }
type State = CaseFile & { trail: Negative[]; version: number; plant: Plant; meters: Meters; checkIn: string }
const store = 'pool03.nightshift.2',
  previousStore = 'pool03.nightshift.1'
const { abs, min, max, sin, cos, hypot } = Math
const ease = (u: number) => {
  const q = clamp(u, 0, 1)
  return q * q * (3 - 2 * q)
}
const digits = (v: number) => String(v).padStart(2, '0')
const code = (s: number) =>
  digits(Math.floor(s / 3600)) + ':' + digits(Math.floor(s / 60) % 60) + ':' + digits(Math.floor(s % 60))
const blank = (): State => ({
  version: 2,
  plant: originalPlant(),
  meters: readMeters(),
  checkIn: '',
  line: 0,
  returned: false,
  masterTaken: false,
  steam: false,
  seen: 0,
  stage: 0,
  stills: [],
  trail: [],
  open: false,
  power: false,
  arrived: false,
})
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
        name: 'B1 停电通道 · 电闸',
        stop: 16,
        x: 47.16,
        z: -33.38,
        route: '进卷帘门后直走。打开机灯，正前方的隔墙上有一只电闸。合闸后绕过隔墙，从中央的门进去。',
      }
    return {
      name: 'B1 录像资料室 · 旧电视',
      stop: 17,
      x: 47.08,
      z: -51.816,
      route:
        '面对电闸往左走，穿过隔墙尽头的门，右转回到走廊中段。沿两排书架之间的过道走到头，长桌上有台接着录像机的电视。',
    }
  }
  if (s.stage === 3 && s.line === 1)
    return {
      name: '05 旅馆大堂 · 总机电话',
      stop: 10,
      x: deskPhone[0],
      z: deskPhone[2],
      route: '面向前台，电话在右手边的木隔板前。拿起听筒，等对面先挂断。',
    }
  if (s.stage === 3 && s.line === 2)
    return {
      name: '05 旅馆大堂 · 第 142 页',
      stop: 10,
      x: book[0],
      z: book[2],
      route: '从黑电话沿柜台往左。前台铃的另一边摊着一本值班簿。',
    }
  if (s.stage === 3)
    return {
      name: '05 旅馆大堂 · 前台',
      stop: 10,
      x: COUNTER[0],
      z: COUNTER[2],
      route:
        '回到停车层，从南墙靠西的 02 门穿过管道间，进 05 门右转。走到 188 中庭前左转进大堂。按一下录像里那只铜铃。铃声停了，留意隔板后面的动静。',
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
  if (s.stage === 5 || (s.stage === 6 && !s.masterTaken))
    return {
      name: '00 月池 · 北岸的三脚架',
      stop: 13,
      x: unit[0],
      z: unit[2],
      route:
        s.stage === 6
          ? '原带还在三脚架那台 04 机里。取带时要扶住机身。'
          : '面对外海往右走，沿水下台阶上北岸。00 号牌靠海的一侧架着一台摄像机。靠近后，看它的侧屏。',
    }
  if (s.stage === 6)
    return {
      name: '00 月池 · 北岸扶手',
      stop: 13,
      x: rail[0],
      z: rail[2],
      route: '背对北岸的三脚架，沿台阶下两步。望向靠海的一根扶手，红绳就在扶手弯下去的地方。',
    }
  if (s.stage === 7 && !s.returned)
    return {
      name: '00 月池 · 回程电梯',
      stop: 13,
      x: 32.61,
      z: -43.32,
      route: '沿扶手下水，回到池子中央。从挂钟下的台阶上岸。呼叫电梯，进轿厢返回 05 层。',
    }
  if (s.stage === 7)
    return {
      name: '05 总台 · 签收',
      stop: 10,
      x: book[0],
      z: book[2],
      route: '出电梯，走到前台左手的值班簿旁，把 04 原带、17 转存带和铜牌一起交回。',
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
  audio: ReturnType<typeof soundStage>,
  returnToStart: () => void
) {
  const { silenceDeck } = audio
  let file = blank(),
    saved = true
  try {
    const data = JSON.parse(localStorage.getItem(store) || localStorage.getItem(previousStore) || 'null')
    if (
      data &&
      (data.version === 1 || data.version === 2) &&
      Number.isInteger(data.stage) &&
      data.stage >= 0 &&
      data.stage <= (data.version === 1 ? 6 : 8) &&
      Array.isArray(data.trail) &&
      Array.isArray(data.stills)
    ) {
      const trail = data.trail
        .filter((v: unknown) => Array.isArray(v) && v.length === 18 && v.every(Number.isFinite))
        .slice(-106)
      file = {
        ...blank(),
        stage: data.version === 1 && data.stage === 6 ? 5 : data.stage,
        line: data.stage >= 4 || data.line === 2 ? 2 : data.line === 1 ? 1 : 0,
        returned: !!data.returned,
        masterTaken:
          data.version === 2 &&
          (data.stage >= 7 || (data.stage === 6 && (data.masterTaken === true || !!data.stills[16]?.jpg))),
        steam: !!data.steam,
        seen: Number(data.seen) | 0,
        trail,
        open: !!data.open,
        power: !!data.power,
        plant: restorePlant(data.plant),
        meters: readMeters(data.meters),
        checkIn:
          typeof data.checkIn === 'string' && /^[0-9a-z]{6,28}$/.test(data.checkIn) ? data.checkIn : '',
        arrived: !!data.arrived,
        stills: data.stills
          .slice(0, 18)
          .map((f: Capture | null) =>
            typeof f?.jpg === 'string' &&
            f.jpg.startsWith('data:image/jpeg;base64,') &&
            /^\d\d:\d\d:\d\d$/.test(f.stamp)
              ? f
              : null
          ),
      }
      if (data.version === 1 && data.stage === 6) {
        file.stills[11] = file.stills[6]
        file.stills[6] = null
      }
      if (file.stage >= 2 && !trail.length && file.stage < 6) file.stage = 1
    }
  } catch {
    saved = false
  }
  const { objects, review } = engine
  const secondLook = retrace(
    engine,
    estate,
    audio,
    scan,
    { key: file.checkIn, moved: file.plant.moved },
    (id) => {
      file.checkIn = id
      persist()
    }
  )
  const memoir = document.getElementById('memo')!,
    caption = document.getElementById('intro-clue')!
  let t = 0,
    duration = 0,
    rest = 0,
    hold = 0,
    holdStart = 0,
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
    latest = -20
  let inspectKey = false,
    keyFrame = false,
    keyClicks = 0
  let offset = file.stills.reduce(
    (s, f) => Math.max(s, f ? f.stamp.split(':').reduce((a, n) => 60 * a + Number(n), 0) : 0),
    0
  )
  const records: Negative[] = []
  const to = new T.Vector3()
  type Detail = 'phone' | 'tag' | 'receipt' | 'cassette' | 'service' | 'strip'
  let detail: Detail | null = null,
    detailStart = -30,
    handling = 0,
    releasing = -1,
    details = 0
  let ringing = -45,
    cueAt = -100,
    keyed = -1,
    loopStart = -100,
    redo = false
  let dispatched = file.stage !== 0,
    lifting = 0,
    lowered = -1,
    pickup = -1,
    firstNoise = 0
  let relayAt = -100,
    relayRest = 0,
    relayHeard = false
  let cutaway = -1,
    stopSignal = 0,
    stepAt = -1,
    closeSignal = -100
  const detailAge = () => t - detailStart
  const speak = (line: string, seconds = 4.91) => {
    if (document.body.dataset.hints !== 'full') return
    memoir.textContent = line
    prompt = t + seconds
    memoir.hidden = false
  }
  function title() {
    caption.textContent =
      file.stage === 0
        ? '前晚，封了四年的 00 号池呼救线响了。\n调查员默瑟至今未归。门卫给的备用钥匙上写着「04 更衣室　17」。'
        : file.stage === 8
          ? '7 月 18 日　夜班交接单第二联，值班室留存。'
          : note(file)
  }
  function persist() {
    file.meters = estate.meters()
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
  function take(n: number, crop?: { u: number; v: number; scale: number; clarity: number }) {
    if (!scan.width || !scan.height) return
    const proof = document.createElement('canvas')
    proof.width = 448
    proof.height = 336
    const g = proof.getContext('2d')
    if (!g) return
    const k = Math.max(448 / scan.width, 336 / scan.height) * (crop?.scale || 1)
    const w = k * scan.width,
      h = k * scan.height
    const x = clamp(224 - w * (crop?.u ?? 0.5), 448 - w, 0)
    const y = clamp(168 - h * (crop?.v ?? 0.5), 336 - h, 0)
    g.drawImage(scan, x, y, w, h)
    const jpg = proof.toDataURL('image/jpeg', 0.816)
    if (jpg.startsWith('data:image/jpeg;'))
      file.stills[n] = { stamp: code(offset + duration), jpg, site: 'PA', clarity: crop?.clarity }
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
    if (detail || lifting > 0) return ''
    if (p.deck)
      return p.deck === 1 &&
        p.z >= 19.082 &&
        p.z < 21.071 &&
        abs(p.x - stripCenter[0]) < 0.913 &&
        head(p, stripCenter[0], stripCenter[2], 2.644, 0.684)
        ? '查看总机纸带'
        : ''
    if (looking) return lens === 'crt' ? '离开电视' : '放下寻像器'
    if (t < wait || estate.inTransit() || insert === 'book') return ''
    if (s >= 2 && insert === 'locker') return ''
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
      s < 8 &&
      file.power &&
      objects.reader.state().current === 7 &&
      p.z > -51.84 &&
      head(p, READER[0], READER[2] + 0.32, 2.33)
    )
      return '重播 17 号带'

    const atCounter = p.x > 23.72 && p.x < 26.5 && p.z > 32.36 && p.z < 38.22
    if (s === 3 && atCounter) {
      if (file.line === 1 && head(p, deskPhone[0], deskPhone[2], 3.07, -0.1)) return '接听总机电话'
      if (file.line === 2 && head(p, 23.531, 35.4, 2.928, -0.31)) return '翻看值班簿'
      if (file.line || answered >= 0) return ''
    }
    if (s >= 7 && atCounter && head(p, book[0], book[2], 2.86, -0.067))
      return s === 7 ? '交还原带和铜牌' : '复看签收回执'
    if (s >= 4 && s < 7 && atCounter && p.z < 34.48 && head(p, deskPhone[0], deskPhone[2], 1.87, 0.36))
      return '重听电话录音'
    if (s >= 4 && s < 7 && atCounter && p.z > 36.04 && head(p, book[0], book[2], 1.811, 0.33))
      return '重读值班簿'
    if (s >= 3 && s < 8 && p.x > 39.79 && p.z > 18.024 && p.z < 19.54 && head(p, 39.782, 18.504, 2.376, 0.53))
      return '查看检修牌'
    if (s === 6 && file.masterTaken && p.zone === '00 号池' && head(p, rail[0], rail[2], 2.16, 0.22))
      return '取下红绳铜牌'
    if (s === 4 && clockInSight(p) && head(p, dial[0], dial[2], 10.9, 0.757)) return '对照录像里的钟'
    if ((s === 5 || (s === 6 && !file.masterTaken)) && head(p, unit[0] + 0.176, unit[2] + 0.197, 2.1, -0.017))
      return s === 5 ? '回放机内录像' : '取出 04 机原带'
    return estate.nearby()
  }
  const detach = (immediate = false) => {
    const removeTape = !immediate && looking && lens === 'lcd' && file.stage === 6 && !file.masterTaken
    if (lens === 'crt') {
      objects.reader.eject()
      roll = -1
    }
    if (lens === 'lcd') {
      review.stop()
      if (file.stage === 5 || (file.stage === 6 && !file.masterTaken)) objects.evidence.tally(true)
    }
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
    if (removeTape) begin('cassette')
  }
  function exhibit() {
    const age = detailAge()
    const call = detail === 'phone',
      tag = detail === 'tag',
      give = detail === 'receipt'
    const heard = call && age > 1.77 && releasing < 0
    const lift = call ? ease((handling - 0.539) / 0.461) * ease((age - 1.203) / 0.69) : 0
    const sheetAge = age - layDown
    const tremor =
      give && !redo && age > 1.121 && age < 2.49
        ? 1
        : !call && file.stage === 3 && file.line === 1 && t - ringing < 1.69
          ? 1
          : 0
    const reel = file.stage === 8 && (!give || redo) ? 19 : give ? Math.max(0.0, sheetAge - 0.25) : 0
    const sealed = (file.stage === 8 && !give) || redo ? 12 : give ? sheetAge - 5.03 : -1
    const caught = tag ? (file.stage >= 7 ? 1 : handling) * ease((age - 0.61) / 0.834) : 0
    stopSignal = give && !redo ? ease((sheetAge - 11.78) / 0.284) * (1 - ease((sheetAge - 14.37) / 0.847)) : 0
    objects.relay.seal(file.stage === 8 || (give && age >= 2.498))
    engine.endOfTape(stopSignal)
    document.body.classList.toggle('tail-out', stopSignal > 0.62)
    audio.monitor(heard, stopSignal > 0.34, !!detail || looking || file.stage === 3)
    objects.casework.update(
      lift,
      tremor,
      file.stage === 8 ? 0 : Math.max(0.193, pulse(t - cueAt)),
      caught,
      age,
      file.stage < 7 || (tag && handling > 0.628),
      reel,
      sealed,
      redo ? '' : (detail ?? ''),
      handling
    )
  }
  function resume() {
    if (file.stage >= 1) opened = t - 3
    if (file.stage >= 2) removed = t - 3
    walker.locker(file.stage ? 1 : 0)
    objects.evidence.locker(file.stage ? 1 : 0, file.stage >= 2 ? 1 : 0)
    objects.evidence.tally(file.stage === 5 || (file.stage === 6 && !file.masterTaken))
    estate.recover(file.open, file.power, file.plant, file.meters)
    exhibit()
    title()
  }
  const start = (screen: 'crt' | 'lcd') => {
    document.body.classList.add('reading')
    lens = screen
    looking = true
    wait = t + 0.527
    firstSee = t
    fired = 0
    cutaway = -1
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
        return v ? lockerRun + v[0] - end : Infinity
      }
      unlatched = onset(16)
      drawn = onset(17)
      effect('switch', unit[0], unit[2], 0.26, 1.28)
      effect('rewind', unit[0], unit[2], 0.189, 1.52, 0.183, 1.12)
    }
  }
  function begin(d: Detail) {
    silenceDeck()
    detail = d
    if (d === 'cassette') objects.evidence.tally(false)
    details = 0
    detailStart = t
    handling = 0
    releasing = -1
    redo = d === 'receipt' && file.stage === 8
    document.body.classList.add('reading')
    memoir.hidden = true
    prompt = t
    wait = t + 0.84
  }
  function release() {
    if (!detail || releasing >= 0) return
    releasing = t
    if (detail === 'phone') {
      silenceDeck('ear')
      if (detailAge() > 0.867) effect('cradle', deskPhone[0], deskPhone[2], 0.389)
      ringing = t - 3.52
    }
  }
  function act() {
    if (lifting > 0 && lowered < 0) {
      lowered = t
      return
    }
    if (detail) {
      if (
        t >= wait &&
        (detail !== 'receipt' || file.stage === 8) &&
        (detail !== 'cassette' || file.masterTaken)
      )
        release()
      return
    }
    const name = label()
    if (!name || t < wait) return
    const p = walker.position()
    switch (name) {
      case '放下寻像器':
      case '离开电视':
        detach()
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
        cut = t + 6.914
        file.trail = records.slice(-101)
        next(2, '')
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
      case '接听总机电话':
      case '重听电话录音':
        begin('phone')
        return
      case '查看检修牌':
        begin('service')
        return
      case '取下红绳铜牌':
        begin('tag')
        return
      case '交还原带和铜牌':
      case '复看签收回执':
        begin('receipt')
        return
      case '重读值班簿':
      case '翻看值班簿':
        effect('pull', COUNTER[0], COUNTER[2], 0.224, 1.429, 0.391, 0.834)
        insert = 'book'
        leaf = t
        cut = t + 7.55
        memoir.hidden = true
        prompt = t
        wait = t + 1.23
        return
      case '对照录像里的钟':
        holdStart = t
        hold = t + 2.637
        wait = t + 2.92
        return
      case '查看总机纸带':
        begin('strip')
        return
      case '取出 04 机原带':
        begin('cassette')
        return
      case '回放机内录像':
        start('lcd')
        return
    }
    estate.act()
    if (name === '关闭蒸汽阀' && file.stage >= 3 && file.stage < 8) keyed = t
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
    secondLook.interrupt()
    detach(true)
    dispatched = true
    lifting = 0
    objects.casework.dispatch(0, 0)
    silenceDeck()
    detail = null
    ringing = -45
    keyed = -1
    relayRest = 0
    relayHeard = false
    relayAt = -100
    loopStart = cueAt = closeSignal = -100
    stepAt = -1
    estate.events.reprise = -100
    handling = 0
    releasing = -1
    redo = false
    exhibit()
    wait = 0
    watch = -1
    hold = rest = 0
    records.length = 0
    memoir.hidden = true
    prompt = t
    review.stop()
    if (file.stage === 5 || (file.stage === 6 && !file.masterTaken)) objects.evidence.tally(true)
  }
  function reset() {
    // Relocate before restoring the door and every other physical prop.
    secondLook.reset()
    returnToStart()
    estate.newShift()
    file = blank()
    dispatched = false
    pickup = lowered = -1
    firstNoise = 0
    relayAt = -100
    relayRest = 0
    relayHeard = false
    offset = -duration
    latest = -20
    answered = noticed = calibrated = -1
    remembered = false
    opened = removed = Infinity
    door = lost = 0
    exhibit()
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
      if (
        moving &&
        ((cut < 0 && t - peek > 0.51) ||
          (book && t - leaf > 0.493 && t < cut) ||
          (!book && cut >= 0 && t - removed > 0.425 && t < cut))
      )
        cut = t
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
      hold = Math.min(hold, t + 0.614)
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
    if (
      u.raised > 0.998 !== file.open ||
      u.on !== file.power ||
      u.hot !== file.plant.steam ||
      u.fire !== file.plant.flame ||
      u.running !== file.plant.pump ||
      u.moved !== file.plant.moved
    ) {
      file.plant = { steam: u.hot, flame: u.fire, pump: u.running, moved: u.moved }
      file.open = u.raised > 0.998
      file.power = u.on
      persist()
    }
    if (file.stage === 7 && !file.returned && !p.deck && p.z > 26.16 && p.x < 36.42) {
      file.returned = true
      persist()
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

    sequences(p, moving)
    exhibit()
    dispatch(p, moving)
  }
  function dispatch(p: ReturnType<Walker['position']>, moving: boolean) {
    if (dispatched) return
    if (pickup < 0) pickup = t
    const a = t - pickup
    // A tap can be the key that starts the player. Give it time to be
    // released before treating it as a request to put the form away.
    const canceled =
      (moving && a > 0.238) ||
      walker.zoomLevel() > 1.061 ||
      Math.abs(around(p.yaw + 0.192)) > 0.589 ||
      Math.abs(p.pitch + 0.129) > 0.403 ||
      p.zone !== '03 号池' ||
      file.stage !== 0
    if (lowered < 0 && (canceled || a > 7.391)) lowered = t
    const down = lowered < 0 ? 0 : ease((t - lowered) / 0.473)
    lifting = ease((Math.min(a, lowered < 0 ? a : lowered - pickup) - 0.394) / 0.959) * (1 - down)
    if (lifting > 0.097 && !firstNoise) {
      effect('rustle', p.x - 0.27, p.z - 0.311, 0.179)
      firstNoise = 1
    }
    if (lifting > 0.794 && firstNoise === 1) {
      effect('ringlet', p.x + 0.221, p.z - 0.341, 0.146, 1.146)
      firstNoise = 2
    }
    if (lowered >= 0 && (lifting === 0 || down === 1)) dispatched = true
    objects.casework.dispatch(lifting, a)
  }
  // One event per crossing, even when several frames arrive in one tick.
  // The clinks are the same unpitched source in all three recordings.
  function soundtrack() {
    const tv = lens === 'crt',
      age = t - (tv ? roll : watch)
    const [x, , z] = tv ? READER : unit
    const cue = (
      id: number,
      at: number,
      clip: Parameters<Effect>[0],
      gain: number,
      rate = 1,
      offset = 0,
      span = 0
    ) => {
      if (age < at || fired & (1 << id)) return
      fired |= 1 << id
      effect(clip, x, z, gain, rate, offset, span, tv ? 'tv' : 'lcd')
    }
    if (tv) {
      cue(0, 0.08, 'phone', 0.231, 1, 0.08, 0.681)
      cue(1, 0.662, 'liftPhone', 0.263)
      cue(2, 1.04, 'brass', 0.739)
      cue(3, 1.04 + fallDelay, 'sink', 0.493)
      cue(4, 4.31, 'cradle', 0.327, 1.216, 0, 0.294)
      cue(5, cutToDesk + 1.187, 'step', 0.361, 0.912, 0.015, 0.53)
      cue(6, cutToDesk + 1.686, 'step', 0.316, 0.988, 0.023, 0.48)
      cue(7, ringAt, 'bell', 0.468, 0.977, 0, 2.261)
      cue(8, ringAt + 1.04, 'knock', 0.257, 0.864)
      cue(9, ringAt + 5.142, 'phone', 0.427, 1, 0, 0.689)
      cue(10, cutToPool - 0.086, 'switch', 0.299, 1.18, 0.09, 0.277)
      cue(11, cutToPool + 0.558, 'splash', 0.298, 0.754, 0.016, 0.71)
      cue(12, end17, 'knock', 0.23, 1.161)
      for (let j = 0; j < 9; j++)
        cue(13 + j, cutToB1 + 0.176 + j * 0.548, 'step', 0.429 - 0.025 * j, j % 2 ? 0.915 : 0.846, 0, 0.451)
      cue(22, cutToB1 + 3.27, 'ringlet', 0.382)
      cue(24, tapes.hail.at, 'hail', 0.617)
      cue(25, tapes.request.at, 'request', 0.706)
      cue(23, cutToDesk - 0.111, 'switch', 0.158, 1.172, 0.182, 0.212)
    } else {
      cue(0, unlatched, 'creak', 0.312, 0.998, 0.067, 1.181)
      cue(1, unlatched + 0.753, 'bell', 0.122, 1.895, 0.022, 0.236)
      cue(2, drawn, 'load', 0.29, 1.38, 0.518, 0.821)
      cue(3, lockerRun, 'switch', 0.184, 1.242, 0.096, 0.227)
      cue(4, lockerRun + 0.158, 'rewind', 0.134, 1.566, 0.51, 0.528)
      cue(5, rollOver + 0.721, 'step', 0.345, 0.864, 0.028, 0.58)
      cue(6, rollOver + 1.207, 'step', 0.25, 0.912, 0.022, 0.55)
      cue(7, rollOver + 1.793, 'splash', 0.341, 0.802, 0.18, 0.86)
      cue(8, rollOver + 3.728, 'step', 0.319, 0.897, 0.034, 0.541)
      cue(9, rollOver + 4.571, 'sink', 0.328, 0.849)
      cue(10, rollOver + catchAt, 'brass', 0.764)
      cue(11, rollOver + 6.823, 'splash', 0.531, 0.839, 0.021, 1.368)
      cue(12, rollOver + catchAt + fallDelay, 'sink', 0.356)
      cue(13, end07, 'knock', 0.216, 1.082)
      cue(14, tapes.reach.at, 'reach', 0.822)
      cue(15, tapes.rescue.at, 'rescue', 0.945)
    }
    if (age > (tv ? end17 : end07) + 0.35 && cutaway < 0) cutaway = t
    const length = tv ? secondLook.length() : 0
    if (length && age > end17 + 0.61) {
      const a = age - end17 - 0.61
      objects.reader.checkFrame(secondLook.screen, a)
      cue(26, end17 + 0.52, 'switch', 0.17, 1.286)
      cue(27, end17 + 0.963, 'legs', 0.135, 0.754, 0, 0.513)
    }
    if (cutaway >= 0 && t - cutaway > (tv ? (length ? length + 1.036 : 3.138) : 3.652)) detach()
  }
  function witness(i: number) {
    if (i < 0 || file.seen & (1 << i) || looking || detail) return
    if (
      (i <= 1 && file.stage === 2) ||
      (i === 2 && file.steam && file.stage === 3) ||
      (i === 3 && file.stage === 3 && answered >= 0 && t - answered > 2.64) ||
      (i === 5 && file.stage === 6 && t - loopStart < 5)
    ) {
      file.seen |= 1 << i
      persist()
    }
  }
  function sequences(p: ReturnType<Walker['position']>, moving: boolean) {
    estate.events.shift = file.stage
    if (looking) soundtrack()
    // The deck and the pool share a pair of contacts. Only the local
    // recorder answers, and cutting the line removes both light and sound.
    const byDesk = p.deck === 1 && p.z > 16.37 && p.z < 22.18 && p.x > 40.53 && p.x < 47.16
    if (!byDesk) relayHeard = false
    if (
      byDesk &&
      !relayHeard &&
      file.stage < 8 &&
      t - relayAt > 15 &&
      hypot(p.x - recorder[0], p.z - recorder[2]) < 4.51
    ) {
      relayHeard = true
      relayAt = t
      objects.relay.respond(t)
      effect('switch', recorder[0], recorder[2], 0.166, 1.18, 0.053, 0.287)
      effect('brass', recorder[0], recorder[2], 0.187, 1, 0, 0, 'tv')
    }
    // The desk answers only after the actual strike. Walking away
    // midway through a reach should never ring the phone later.
    if (file.stage === 3 && answered < 0 && estate.events.ring >= 0 && t - estate.events.ring < 0.29)
      answered = estate.events.ring
    if (file.stage === 3 && answered >= 0 && t - answered > 5.154 && !file.line) {
      file.line = 1
      persist()
      if (hypot(p.x - 23.41, p.z - 35.314) < 5.13) speak('是前台的电话。', 3.371)
    }
    if (
      file.stage === 3 &&
      file.line === 1 &&
      !p.deck &&
      !detail &&
      !looking &&
      t - ringing > 6.254 &&
      hypot(p.x - deskPhone[0], p.z - deskPhone[2]) < 10.93
    ) {
      ringing = t
      effect('phone', deskPhone[0], deskPhone[2], 0.696, 1, 0, 0, 'bell')
    }
    if (keyed >= 0 && t - keyed > 1.629) {
      keyed = -1
      if (!p.deck && hypot(p.x - 40.57, p.z - 17.671) < 8.86 && estate.events.steam < 0.36) {
        effect('brass', 39.98, 17.641, 0.415, 1)
        file.steam = true
        persist()
      }
    }
    if (file.stage === 5 && calibrated >= 0 && t - calibrated > 2.743 && noticed < 0) {
      noticed = t
      effect('rewind', unit[0], unit[2], 0.47, 1.013, 0.426, 1.2)
    }
    if (
      file.stage === 6 &&
      file.masterTaken &&
      !looking &&
      !detail &&
      focus < 0.133 &&
      p.zone === '00 号池' &&
      p.z < -49.62 &&
      loopStart < 0 &&
      head(p, 26.26, -50.23, 7.19, 0.331)
    ) {
      estate.events.reprise = loopStart = t
      cueAt = t + 3.21
      closeSignal = t + 0.194
      stepAt = cueAt
    }
    if (closeSignal >= 0 && t >= closeSignal) {
      closeSignal = -100
      effect('sink', 26.23, -50.64, 0.476, 0.833)
      engine.ripple(25.72, -50.63, t, 0.53, -0.219, 0.39)
    }
    if (stepAt >= 0 && t >= stepAt) {
      stepAt = -1
      if (!detail && !looking && file.stage === 6) {
        effect('ringlet', rail[0], rail[2], 0.393)
        engine.ripple(rail[0], rail[2], t, 0.263)
      }
    }
    if (!detail) return
    const age = detailAge()
    const a = detail === 'receipt' && !redo ? age - layDown : age
    handling = ease(age / 0.84) * (releasing >= 0 ? 1 - ease((t - releasing) / 0.627) : 1)
    if (
      moving &&
      a > 0.51 &&
      (detail !== 'receipt' || file.stage === 8) &&
      (detail !== 'cassette' || file.masterTaken)
    )
      release()
    if (releasing >= 0) {
      if (t - releasing > 0.627) {
        detail = null
        handling = 0
        redo = false
        releasing = -1
        document.body.classList.remove('reading')
        wait = t + 0.234
      }
      return
    }
    const [x, , z] =
      detail === 'phone' ? deskPhone : detail === 'receipt' ? book : detail === 'cassette' ? unit : rail
    const cue = (
      id: number,
      at: number,
      clip: Parameters<Effect>[0],
      gain: number,
      rate = 1,
      offset = 0,
      span = 0,
      ear = false
    ) => {
      if (a < at || details & (1 << id)) return
      details |= 1 << id
      effect(clip, x, z, gain, rate, offset, span, ear ? 'ear' : undefined)
    }
    if (detail === 'phone') {
      cue(0, 1.243, 'liftPhone', 0.393)
      cue(1, 2.24, 'brass', 0.88, 1, 0, 0, true)
      cue(2, 2.24 + fallDelay, 'sink', 0.634, 1, 0, 0, true)
      cue(3, 5.878, 'switch', 0.151, 1.105, 0.062, 0.29, true)
      if (file.stage === 3 && a > 4.51 && file.line === 1) {
        file.line = 2
        still = 9
      }
      if (a > 7.42) release()
    } else if (detail === 'strip') {
      if (a > 7.921) release()
    } else if (detail === 'service') {
      if (a > 1.3 && !(file.seen & 128)) {
        file.seen |= 128
        persist()
      }
      if (a > 6.553) release()
    } else if (detail === 'cassette') {
      cue(0, 0.281, 'switch', 0.219, 1.1, 0.067, 0.319)
      cue(1, 0.537, 'load', 0.425, 1.24, 0.312, 1.246)
      cue(2, 1.604, 'rustle', 0.193)
      if (a > 3.781) release()
    } else if (detail === 'tag') {
      cue(0, 0.813, 'ringlet', 0.34)
      cue(1, 0.949, 'sink', 0.132, 0.972)
      if (a >= 1.66 && file.stage === 6) {
        next(7, '041。牌上刻着「拾获请交 05 总台」。')
        review.stop()
      }
      if (a > 5.74) release()
    } else if (redo) {
      cue(0, 0.587, 'rustle', 0.211)
      if (a > 9.16) release()
    } else {
      if (age > 1.142 && !(details & 512)) {
        details |= 512
        effect('phone', deskPhone[0], deskPhone[2], 0.644, 1, 0, 0, 'bell')
      }
      if (age > 2.498 && !(details & 1024)) {
        details |= 1024
        silenceDeck('bell')
        effect('switch', 23.581, 35.886, 0.436, 0.931, 0.061, 0.476)
      }
      cue(0, 0.356, 'rustle', 0.461)
      cue(1, 0.817, 'load', 0.317, 1.32, 0.337, 0.572)
      cue(2, 1.087, 'ringlet', 0.246)
      // Only the tag settling on the wood. Once the line is open, the
      // pair of taps on the phone must never repeat in the room.
      cue(3, 1.479, 'knock', 0.136, 1.386, 0.024, 0.23)
      cue(5, 5.582, 'knock', 0.416, 1.267, 0.027, 0.487)
      cue(6, 5.799, 'rustle', 0.268, 0.836)
      if (a > 6.326 && file.stage === 7) next(8, '')
      cue(7, 10.593, 'rustle', 0.171)
      cue(8, 11.439, 'switch', 0.381, 0.972)
      if (a > 15.28) release()
    }
  }
  // Physical lens moves. All of the paper and its shadows remain in the room.
  function closeup(v: Pose, aspect: number, d: Detail) {
    const age = detailAge(),
      u = handling
    const a = d === 'receipt' && !redo ? age - layDown : age
    const point = (x: number, y: number, z: number, ax: number, ay: number, az: number, f: number) => [
      x,
      y,
      z,
      Math.atan2(x - ax, z - az),
      Math.atan2(ay - y, hypot(x - ax, z - az)),
      f,
    ]
    const q =
      d === 'strip'
        ? point(42.696, 5.754, 20.712, ...stripCenter, 45)
        : d === 'service'
          ? point(40.458, 1.493, 18.468, 39.782, 1.375, 18.504, 28.1)
          : d === 'cassette'
            ? point(24.547, 1.383, -54.612, 24.325, 1.192, -55.047, 25.8)
            : d === 'phone'
              ? point(24.112, 1.774, 34.024, 23.51, 1.274, 34.065, 45)
              : d === 'receipt'
                ? point(23.634, 1.815, 36.47, 23.48, 1.213, 36.5, 49)
                : point(26.041, 0.862, -53.102, 25.489, 0.112, -52.761, 28)
    const final =
      d === 'strip'
        ? point(42.661, 5.768, 20.864, ...stripCenter, 37.4)
        : d === 'service'
          ? point(40.413, 1.424, 18.489, 39.782, 1.375, 18.504, 23.76)
          : d === 'cassette'
            ? point(24.495, 1.294, -54.611, 24.396, 1.179, -54.865, 22)
            : d === 'phone'
              ? point(23.776, 1.669, 34.35, 23.54, 1.13, 34.369, 29.23)
              : d === 'receipt'
                ? point(23.634, 1.782, 36.38, 23.48, 1.213, 36.41, 33)
                : point(26.045, 0.643, -52.811, 25.649, 0.39, -52.753, 17.2)
    const drift =
      d === 'cassette'
        ? ease((a - 1.184) / 1.021)
        : d === 'phone'
          ? ease((a - 1.834) / 1.934)
          : d === 'receipt'
            ? ease((a - (redo ? 0.53 : 1.279)) / 1.891)
            : ease((a - 0.527) / 0.976)
    for (let i = 0; i < 6; i++) q[i] += drift * (final[i] - q[i])
    if (d === 'receipt' && !redo) {
      const panel = point(23.813, 1.594, 35.869, 23.588, 1.185, 35.887, 27.87)
      const pan = ease((age - 3.066) / 1.225)
      for (let i = 0; i < 6; i++) q[i] = panel[i] + pan * (q[i] - panel[i])
      q[1] += 0.041 * sin(pan * Math.PI)
      q[4] += 0.0124 * Math.exp(-7.8 * max(0, a - 5.592)) * sin(39 * max(0, a - 5.592))
      q[0] += 0.0048 * Math.exp(-10.4 * max(0, age - 2.496)) * sin(47 * max(0, age - 2.496))
    }
    // Leave a strip of desk below the last handwritten line in the frame.
    if (d === 'strip' || d === 'phone' || d === 'receipt' || d === 'service' || d === 'tag')
      q[4] -= 0.074 * Math.tan((q[5] * Math.PI) / 360) * drift
    const fov = (2 * Math.atan(Math.tan((q[5] * Math.PI) / 360) * max(1, 4 / 3 / aspect)) * 180) / Math.PI
    if (d === 'cassette' && a < 0.85) {
      v = {
        x: 24.487,
        y: 1.389,
        z: -54.604,
        yaw: 0.232,
        pitch: -0.111,
        roll: -0.006,
        fov: (2 * Math.atan(Math.tan((18.6 * Math.PI) / 360) * max(1, 4 / 3 / aspect)) * 180) / Math.PI,
      }
    }
    return {
      ...v,
      x: v.x + u * (q[0] - v.x),
      y: v.y + u * (q[1] - v.y + 0.0015 * sin(t * 2.781)),
      z: v.z + u * (q[2] - v.z),
      yaw: v.yaw + u * (around(q[3] - v.yaw) + 0.0024 * sin(t * 1.797)),
      pitch: v.pitch + u * (q[4] - v.pitch + 0.0016 * cos(t * 3.762)),
      roll: v.roll + u * (0.0054 * sin(t * 2.468) - 0.0091 - v.roll),
      fov: v.fov + u * (fov - v.fov),
    }
  }
  function view(v: Pose, aspect: number) {
    if (lifting > 0) {
      const fov = (2 * Math.atan(Math.tan((34.3 * Math.PI) / 360) * max(1, 4 / 3 / aspect)) * 180) / Math.PI
      return {
        ...v,
        pitch: v.pitch - 0.271 * lifting,
        roll: v.roll - 0.021 * lifting,
        fov: v.fov + (fov - v.fov) * lifting,
      }
    }
    if (detail && (handling > 0 || detail === 'cassette')) return closeup(v, aspect, detail)
    if (hold > t && !looking) {
      const p = walker.position()
      const x = dial[0] - v.x,
        z = dial[2] - v.z
      const aim = Math.atan2(-x, -z),
        pitch = Math.atan2(dial[1] - v.y, hypot(x, z))
      const u = ease((t - holdStart) / 0.621) * ease((hold - t) / 0.614)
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
      const q = book ? [23.711, 1.673, 36.33, 1.66, -1.23, 41.2] : [0.688, 1.236, 13.376, 0.178, -0.177, 27.7]
      if (!book && file.stage >= 2) {
        const step = ease((t - removed - 0.281) / 0.833)
        const card = [0.642, 1.217, 13.286, 0.124, -0.066, 24.33]
        for (let i = 0; i < 6; i++) q[i] += step * (card[i] - q[i])
      }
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
  // Frame the four actual paper corners. Only log a legible trace. Replacing
  // a wide take with a sharper one is possible, even after a reload.
  function readStrip(p: ReturnType<Walker['position']>, dt: number) {
    if (p.deck !== 1 || p.z < 18.58 || p.z > 21.09 || abs(p.x - stripCenter[0]) > 1.04) {
      relayRest = 0
      return
    }
    const [x, y, z] = stripCenter
    let left = 1,
      right = -1,
      bottom = 1,
      top = -1
    for (let corner = 0; corner < 4; corner++) {
      const offset = (corner & 1 ? 0.5 : -0.5) * stripHeight
      to.set(
        x + (corner & 2 ? 0.5 : -0.5) * stripWidth,
        y + offset * cos(feedAngle),
        z - offset * sin(feedAngle)
      ).project(engine.camera)
      if (to.z < 0 || to.z > 1 || abs(to.x) > 0.949 || abs(to.y) > 0.949) {
        relayRest = 0
        return
      }
      left = Math.min(left, to.x)
      right = max(right, to.x)
      top = max(top, to.y)
      bottom = Math.min(bottom, to.y)
    }
    const w = (right - left) * 0.5 * scan.width,
      h = (top - bottom) * 0.5 * scan.height
    const clarity = Math.round(Math.min(w, h * 1.18) * Math.min(1, 1.09 - abs(p.x - x) * 0.39))
    const clear =
      clarity > Math.max(147, (file.stills[17]?.clarity || 0) * 1.117) &&
      h > 0.343 * Math.min(scan.height, 0.75 * scan.width) &&
      w / h > 1 &&
      w / h < 1.45 &&
      (detail !== 'strip' || detailAge() > 1.68)
    relayRest = clamp(relayRest + (clear ? dt : -dt * 3), 0, 2)
    if (clear && relayRest > 0.58) {
      const scale = Math.max(1, Math.min(scan.height, scan.width * 0.75) / Math.max(h * 1.18, w * 0.88))
      take(17, { u: 0.5 + (left + right) * 0.25, v: 0.5 - (top + bottom) * 0.25, clarity, scale })
      relayRest = 0
      persist()
    }
  }
  function expose(dt: number) {
    const p = walker.position(),
      mon = review.state()
    readStrip(p, dt)
    if (detail === 'cassette' && detailAge() > 2.31 && handling > 0.99 && !file.masterTaken) {
      file.masterTaken = true
      take(16)
      persist()
    }
    if (insert === 'locker' && !file.stills[10] && file.stage === 2 && lean > 0.96 && t - removed >= 1.289) {
      take(10)
      persist()
    }
    if (looking && focus > 0.94 && lens === 'crt' && mon.receipt === roll) {
      if (!file.stills[13] && mon.age >= 1.27 && mon.age < 4.19) take(13)
      if (!file.stills[15] && mon.age >= cutToB1 + 3.27 && mon.age < cutToDesk - 0.084) {
        take(15)
        if (objects.reader.monitor().visitors) file.seen |= 64
      }
      if (!file.stills[14] && mon.age >= ringAt + 5.075 && mon.age < cutToPool - 0.09) take(14)
    }
    if (looking && focus > 0.94 && lens === 'lcd' && mon.started === watch) {
      if (!file.stills[11] && mon.paused >= lockerRun - 0.39 && mon.paused < lockerRun + 0.028) take(11)
      if (!file.stills[12] && mon.paused >= rollOver + 4.961 && mon.paused <= rollOver + catchAt) take(12)
    }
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
      next(3, '前台的画面隔了一天。默瑟按了铜铃。')
      cutaway = t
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
        cueAt = t
        effect('switch', sense[0], sense[2], 0.494, 0.867)
        effect('ringlet', sense[0], sense[2], 0.231, 0.932)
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
      next(6, '扶手下面有根红绳。')
      cutaway = t
    }
    if (file.stage === 3 && file.line === 2 && insert === 'book' && lean >= 0.994)
      next(4, '默瑟的字。「岸上看不清钟，我下水看看。」')
    if (still >= 0) {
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
    if (s === 3 && file.line === 1) return [24.867, 34.195, 1.373, -0.186]
    if (s === 3 && file.line === 2) return [24.77, 36.278, 1.706, -0.269]
    if (s === 3) return [26.33, 35.362, 1.59, -0.126]
    if (s === 4)
      return file.arrived ? [29.18, -43.32, -Math.PI * 0.5, 0.331] : [29.69, 35.31, -Math.PI * 0.5, -0.067]
    if (s === 5 || (s === 6 && !file.masterTaken)) return [24.896, -53.54, 0.421, -0.051]
    if (s === 6) return [26.463, -53.543, 2.308, -0.578]
    if (s === 7) return file.returned ? [24.776, 36.278, 1.706, -0.26] : [31.19, -43.32, -Math.PI / 2, -0.067]
  }
  function translation(voiceOnly = false): string | null {
    // Keep this on exactly the same clocks as the photographed inserts,
    // not the elapsed recording counter or the browser's audio context.
    if (looking && lens === 'crt' && secondLook.length() && t - roll > end17 + 0.61)
      return voiceOnly ? '' : '7 月 18 日　随身机输入　访客登记处'
    if (looking && lens) return subtitle(lens, t - (lens === 'crt' ? roll : watch), voiceOnly)
    if (voiceOnly) return ''
    if (lifting > 0) return lowered < 0 ? subtitle('dispatch', t - pickup) : ''
    if (detail) {
      if (releasing >= 0) return ''
      return subtitle(detail === 'receipt' && redo ? 'reread' : detail, detailAge())
    }
    if (insert) {
      if (cut >= 0 && t >= cut) return ''
      if (insert === 'book') return subtitle('book', t - leaf)
      const labelStart = peek - (inspectKey ? 0 : 1.271)
      if (file.stage >= 2) return takenFromLocker(removed - labelStart, t - removed)
      return subtitle('locker', t - labelStart)
    }
    if (focus > 0.001 || hold > t || estate.inTransit()) return ''
    return null
  }
  resume()
  return {
    secondLook,
    // Save changes to the running clocks only at a real suspension.
    // The archive already contains stills and must not be written per frame.
    checkpoint: () => {
      if (file.meters.charge > 0 || !file.plant.pump) persist()
    },
    translation,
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
      lifting,
      detail,
      age: detailAge(),
      line: file.line,
      stamp: stopSignal,
      reprise: estate.events.reprise,
      hasReturned: file.returned,
      masterTaken: file.masterTaken,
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
    witness,
    sample: audio.sample,
    // Automatic fill from the DV lamp during the two unlit close-ups.
    fill: () => handling * (detail === 'cassette' ? 0.071 : detail === 'tag' ? 0.029 : 0),
    // During a directed shot the player may still walk away. Do not let
    // an invisible turn accumulate behind the fixed view of the prop.
    // The opening dispatch must still be dismissible by looking away.
    framing: () => !!detail || !!insert || looking || focus > 0.012 || hold > t,
    stationary: () =>
      (detail === 'cassette' && !file.masterTaken) ||
      (detail === 'receipt' && !redo && detailAge() < layDown + 6.44),
  }
}
export type NightShift = ReturnType<typeof nightShift>
