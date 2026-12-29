// Executed inside the offline game. Drive the normal look, zoom, X and
// walk inputs. The engine sets the final pose, including breathing and roll.
export async function camera({ width, height, shots, duration, fps, full }) {
  const video = document.createElement('canvas')
  video.width = width
  video.height = height
  const c = video.getContext('2d', { alpha: false, willReadFrequently: true })
  const { walker, engine, shotFrame, audioStage, estate, residents, handoff } = window
  await engine.objects.reader.sync([])
  engine.setVideoMode('tape')
  let heading = 0,
    elevation = 0,
    zoomTarget = 1
  const toZoom = (f) => min(3.25, max(1, Math.tan((66 * PI) / 360) / Math.tan((f * PI) / 360)))
  engine.setQuality(2, 1)
  const eye = engine.renderer.domElement
  console.log(
    'actual capture resolution',
    eye.width,
    eye.height,
    'desired',
    width,
    height,
    'mode',
    window.info?.().quality
  )
  if (eye.width !== width || eye.height !== height) throw Error('viewport mismatch')
  const { cos, sin, min, max, PI } = Math
  const ease = (t, a, b) => {
    const x = min(1, max(0, (t - a) / (b - a)))
    return x * x * (3 - 2 * x)
  }
  const lint = (m, t) => {
    let i = m.findIndex(([time]) => time >= t)
    if (i < 0) return m.at(-1).slice(1)
    if (i === 0) return m[0].slice(1)
    const [a, ...p] = m[i - 1],
      [b, ...q] = m[i],
      y = ease(t, a, b)
    return p.map((x, k) => {
      const u = (t - a) / (b - a)
      const diff = q[k] - x
      const slope = (left, right) => {
        if (left * right <= 0) return 0
        return (2 * left * right) / (left + right)
      }
      const back = m[i - 2],
        next = m[i + 1]
      const d0 = back ? slope((x - back[k + 1]) / (a - back[0]), diff / (b - a)) : (diff / (b - a)) * 0.46
      const d1 = next ? slope(diff / (b - a), (next[k + 1] - q[k]) / (next[0] - b)) : (diff / (b - a)) * 0.29
      return x + diff * y + (b - a) * (d0 * u * (1 - u) * (1 - u) - d1 * u * u * (1 - u)) * 0.86
    })
  }
  let longTime = 0
  const dt = 1 / fps
  const trace = [],
    events = [],
    cues = []
  // Default mode and live reflections. A take can miss a visitor.
  residents.configure(1)
  engine.objects.reader.allowVisitors(true)
  audioStage.scuff = (x, z) => cues.push({ t: longTime, args: ['castor', x, z] })
  audioStage.emit = (...args) => cues.push({ t: longTime, args })
  window.movieData = () => ({ trace, events, fps, duration, cues, clip: handoff.secondLook.status() })
  audioStage.silenceDeck = (unit) => cues.push({ t: longTime, args: ['mute', unit] })
  let instant = 0
  audioStage.step = (e) => events.push({ ...e, t: instant })
  window.renderMovieFrame = (n) => {
    const s = shots.findLast((s) => s.frame <= n)
    longTime = n / fps
    const k = n - s.frame,
      t = k / fps
    const flash = 0
    const still = { forward: 0, right: 0, turn: 0, tilt: 0, fast: false, crouch: false, zoom: false }
    if (k === 0) {
      console.log('Recording', s.label, s.duration + ' s')
      walker.moveTo(...s.start)
      estate.reset()
      residents.reset()
      handoff.interrupt()
      if (s.frame) audioStage.silenceDeck()
      if (s.power) {
        const { hot, fire, running, moved } = estate.report()
        estate.recover(true, true, { steam: hot, flame: fire, pump: running, moved }, estate.meters())
      }
      engine.clearWaves()
      heading = s.start[2]
      elevation = s.start[3]
      zoomTarget = toZoom(s.marks[0][3])
      if (zoomTarget > 1) walker.zoom(Math.log(zoomTarget))
      if (zoomTarget > 1) for (let i = 0; i < 140; i++) walker.step(1 / 120, still)
    }
    const [a, b, r, l] = s.ramp
    const substeps = 120 / fps
    for (let j = 0; j < substeps; j++) {
      const tm = t + j / 120
      instant = longTime + j / 120
      const [yaw, pitch, fov] = lint(s.marks, tm)
      const rad = 0.00204 / Math.pow(walker.zoomLevel(), 0.91)
      walker.look((heading - yaw) / rad, (elevation - pitch) / rad)
      heading = yaw
      elevation = pitch
      const goal = toZoom(fov)
      if (Math.abs(goal - zoomTarget) > 0.0012) {
        walker.zoom(Math.log(goal / zoomTarget))
        zoomTarget = goal
      }
      const speed = s.speed * ease(tm, a, b) * (1 - ease(tm, r, l))
      const current = walker.position().yaw
      const delta = s.drive - current
      const forward = speed * cos(delta),
        right = (-speed * sin(delta)) / 0.89
      walker.step(1 / 120, { ...still, forward, right })
      const clock = longTime + j / 120
      estate.tick(clock, 1 / 120)
      handoff.tick(clock, 1 / 120, clock, speed > 0.09)
      if (s.act?.some((t) => Math.round(t * 120) === k * substeps + j)) {
        console.log('press X', clock.toFixed(2), handoff.label())
        handoff.act()
      }
      residents.tick(clock, 1 / 120, flash, estate.events)
    }
    const p = handoff.view(walker.pose(4 / 3), 4 / 3),
      q = walker.position()
    const arr = [p.x, p.y + estate.offset(), p.z, p.yaw, p.pitch, p.roll, p.fov, q.wet, flash]
    // Settle exposure at a hard cut. Then follow the same ordering as
    // main.ts: expose the real cabinet reflection only after rendering.
    if (!k) shotFrame(arr, longTime, 10)
    engine.camera.position.set(...arr.slice(0, 3))
    engine.camera.rotation.set(arr[4], arr[3], arr[5])
    engine.camera.fov = arr[6]
    engine.camera.updateProjectionMatrix()
    handoff.secondLook.before(dt, longTime, !handoff.framing() && !estate.inTransit())
    shotFrame(arr, longTime, k ? dt : 0)
    handoff.secondLook.expose(dt)
    handoff.expose(dt)
    c.drawImage(eye, 0, 0, width, height)

    trace.push({
      t: longTime,
      speed: estate.report().speed,
      power: estate.report?.()?.power || 0,
      wet: q.wet,
      water: q.water,
      steam: estate.events.steam,
      ride: estate.events.ride,
      x: p.x,
      z: p.z,
      y: q.y,
      deck: q.deck,
      zone: q.zone,
      motor: walker.motor(),
      pitch: p.pitch,
      yaw: p.yaw,
      roll: p.roll,
      fov: p.fov,
    })
    return video.toDataURL('image/jpeg', full ? 1 : 0.928).split(',')[1]
  }
}
