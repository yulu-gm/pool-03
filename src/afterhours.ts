import { circuit, readMeters, type Meters, type Circuit } from './returnRoute'
import { originalPlant, type Plant } from './officeState'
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
  round: Circuit
  stopped: boolean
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
  let running = true,
    speed = 1,
    moved = false
  let battery = 0,
    charge = 0
  let bladeAt = -1,
    bladeRising = false
  let lastFeed = -1
  let touch: { action: string; at: number; grasp: number; held: boolean } | undefined
  const events: Moments = {
    round: circuit(),
    stopped: false,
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
    touch = undefined
    bladeAt = -1
    props.reach.clear()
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
    // A hit on the starter must be in front of the two actual buttons.
    // Leave an envelope for the handheld viewfinder and touch aiming.
    if (x > 40.364 && x < 42.226 && Math.abs(z - 19.91) < 1.63 && -sin(yaw) < -0.31) {
      const forward = (x - 40.354) / sin(yaw)
      const goal = z - Math.cos(yaw) * forward
      const height = walker.pose(4 / 3).y + Math.tan(p.pitch) * forward
      if (
        Math.abs(goal - 19.909) < 0.308 &&
        (running ? goal < 19.98 : goal > 19.839) &&
        height > 0.739 &&
        height < 1.447
      )
        return running ? '停止回流泵' : '启动回流泵'
    }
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
    if (!action || touch) return 0
    const key =
      action === '启动回流泵'
        ? 'green'
        : action === '停止回流泵'
          ? 'red'
          : action === '按响前台铃'
            ? 'bell'
            : action === '接通照明' || action === '切断照明'
              ? 'breaker'
              : undefined
    const lag = key ? props.reach.begin(key, seconds, walker.position(), walker.pose(4 / 3).y) : 0
    if (key === 'breaker' && lag > 0) {
      bladeAt = seconds + lag
      bladeRising = !on
    }
    if (lag > 0) {
      touch = {
        action,
        grasp: seconds + lag,
        held: false,
        at: seconds + lag + (key === 'breaker' ? (on ? 0.113 : 0.186) : 0),
      }
      cooling = touch.at + 0.731
    } else operate(action)
    return lag
  }
  function operate(action: string) {
    const p = walker.position()
    cooling = seconds + 0.73
    if (action === '升起卷帘门') {
      opening = seconds
      audio.emit('roll', GATE, SILL, 0.74, 0.914)
    } else if (action === '接通照明' || action === '切断照明') {
      if (touch) cooling = seconds + 1.021
      on = !on
      charge = on ? 0 : 166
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
    } else if (action.endsWith('回流泵')) {
      running = !running
      events.stopped = !running
      cooling = seconds + 1.184
      audio.emit('switch', 40.354, running ? 20.037 : 19.78, 0.281, running ? 1.053 : 0.834)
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
    if (touch && !touch.held) {
      // A step back before reaching the hardware cancels the attempt.
      // Once thrown, the spring completes the motion even if we turn.
      if (!props.reach.within(p)) {
        touch = undefined
        cooling = seconds + 0.342
        bladeAt = -1
        props.reach.clear()
      } else if (now >= touch.grasp) touch.held = true
    }
    if (touch && now >= touch.at) {
      operate(touch.action)
      touch = undefined
    }
    if (opening >= 0 && raised < 1) {
      raised = ease((now - opening - 0.088) / 2.603)
      walker.hatch(raised)
      if (raised === 1) audio.emit('knock', GATE, SILL, 0.47, 0.829)
    }
    power = smooth(power, on ? 1 : 0, on ? 8 : 13, dt)
    // The NiCd pack transfers only after the contacts have dropped.
    // A dead hall at first entry has no charge until the line is tested.
    if (charge > 0) charge = Math.max(0, charge - dt)
    const reserve = charge > 0 && charge < 165.83 && !on
    battery = smooth(battery, reserve ? Math.min(1, charge * 0.08) : 0, reserve ? 8.36 : 4.3, dt)
    speed = smooth(speed, running ? 1 : 0, running ? 1.426 : 0.826, dt)
    if (speed < 0.001) speed = 0
    if (speed > 0.999) speed = 1
    props.plant(speed, running, battery)
    // A physical throw crosses the detent before the contacts change
    // state. Lamp decay and the travel of the handle are independent.
    const swing = bladeAt < 0 ? 1 : ease((now - bladeAt) / 0.304)
    const blade = bladeAt < 0 ? power : bladeRising ? swing : 1 - swing
    props.archive(raised, power, now - opening, blade)
    if (bladeAt >= 0 && now > bladeAt + 1) bladeAt = -1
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
    audio.at(walker.position(), steam, events.ride, now, power, speed)
  }
  function seat(progress: number, settle = 0) {
    props.rollSeat(progress, settle)
    walker.rollSeat(progress)
    moved = progress > 0.48
  }
  function recover(
    open: boolean,
    powered: boolean,
    settings: Plant = originalPlant(),
    meters: Meters = readMeters()
  ) {
    touch = undefined
    bladeAt = -1
    props.reach.clear()
    hot = settings.steam
    fire = settings.flame
    running = settings.pump
    speed = Number(running)
    steam = events.steam = Number(hot)
    valve = 1 - steam
    candles = events.candles = Number(fire)
    seat(Number(settings.moved))
    events.stopped = !running
    events.round.restore(!running, meters)
    charge = powered ? 0 : meters.charge
    battery = charge < 165.83 ? Math.min(1, charge * 0.08) : 0
    props.plant(speed, running, battery)
    props.control(floor, door, steam, valve, candles)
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
    seat,
    act,
    inTransit,
    events,
    offset: () => shift + shake,
    meters: () => events.round.save(charge),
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
      hot,
      fire,
      running,
      speed,
      moved,
      battery,
      charge,
      reader: props.reader.state(),
      action: nearby(),
    }),
  }
}
