import * as T from 'three'
import { pane } from './timeoffice'
import { seatAt } from './officeState'
import type { createRenderer } from './render'
import type { afterHours } from './afterhours'
import type { soundStage } from './audio'

// One short last-take buffer. Only pixels from the in-game canvas are
// sampled. Capture no system audio, DOM, webcam, microphone or other tabs.
// WebKit's ephemeral store rejects Blob records even when ordinary
// IndexedDB writes work. Store the exact bytes, recreating a Blob only
// long enough to decode a frame.
type Cell = { t: number; jpeg: ArrayBuffer }
type Roll = { key: string; stamp: number; cells: Cell[] }
type Frame = { t: number; image: HTMLImageElement }
const maxFrames = 60,
  span = 4.84
const finite = Number.isFinite
const two = (v: number) => String(Math.floor(v)).padStart(2, '0')
const stamp = (seconds: number) =>
  two(seconds / 3600) + ':' + two((seconds / 60) % 60) + ':' + two(seconds % 60)

// Keep photographs and story progress independent of the video store.
// Old folders and browsers where IndexedDB is unavailable remain usable.
async function cache(change?: Roll | null): Promise<Roll | null> {
  if (typeof indexedDB === 'undefined') return null
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const q = indexedDB.open('pool03.camera', 1)
    q.onupgradeneeded = () => q.result.createObjectStore('dv')
    q.onerror = () => reject(q.error)
    q.onblocked = () => reject(Error('Camera storage in use'))
    q.onsuccess = () => resolve(q.result)
  })
  try {
    return await new Promise<Roll | null>((resolve, reject) => {
      const tx = db.transaction('dv', change === undefined ? 'readonly' : 'readwrite')
      const table = tx.objectStore('dv')
      const query =
        change === undefined
          ? table.get('last')
          : change === null
            ? table.delete('last')
            : table.put(change, 'last')
      tx.oncomplete = () => resolve(change === undefined ? query.result : null)
      tx.onabort = () => reject(tx.error)
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
async function develop(cell: Cell): Promise<Frame> {
  if (
    !finite(cell.t) ||
    cell.t < 0 ||
    cell.t > span + 0.2 ||
    !(cell.jpeg instanceof ArrayBuffer) ||
    cell.jpeg.byteLength > 262144
  )
    throw Error('Invalid DV frame')
  const image = new Image(),
    url = URL.createObjectURL(new Blob([cell.jpeg], { type: 'image/jpeg' }))
  try {
    image.src = url
    await image.decode()
    if (image.width > 640 || image.height > 480) throw Error('Invalid DV size')
    return { t: cell.t, image }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function retrace(
  engine: Awaited<ReturnType<typeof createRenderer>>,
  estate: ReturnType<typeof afterHours>,
  audio: ReturnType<typeof soundStage>,
  source: HTMLCanvasElement,
  history: { key: string; moved: boolean },
  changed: (id: string) => void
) {
  const { caseGlass, camera, objects } = engine
  const board = new T.Vector3(pane.x, pane.y, pane.z),
    pick = new T.Vector3()
  const paper = document.createElement('canvas')
  const reduced = matchMedia('(pointer: coarse)').matches
  paper.width = reduced ? 384 : 576
  paper.height = paper.width * 0.75
  const negative = paper.getContext('2d', { alpha: false })
  const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
  const leaf = find<HTMLDialogElement>('check-deck'),
    look = find<HTMLButtonElement>('last-look'),
    journal = find<HTMLDialogElement>('journal'),
    run = find<HTMLButtonElement>('roll-check'),
    magnify = find<HTMLButtonElement>('check-detail'),
    counter = find<HTMLInputElement>('frame-check'),
    review = find<HTMLCanvasElement>('check-window')
  const ctx = review.getContext('2d', { alpha: false })
  let time = 0,
    age = -1,
    hold = 0,
    locked = false,
    recorded = false,
    restoring = !!history.key
  let moved = history.moved,
    pending = false,
    generation = 0,
    previous = -1,
    last = -1,
    legible = 0,
    cut = 0
  let film: Frame[] = [],
    waiting: Promise<Cell | null>[] = []
  let clock = 0,
    playback = 0,
    handle = 0,
    persistent = false
  let scale = 1,
    cx = 0.5,
    cy = 0.5,
    dragging = false,
    trackX = 0,
    trackY = 0
  function zoom(value: number) {
    scale = value
    cx = cy = 0.5
    magnify.textContent = scale === 1 ? '局部放大' : '全画幅'
    magnify.setAttribute('aria-pressed', String(scale > 1))
    review.classList.toggle('loupe', scale > 1)
    show(playback)
  }
  function display(g: CanvasRenderingContext2D, t: number) {
    if (!film.length) return false
    let i = film.length - 1
    while (i > 0 && film[i].t > t) i--
    const w = g.canvas.width,
      h = g.canvas.height
    g.save()
    const image = film[i].image
    if (g === ctx && scale > 1) {
      const r = 0.5 / scale
      g.drawImage(
        image,
        (cx - r) * image.width,
        (cy - r) * image.height,
        image.width / scale,
        image.height / scale,
        0,
        0,
        w,
        h
      )
    } else g.drawImage(image, 0, 0, w, h)
    g.font = 'bold ' + Math.floor(w * 0.036) + 'px monospace'
    g.shadowColor = '#000'
    g.shadowBlur = 2
    g.shadowOffsetY = 1
    g.fillStyle = '#ececdf'
    g.fillText('DV IN', w * 0.072, h * 0.135)
    g.fillText('1998. 7.18', w * 0.072, h * 0.9)
    g.textAlign = 'right'
    g.fillText(stamp(time + film[i].t), w * 0.93, h * 0.9)
    g.restore()
    return true
  }
  function show(t: number) {
    if (!film.length || !ctx) return
    playback = Math.max(0, Math.min(span, t))
    display(ctx, playback)
    counter.value = String(Math.round(playback * 1000))
  }
  function pause() {
    if (handle) cancelAnimationFrame(handle)
    handle = 0
    run.textContent = '播放'
  }
  function advance(now: number) {
    if (!journal.open || !leaf.open || find('file-view').hidden || !film.length) {
      pause()
      return
    }
    show((now - clock) / 1000)
    if (playback >= span) pause()
    else handle = requestAnimationFrame(advance)
  }
  function start() {
    if (handle || !film.length) return
    if (playback >= span - 0.04) show(0)
    clock = performance.now() - playback * 1000
    handle = requestAnimationFrame(advance)
    run.textContent = '暂停'
  }
  const toggle = () => (handle ? pause() : start())
  run.onclick = toggle
  magnify.onclick = () => zoom(scale === 1 ? 2.5 : 1)
  review.onclick = () => {
    if (scale === 1) toggle()
  }
  review.onpointerdown = (e) => {
    if (scale === 1) return
    dragging = true
    trackX = e.clientX
    trackY = e.clientY
    review.setPointerCapture(e.pointerId)
  }
  review.onpointermove = (e) => {
    if (!dragging || scale === 1) return
    const r = 0.5 / scale
    cx = T.MathUtils.clamp(cx - (e.clientX - trackX) / (scale * review.clientWidth), r, 1 - r)
    cy = T.MathUtils.clamp(cy - (e.clientY - trackY) / (scale * review.clientHeight), r, 1 - r)
    trackX = e.clientX
    trackY = e.clientY
    show(playback)
  }
  review.onlostpointercapture =
    review.onpointercancel =
    review.onpointerup =
      () => {
        dragging = false
      }
  counter.max = String(Math.round(span * 1000))
  counter.oninput = () => {
    pause()
    show(Number(counter.value) / 1000)
  }
  function step(dir: number) {
    pause()
    const target =
      dir > 0
        ? film.find((f) => f.t > playback + 0.001)
        : film
            .slice()
            .reverse()
            .find((f) => f.t < playback - 0.001)
    if (target) show(target.t)
  }
  find('prev-check').onclick = () => step(-1)
  find('next-check').onclick = () => step(1)
  look.onclick = () => {
    if (!film.length) return
    leaf.showModal()
    start()
  }
  find('close-check').onclick = () => leaf.close()
  leaf.onclose = pause
  leaf.onkeydown = (e) => {
    e.stopPropagation()
    if (e.code === 'KeyJ') {
      e.preventDefault()
      leaf.close()
    }
    if (e.code === 'Space') {
      e.preventDefault()
      toggle()
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault()
      step(e.code === 'ArrowLeft' ? -1 : 1)
    }
  }
  journal.addEventListener('close', () => {
    pause()
    if (leaf.open) leaf.close()
  })
  async function load(roll: Roll, serial: number) {
    if (
      !Array.isArray(roll.cells) ||
      roll.cells.length < 5 ||
      roll.cells.length > maxFrames ||
      !finite(roll.stamp) ||
      roll.stamp < 0
    )
      throw Error('Invalid DV roll')
    const cells = await Promise.all(roll.cells.map(develop))
    if (serial !== generation) return
    film = cells
    recorded = true
    time = roll.stamp
    look.hidden = false
    show(0)
  }
  if (restoring) {
    const id = generation
    cache()
      .then(async (row) => {
        if (row && row.key === history.key && id === generation) {
          await load(row, id)
          if (id === generation) persistent = true
        }
      })
      .catch(() => {})
      .finally(() => {
        if (id === generation) restoring = false
      })
  }
  async function finish() {
    const serial = generation
    const samples = waiting
    waiting = []
    caseGlass.at(-1)
    age = -1
    locked = true
    hold = 0
    if (moved) {
      estate.seat(1)
      history.moved = true
    }
    if (legible < 0.43 || samples.length < 5 || pending || recorded) return
    pending = true
    const stamp = cut
    try {
      const cells = (await Promise.all(samples)).filter((f): f is Cell => !!f)
      if (serial !== generation || cells.length < 5) return
      const roll = { key: Date.now().toString(36), stamp, cells }
      await load(roll, serial)
      if (serial !== generation) return
      try {
        await cache(roll)
        if (serial === generation) {
          persistent = true
          changed(roll.key)
        }
      } catch {
        /* The in-memory copy can still be played in this session. */
      }
    } catch {
      /* A missing exposure must never block the investigation. */
    } finally {
      if (serial === generation) pending = false
    }
  }
  function before(dt: number, seconds: number, free: boolean) {
    const p = camera.position
    if (age < 0 && (restoring || pending || recorded)) return
    if (locked && board.distanceToSquared(p) > 41) locked = false
    const seeing = free && objects.reader.monitor().visitors
    if (age < 0) {
      if (!seeing || locked || p.y > 2.15 || p.x < 16.21 || p.x > 20.68 || p.z < 5.835 || p.z > 7.68) {
        hold = 0
        return
      }
      camera.updateMatrixWorld()
      pick.copy(board).project(camera)
      const steady = pick.z < 1 && pick.z > 0 && Math.abs(pick.x) < 0.65 && Math.abs(pick.y) < 0.484
      hold = steady ? hold + dt : Math.max(0, hold - dt * 2)
      if (hold < 0.36) return
      age = 0
      legible = 0
      cut = Math.max(0, seconds)
      last = previous = -1
    }
    if (!seeing || p.x < 13.55 || p.z < 3.36 || p.z > 10.88 || age > span) {
      void finish()
      return
    }
    if (age >= 0.29 && !moved) {
      moved = true
      const at = seatAt(0.363)
      audio.scuff(at.x, at.z)
    }
    if (moved && !history.moved && age < 2.82) {
      const a = Math.max(0, age - 0.29)
      const s = T.MathUtils.smootherstep(a, 0, 0.794)
      estate.seat(1 - Math.pow(1 - s, 2), -0.113 * Math.sin(10.3 * a) * Math.exp(-3 * a))
    }
    caseGlass.at(age)
    previous = age
    age += dt
  }
  function expose(dt: number) {
    if (age < 0 || previous < 0 || !negative || !source.width || !source.height) return
    if (previous > 0.52 && previous < 4.25 && caseGlass.state().caught) legible += dt
    if (previous - last < 1 / 12 - 0.003 || waiting.length >= maxFrames) return
    const t = (last = previous)
    const s = Math.min(paper.width / source.width, paper.height / source.height)
    const w = source.width * s,
      h = source.height * s
    negative.fillStyle = '#030407'
    negative.fillRect(0, 0, paper.width, paper.height)
    negative.drawImage(source, (paper.width - w) * 0.5, (paper.height - h) * 0.5, w, h)
    waiting.push(
      new Promise<Cell | null>((resolve) => {
        try {
          paper.toBlob(
            (photo) => {
              if (!photo) return resolve(null)
              photo.arrayBuffer().then(
                (jpeg) => resolve({ t, jpeg }),
                () => resolve(null)
              )
            },
            'image/jpeg',
            0.806
          )
        } catch {
          resolve(null)
        }
      })
    )
  }
  function reset() {
    generation++
    locked = recorded = moved = restoring = pending = persistent = history.moved = false
    hold = legible = playback = 0
    age = previous = -1
    caseGlass.at(-1)
    waiting = []
    film = []
    pause()
    if (leaf.open) leaf.close()
    look.hidden = true
    zoom(1)
    ctx?.clearRect(0, 0, review.width, review.height)
    void cache(null).catch(() => {})
  }
  return {
    before,
    expose,
    reset,
    interrupt: () => {
      if (age >= 0) void finish()
    },
    screen: display,
    length: () => (recorded && objects.reader.monitor().visitors ? span : 0),
    status: () => ({
      recorded,
      restoring,
      persistent,
      age,
      moved,
      frames: film.length,
      legible,
      playback,
      scale,
      cx,
      cy,
    }),
  }
}
