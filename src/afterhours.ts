import { GATE, READER, SILL, TRANSFER } from './archive'
import { LOBBY, MOON, VALVE, BIRTHDAY, COUNTER } from './annex'
import type { Walker } from './simulation'
import { clamp, smooth } from './simulation'
import type { soundStage } from './audio'
import type { scenery } from './scenery'
const { abs, cos, sin, PI, hypot } = Math
const ease = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
export type Moments = {
  reprise: number
  shift: number
  ring: number
  extinguish: number
  hiss: number
  arrival: number
  night: boolean
  steam: number
  candles: number
  ride: number
}
export function afterHours(
  walker: Walker,
  props: ReturnType<typeof scenery>,
  audio: ReturnType<typeof soundStage>
) {
  let floor = LOBBY,
    door = 0
  let phase: 'closed' | 'opening' | 'open' | 'closing' | 'travel' | 'arrival' = 'closed'
  let started = 0,
    seconds = 0,
    cooling = -1
  let hot = true,
    fire = true,
    steam = 1,
    valve = 0,
    candles = 1
  let shift = 0,
    shake = 0
  let opening = -1,
    raised = 0,
    power = 0,
    on = false
  let lastFeed = -1
  const events: Moments = {
    reprise: -100,
    shift: 0,
    ring: -50,
    extinguish: -50,
    hiss: -50,
    arrival: -50,
    night: false,
    steam,
    candles,
    ride: 0,
  }
  const inTransit = () => phase === 'closing' || phase === 'travel' || phase === 'arrival'
  function reset() {
    phase = 'closed'
    door = shift = shake = 0
    floor = walker.position().z < -30.43 && walker.position().x < 36.4 ? MOON : LOBBY
    walker.car(floor, door)
    audio.stopCues()
    props.control(floor, door, steam, valve, candles)
    cooling = -1
    events.ring = events.extinguish = events.hiss = events.arrival = -50
  }
  function nearby() {
    const p = walker.position()
    const { x, z, yaw } = p
    const at = z < -30.45 ? MOON : LOBBY
    if ((z < -30.45 && x < 21) || seconds < cooling) return ''
    if (inTransit() || p.deck) return ''
    if (x > 33.2 && x < 35.74 && abs(z - at) < 1.47 && phase === 'open')
      return at === LOBBY ? '前往 00 层' : '返回 05 层'
    const sees = (tx: number, tz: number, limit: number) => {
      const dx = tx - x,
        dz = tz - z,
        d = hypot(dx, dz)
      return d < limit && (-sin(yaw) * dx - cos(yaw) * dz > -0.08 * d || d < 0.68)
    }
    if (x > 36.5 && z < -27.16) {
      if (opening < 0 && sees(GATE, SILL, 2.411)) return '升起卷帘门'
      if (z < SILL - 0.11 && z > -33.789 && sees(GATE, TRANSFER[2] + 0.374, 1.955))
        return on ? '切断照明' : '接通照明'
      if (z > -51.82 && sees(READER[0], READER[2] + 0.32, 2.32)) return props.reader.label()
    }
    if (
      x < 32.7 &&
      abs(z - at) < 2.16 &&
      phase === 'closed' &&
      (sees(32.62, at - 1.19, 2) || sees(32.62, at, 2.25))
    )
      return '呼叫电梯'
    if (sees(COUNTER[0], COUNTER[2], 1.918) && x > 23.63) return '按响前台铃'
    if (sees(VALVE[0], VALVE[2], 2.01) && x > 39.78) return hot ? '关闭蒸汽阀' : '打开蒸汽阀'
    if (sees(BIRTHDAY[0], BIRTHDAY[2], 1.846)) return fire ? '吹灭蜡烛' : '重新点燃'
    return ''
  }
  function beginOpening(now: number) {
    audio.emit('bell', 32.66, floor, 0.32, 0.734)
    audio.emit('roll', 32.73, floor, 0.624, 1.074)
    phase = 'opening'
    started = now
  }
  function act() {
    const action = nearby()
    const p = walker.position()
    if (!action) return
    cooling = seconds + 0.73
    if (action === '升起卷帘门') {
      opening = seconds
      audio.emit('roll', GATE, SILL, 0.74, 0.914)
    } else if (action === '接通照明' || action === '切断照明') {
      on = !on
      audio.emit('switch', GATE, TRANSFER[2] + 0.428, 0.373, on ? 0.81 : 0.93)
    } else if (action === props.reader.label()) {
      const slot = props.reader.state().current
      props.reader.play(seconds)
      if (slot < 0) audio.emit('load', GATE, READER[2], 0.577, 1)
      else if (props.reader.state().current === 7) audio.emit('switch', GATE, READER[2], 0.32, 1.316)
      else if (props.reader.state().current === 0) audio.emit('rewind', GATE, READER[2], 0.328, 1.85)
      else audio.emit('load', GATE, READER[2], 0.443, 1.05, 1.94, 1.33)
      cooling = seconds + (slot < 0 ? 2.88 : 1.451)
    } else if (action === '呼叫电梯') {
      floor = p.z < -30.45 ? MOON : LOBBY
      beginOpening(seconds)
    } else if (phase === 'open' && p.x > 33.2 && p.x < 35.74 && abs(p.z - floor) < 1.47) {
      phase = 'closing'
      started = seconds
      audio.emit('door', 32.71, floor, 0.698, 1.15)
    } else if (action === '按响前台铃') {
      events.ring = seconds
      props.chime(seconds)
      audio.emit('bell', COUNTER[0], COUNTER[2], 0.85, 1)
    } else if (action.includes('蒸汽')) {
      hot = !hot
      if (!hot) events.hiss = seconds
      cooling = seconds + 1.904
      audio.emit('creak', 40.07, 17.73, 0.389, 1.198, 0, 2.56)
      if (hot) audio.emit('steam', 40.31, 17.721, 0.296, 0.918, 0, 2.4)
    } else {
      fire = !fire
      if (!fire) events.extinguish = seconds
      if (fire) audio.emit('legs', BIRTHDAY[0], BIRTHDAY[2], 0.179, 1.143, 0.113, 0.263)
      else audio.emit('steam', BIRTHDAY[0], BIRTHDAY[2], 0.205, 0.62, 0.723, 0.411)
    }
  }
  function tick(now: number, dt: number) {
    seconds = now
    const t = now - started,
      p = walker.position()
    if (opening >= 0 && raised < 1) {
      raised = ease((now - opening - 0.088) / 2.603)
      walker.hatch(raised)
      if (raised === 1) audio.emit('knock', GATE, SILL, 0.47, 0.829)
    }
    power = smooth(power, on ? 1 : 0, on ? 8 : 13, dt)
    props.archive(raised, power, now - opening)
    if (p.x > 36.5 && p.z < -37.17) {
      const channel = props.reader.monitor()
      const t = now - channel.since
      if (channel.live && channel.visitors && lastFeed !== channel.since && t > 4.063 && t < 4.43) {
        lastFeed = channel.since
        audio.emit('drag', READER[0], READER[2] + 0.29, 0.226, 0.894, 0.371, 3.17)
      }
    }
    if (phase === 'opening') {
      door = ease((t - 0.171) / 1.463)
      if (door >= 1) {
        phase = 'open'
        started = now
      }
    } else if (phase === 'open' && (Math.abs(p.z - floor) > 5.71 || p.x < 26.18)) {
      // Never close on a person or strand them behind a shut door.
      phase = 'closed'
      door = 0
    } else if (phase === 'closing') {
      door = 1 - ease((t - 0.12) / 1.849)
      if (t > 2.02) {
        phase = 'travel'
        started = now
        audio.emit('knock', p.x, p.z, 0.384, 0.566)
      }
    } else if (phase === 'travel') {
      shake = 0.002 * sin(69 * t) + 0.0061 * cos(5.73 * t)
      shift = (floor === LOBBY ? 1 : -1) * 0.033 * sin(t * PI * 0.71)
      if (t > 1.41) {
        const next = floor === LOBBY ? MOON : LOBBY
        walker.ride(next - floor)
        floor = next
        phase = 'arrival'
        started = now
      }
    } else if (phase === 'arrival') {
      shake = 0.002 * sin(63 * t) + 0.005 * cos(5.597 * t)
      shift = (floor === LOBBY ? 1 : -1) * 0.035 * sin(t * PI * 0.71)
      if (t > 1.427) {
        shift = shake = 0
        beginOpening(now)
        events.arrival = now
      }
    }
    steam = smooth(steam, hot ? 1 : 0, hot ? 2.1 : 1.61, dt)
    valve = smooth(valve, hot ? 0 : 1, 2.6, dt)
    candles = smooth(candles, fire ? 1 : 0, 9.523, dt)
    events.steam = steam
    events.candles = candles
    events.ride = inTransit() ? 1 : 0
    events.night = walker.position().x > 21 && walker.position().x < 36.4 && walker.position().z < -30.48
    walker.car(floor, door)
    props.control(floor, door, steam, valve, candles, phase, now - started)
    audio.at(walker.position(), steam, events.ride, now, power)
  }
  function recover(open: boolean, powered: boolean) {
    opening = open ? 0 : -1
    raised = open ? 1 : 0
    walker.hatch(raised)
    on = powered
    power = on ? 1 : 0
    props.archive(raised, power, 99)
  }
  // Only a confirmed new handover resets the building. A map jump or a
  // normal load must never trap a visitor behind the lowered shutter.
  function newShift() {
    hot = fire = true
    steam = events.steam = candles = events.candles = 1
    valve = events.shift = events.ride = 0
    events.night = false
    events.reprise = -100
    lastFeed = -1
    props.reader.clear()
    recover(false, false)
    props.control(floor, door, steam, valve, candles)
  }
  return {
    reset,
    recover,
    newShift,
    tick,
    nearby,
    act,
    inTransit,
    events,
    offset: () => shift + shake,
    report: () => ({
      phase,
      floor,
      door,
      steam,
      valve,
      candles,
      raised,
      power,
      on,
      reader: props.reader.state(),
      action: nearby(),
    }),
  }
}
