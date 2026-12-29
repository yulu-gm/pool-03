import { wearSpots } from './paperCut'
import { oldPaste } from './redecorating'
import { backupPack, backups } from './backupLight'
import { swivel } from './dubbing'
import { seatAt } from './officeState'
import * as T from 'three'
import { cobwebs } from './silk'
import { timeBoard } from './timeoffice'
import { layIn, fitCeiling } from './layin'
import { floodplain, fitFlood } from './floodplain'
import { tenancy } from './tenancy'
import { gallery } from './gallery'
import { wetProps, plumbing } from './plumbing'
import { locker, outlet, airGrille } from './utility'
import { waxSmoke } from './bakery'
import { exhibits } from './receiver'
import { controls } from './reach'
import { bellButton } from './reservations'
import { officeDoor } from './doors'
import { halfLoaded, playKey } from './analogue'
import { leverHandle, slats, pressKey } from './disconnect'
import { storage } from './stacks'
import { playback } from './playback'
import { GATE, READER, SILL, TRANSFER } from './archive'
import { makeCast } from './cast'
import { horizon } from './horizon'
import { behindWall, throughCourt, visibleThroughDeck } from './batches'
import { mistJet } from './steam'
import { type Plan } from './plan'
import { atelier, type Uniforms } from './workshop'
import { services } from './services'
import { valveWheel, pumpStarter, instruments, faceY, needleZ, needle, takeoff } from './machinery'
import { millwork, passageFinish } from './millwork'
import { atrium } from './atrium'
import { decorate } from './party'
import { liftLeaf } from './lift'
import { patrimony, items } from './deposition'
import { shore } from './baths'
import { guestCharts } from './innCharts'
import { hotel } from './hotel'
import { LOBBY, MOON, VALVE, CONTROL, COUNTER, PUMP } from './annex'

export function dress(plan: Plan, studio: ReturnType<typeof atelier>, group: T.Group) {
  const batches = new Map<string, Plan['sets']>()
  // Use the installed room, never the centre of a merged bounding box.
  // The office skirting and the south NATATORIUM plaque share an 8 m cell.
  function wing(o: Plan['sets'][number]) {
    const [x, , z] = o.p
    return z < -30.5 && x > 21 && o.kind !== 'cove' ? (x < 36.48 ? 2 : 1) : 0
  }
  const inWell = (o: Plan['sets'][number]) =>
    ['motel', 'sill', 'green', 'bench', 'hotel-seal', 'atrium', 'court-base'].includes(o.kind)
  for (const o of [
    ...plan.sets,
    ...wearSpots,
    ...layIn(plan),
    ...floodplain(plan),
    ...backups(),
    { kind: 'court-base', p: [15.45, 0, 35.32] as [number, number, number], r: 0, tag: '', size: 0 },
    ...passageFinish(plan),
    ...plan.prop.filter((o) =>
      ['serviceDoor', 'vent', 'locker', 'socket', 'wayplate', ...wetProps].includes(o.kind)
    ),
  ]) {
    const [x, , z] = o.p
    // The moon pool and the archive share an 8 m grid cell across a solid wall.
    // A whole batch may only be culled if all its members share the same wing.
    // Never batch an eight-storey elevation with a bedside lamp or palm.
    // This also keeps the expensive leaves out of the opposite passage.
    // Perimeter trims reach the far side of a grid cell and can tie a
    // hotel floor to a visible office. Keep the lay-in grid separate.
    const key =
      o.kind === 'layin'
        ? ['grid', Math.floor(x / 9), Math.floor(z / 8)].join(',')
        : inWell(o)
          ? o.kind === 'motel' || o.kind === 'sill'
            ? 'well-' + Math.floor(o.p[1] / 6.42) + '-' + (o.kind === 'sill' ? 'ledges' : o.tag.split('-')[1])
            : o.kind === 'atrium'
              ? 'roof'
              : 'planting-' + Math.floor(x / 5) + '-' + Math.floor(z / 4)
          : [Math.floor(x / 8), Math.floor(z / 8), wing(o)].join(',')
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key)!.push(o)
  }
  const sections: T.Mesh[] = []
  for (const objects of batches.values()) {
    const k = studio.kit()
    for (const item of objects)
      k.at(item.p, item.r, () => {
        if (item.kind === 'loss') {
          oldPaste(k, item)
          return
        }
        if (item.kind === 'ni-cd') {
          backupPack(k)
          return
        }
        if (item.kind === 'key-board') {
          timeBoard(k)
          return
        }
        if (item.kind === 'layin') {
          fitCeiling(k, item)
          return
        }
        if (item.kind === 'highwater') {
          fitFlood(k, item)
          return
        }
        if (wetProps.includes(item.kind)) {
          plumbing(k, item)
          return
        }
        if (item.kind === 'locker') {
          locker(k, item.p[0])
          return
        }
        if (item.kind === 'tripod') {
          patrimony(k)
          return
        }
        if (item.kind === 'socket') {
          outlet(k)
          return
        }
        if (item.kind === 'vent') {
          airGrille(k)
          return
        }
        if (item.kind === 'serviceDoor') {
          officeDoor(k)
          return
        }
        tenancy(k, item)
        services(k, item)
        hotel(k, item)
        shore(k, item)
        decorate(k, item)
        atrium(k, item)
        millwork(k, item)
        storage(k, item)
      })
    const section = k.finish()
    if (!section.geometry.index?.count) continue
    section.geometry.computeBoundingBox()
    section.userData.court = inWell(objects[0])
    section.userData.moonPool = wing(objects[0]) === 2
    sections.push(section)
    group.add(section)
  }
  const upstairs = gallery(studio, group)
  const guest = guestCharts(plan).mount([...sections, ...upstairs.sections])
  return { guest, sections, upstairs, contact: studio.ambient.layout() }
}
export function scenery(plan: Plan, u: Uniforms) {
  const liftSignal = (u.liftSignal = { value: new T.Vector3(5, 0, 0) })
  const transport = (u.transport = { value: new T.Vector2(-10, -1) })
  const occlusion = horizon(plan)
  const handShade = (u.handShade = { value: new T.Vector4() })
  handShade.value.w = 0
  const studio = atelier(u, plan)
  const smoke = waxSmoke(u)
  const vapor = mistJet(u)
  const group = new T.Group()
  group.add(vapor, smoke.plumes)
  const threads = cobwebs(u, group)
  const { sections, upstairs, contact } = dress(plan, studio, group)
  const baseKit = studio.kit(),
    cushionKit = studio.kit()
  swivel(baseKit, 0x5b3e2c, 'spider')
  swivel(cushionKit, 0x5b3e2c, 'seat')
  const spider = baseKit.finish(),
    cushion = cushionKit.finish()
  group.add(spider, cushion)
  function rollSeat(progress: number, settle = 0) {
    const { x, z, turn } = seatAt(progress)
    spider.position.set(x, 0, z)
    spider.rotation.y = 0.392 + 0.086 * progress
    cushion.position.copy(spider.position)
    cushion.rotation.y = turn + settle
  }
  rollSeat(0)
  const reader = playback(u)
  const evidence = items(studio, group)
  const casework = exhibits(studio, group)
  const tapeKit = studio.kit(),
    playKit = studio.kit(),
    storyKit = studio.kit()
  halfLoaded(tapeKit)
  halfLoaded(storyKit, 17)
  playKey(playKit)
  const reel17 = storyKit.finish(),
    tape = tapeKit.finish(),
    keycap = playKit.finish()
  tape.position.set(READER[0] - 0.25, READER[1] - 0.474, READER[2] + 0.355)
  keycap.position.set(READER[0] - 0.241, READER[1] - 0.523, READER[2] + 0.345)
  group.add(tape, keycap, reel17)
  let loaded = -1,
    tapeStart = -1,
    playPressed = -1
  const shutterKit = studio.kit()
  slats(shutterKit)
  const keyKit = studio.kit()
  pressKey(keyKit)
  const key = keyKit.finish()
  key.position.set(GATE, 0, SILL + 0.184)
  const shutter = shutterKit.finish()
  shutter.position.set(GATE, 0, SILL)
  const switchKit = studio.kit()
  leverHandle(switchKit)
  const lever = switchKit.finish()
  lever.position.set(GATE, TRANSFER[1] - 0.094, TRANSFER[2] + 0.348)
  group.add(shutter, key, lever, reader.screen)
  function plant(speed: number, requested: boolean, battery = 0) {
    u.plantState.value.set(speed, battery, requested ? 1 : 0, 1)
  }
  function archive(raised: number, power: number, age = 1, blade = power) {
    shutter.position.y = raised * 2.544
    key.position.z = SILL + 0.184 - (age >= 0 && age < 0.251 ? 0.022 * Math.sin((age / 0.251) * Math.PI) : 0)
    lever.rotation.x = -blade * 2.643
    u.blackout.value = 1 - power
  }
  archive(0, 0)
  const bellKit = studio.kit()
  bellButton(bellKit)
  const cap = bellKit.finish()
  cap.position.set(...COUNTER)
  group.add(cap)
  let rang = -5
  function chime(t: number) {
    rang = t
  }
  const wheelKit = studio.kit()
  valveWheel(wheelKit, [0, 0, 0.118], 0.262)
  const wheel = wheelKit.finish()
  wheel.position.set(...VALVE)
  wheel.rotation.order = 'YXZ'
  wheel.rotation.y = Math.PI / 2
  group.add(wheel)
  const hands = instruments.map((x) => {
    const k = studio.kit()
    needle(k)
    const mesh = k.finish()
    mesh.rotation.order = 'YXZ'
    mesh.rotation.y = Math.PI / 2
    mesh.position.set(CONTROL[0] + needleZ, faceY, CONTROL[2] - x)
    group.add(mesh)
    return mesh
  })
  const starter = pumpStarter(studio, group)
  const reach = controls(
    studio,
    group,
    { green: starter.buttons[0], red: starter.buttons[1], bell: cap, breaker: lever },
    handShade.value
  )
  const gaugeKit = studio.kit()
  needle(gaugeKit, 0.08)
  const localHand = gaugeKit.finish()
  localHand.rotation.order = 'YXZ'
  localHand.rotation.y = Math.PI / 2
  localHand.position.set(PUMP[0] + takeoff[2] + 0.004, PUMP[1] + takeoff[1], PUMP[2] - takeoff[0])
  group.add(localHand)
  const leaves = [LOBBY, MOON].flatMap((z) =>
    [-1, 1].map((sign) => {
      const k = studio.kit()
      liftLeaf(k, sign)
      const mesh = k.finish()
      mesh.rotation.y = -Math.PI / 2
      mesh.position.set(32.78, 0, z + 0.431 * sign)
      group.add(mesh)
      return { mesh, z, sign }
    })
  )
  function tick(now: number, eye: T.Vector3) {
    threads(eye)
    upstairs.tick(now, eye)
    smoke.tick(now, eye)
    evidence.tick(now, eye)
    casework.tick(now, eye)
    const elapsed = now - rang
    cap.visible = eye.z > 18 && eye.x < 42
    const spring =
      elapsed < 0 || elapsed > 0.46
        ? 0
        : Math.sin(Math.min(1, elapsed / 0.168) * Math.PI) * 0.014 +
          0.005 * Math.sin(elapsed * 97) * Math.exp(-9 * elapsed)
    cap.position.y = COUNTER[1] - spring
    spider.visible = cushion.visible = eye.y < 3.2 && eye.z > -12 && eye.z < 24 && eye.x < 32
    const moon = eye.x > 21 && eye.x < 36.4 && eye.z < -30.5
    reader.screen.visible = !moon && eye.x > 36 && eye.z < -30
    const frame = reader.state().current,
      trigger = reader.monitor().since
    // The deck stays loaded while the A/V switch selects CAM 07. Stop
    // the counter on that input and rewind on return to the leader.
    if (frame < 0) {
      loaded = tapeStart = playPressed = -1
    } else {
      if (loaded < 0) loaded = trigger
      if (frame === 0 || frame === 8) {
        tapeStart = trigger
        if (frame === 8) loaded = trigger
      }
      if (frame !== 7) playPressed = trigger
    }
    const clock = (frame === 7 ? trigger : now) - tapeStart - 0.38
    transport.value.set(tapeStart < 0 ? 0 : Math.max(0, clock), frame)
    const pull = loaded < 0 ? 0 : T.MathUtils.smootherstep(now - loaded, 0.058, 0.623)
    tape.visible = reader.screen.visible && pull < 1 && frame !== 8
    tape.position.z = READER[2] + 0.355 - 0.083 * pull
    reel17.visible = reader.screen.visible && frame === 8 && pull < 1
    reel17.position.copy(tape.position)
    keycap.visible = reader.screen.visible
    keycap.position.z =
      READER[2] + 0.345 - 0.007 * Math.max(0, 1 - Math.abs((now - playPressed - 0.093) * 9.6))
    key.visible = shutter.visible = lever.visible = !moon && eye.z < 7
    occlusion.update(eye)
    for (const obj of sections) {
      const b = obj.geometry.boundingBox!
      const midnight = obj.userData.moonPool
      obj.visible =
        midnight === moon &&
        visibleThroughDeck(b, eye) &&
        throughCourt(b, eye, obj.userData.court) &&
        b.distanceToPoint(eye) < 76 &&
        ((eye.y > 3.49 && b.max.z > -29 && b.max.x > 9 && b.distanceToPoint(eye) < 30) ||
          (!occlusion.hidden(b) && !behindWall(plan, b, eye)))
    }
    vapor.visible =
      eye.y < 3.46 && u.steam.value > 0.001 && eye.x > 32 && eye.x < 56.7 && eye.z < 26.16 && eye.z > 5.16
    wheel.visible = eye.y < 3.46 && eye.x > 26 && eye.z > 1 && eye.z < 30
    starter.update(u.plantState.value.x, u.plantState.value.z > 0.5, now, eye)
    reach.update(now, eye)
    localHand.visible = wheel.visible
    for (const hand of hands) hand.visible = wheel.visible
    if (wheel.visible) {
      const line = u.steam.value,
        rate = u.plantState.value.x,
        vibration = line * 0.015 * Math.sin(now * 18.3)
      // The check valve holds 30 psi of static head after the pump
      // coasts down from 50 psi. This gauge measures water, not steam.
      localHand.rotation.z =
        1.936 - ((30 + 20 * rate * rate) * 4.208) / 160 + 0.0053 * rate * Math.sin(23.21 * now)
      hands[0].rotation.z = 1.936 - line * 2.63 + vibration
      hands[1].rotation.z = 1.749 - rate * 1.518 + 0.011 * rate * Math.sin(now * 17.82)
      hands[2].rotation.z = -1.074 + 0.009 * Math.sin(now * 21.34)
    }
  }
  function control(
    floor: number,
    door: number,
    steam: number,
    valve: number,
    candles: number,
    phase = 'closed',
    age = 0
  ) {
    const inMotion = phase === 'travel' || phase === 'arrival'
    const progress =
      phase === 'travel'
        ? Math.min(0.5, age / 2.82)
        : phase === 'arrival'
          ? Math.max(0, 0.5 - age / 2.854)
          : 0
    liftSignal.value.set(
      floor === LOBBY ? 5 * (1 - progress) : 5 * progress,
      phase === 'opening' ? 1 : 0,
      inMotion || phase === 'closing' ? 1 : 0
    )
    for (const { mesh, z, sign } of leaves) {
      mesh.position.z = z + sign * (0.432 + (z === floor ? door * 0.911 : 0))
    }
    wheel.rotation.z = valve * 5.815
    u.steam.value = steam
    u.candle.value = candles
  }
  const cast = makeCast(studio, group, u.contacts.value, u.slipstream.value)
  function emergency(amount: number, progress: number) {
    u.emergency.value = amount
    u.corridor.value = progress
  }
  function windowShade(offset: number, y: number, density: number, age = 3.4) {
    u.warden.value.set(offset, y, density, age)
  }
  return {
    group,
    tick,
    chime,
    reach,
    evidence,
    casework,
    parts: { tape, keycap, cap, lever, key, hands, localHand, plumes: smoke.plumes },
    sections: [...sections, ...upstairs.sections],
    relay: upstairs.relay,
    contact,
    studio,
    wheel,
    leaves,
    rollSeat,
    plant,
    control,
    cast,
    emergency,
    windowShade,
    reader,
    archive,
  }
}
