import { type Plan, type AABB } from './plan'
import { LOBBY, MOON } from './annex'
import { drawMall, hitMall, mallMapX, mallMapY } from './galleria/map'
import { inMall } from './galleria/plan'
import { reel } from './cast'
import type { Walker } from './simulation'
import { fieldTranslations } from './subtitles'
import { upperLabels, notes, servicePlan } from './floorplan'
import { ramp } from './levels'
import { leg } from './walksheet'
import { dossier } from './docket'
import { destination, evidenceLabels, type NightShift, type Capture } from './handoff'

type Landing = [number, number, string, string, number]
const stops: Landing[] = [
  [-0.39, 0.49, '03', '日光大厅', 0],
  [-3.46, -21.59, '02', '天井池', 1],
  [15.36, 8.31, '0', '办公区入口', 2],
  [-3.56, 20.4, '04', '更衣室', 3],
  [26.46, -3.06, '0', '长廊', 4],
  [-3.5, -42.7, '01', '高台', 5],
  [13.24, -43.845, '0', '浸水办公区', 6],
  [47.11, -12.24, 'B1', '停车层', 7],
  [44.27, 15.73, '2', '管道间', 8],
  [16.09, 28, '5', '客房', 9],
  [27.38, 35.28, '5', '大堂', 10],
  [-0.53, 35.48, 'FUN', '宴会厅', 11],
  [58.61, 18.69, '!', '疏散长廊', 12],
  [26.95, -43.36, '00', '月池', 13],
  [15.38, 35.3, '188', '中庭', 14],
  [43.11, 35.3, '05', '楼梯', 15],
  [47.16, -31.991, '06', '停电通道', 16],
  [48.36, -45.47, 'END', '资料室', 17],
  [55.92, -22.56, 'B1', '装卸坡道', 18],
  [59.13, -8.52, 'M', '商场入口', 32],
]
const indexStops = [4, 7, 8, 10, 11, 1, 28]
const extra = ['滚轮巨人', '潮汐广场', '商场加卷　／　喷泉与二层回廊'] as const
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const key = 'pool03.reel.2'
type Entry = { stamp: string; jpg: string; location?: number }
function locationLabel(entry: Entry, i: number) {
  if (i === reel.length) return '潮汐广场 · 加卷'
  const destination = entry.location ?? indexStops[i]
  return destination === 12
    ? '疏散长廊'
    : destination === 13
      ? '00 号池'
      : destination === 0
        ? '03 号池'
        : destination === 9
          ? '客房走廊'
          : reel[i][1]
}
const two = (n: number) => String(n).padStart(2, '0')
function timecode(seconds: number) {
  return (
    two(Math.floor(seconds / 3600)) +
    ':' +
    two(Math.floor(seconds / 60) % 60) +
    ':' +
    two(Math.floor(seconds) % 60)
  )
}
export function guide(
  plan: Plan,
  walker: Walker,
  view: HTMLCanvasElement,
  visit: (i: number, near?: boolean) => void,
  sync: (e: (Entry | null)[]) => void,
  handoff: NightShift
) {
  const dialog = get<HTMLDialogElement>('journal'),
    map = get<HTMLCanvasElement>('blueprint')
  const tape = get('tape'),
    plate = get('plan-view'),
    slots = get('slots')
  const ix = get('entries'),
    counter = get('mark'),
    frame = get('print'),
    full = get<HTMLImageElement>('still')
  const entries: (Entry | null)[] = Array.from({ length: reel.length }, () => null)
  let supplement: Entry | null = null
  let secret = false,
    count = 0,
    active = -1,
    rest = 0,
    lastMessage = -10
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    if (data.version === 2 && Array.isArray(data.entries)) {
      for (let i = 0; i < entries.length; i++) {
        const e = data.entries[i]
        if (
          typeof e?.stamp === 'string' &&
          /^\d\d:\d\d:\d\d$/.test(e.stamp) &&
          typeof e.jpg === 'string' &&
          e.jpg.startsWith('data:image/jpeg;base64,')
        )
          entries[i] = {
            stamp: e.stamp,
            jpg: e.jpg,
            location: [indexStops[i], 12, 13, 0, 9].includes(e.location) ? e.location : indexStops[i],
          }
      }
      const more = data.supplement
      if (
        typeof more?.stamp === 'string' &&
        /^\d\d:\d\d:\d\d$/.test(more.stamp) &&
        typeof more.jpg === 'string' &&
        more.jpg.startsWith('data:image/jpeg;base64,')
      )
        supplement = { jpg: more.jpg, stamp: more.stamp, location: 28 }
      secret = !!data.secret
    }
  } catch {}
  function stats() {
    sync(entries)
    count = entries.filter(Boolean).length
    ix.textContent = count + ' / ' + entries.length
    get('tape-count').textContent = '　' + ix.textContent
    get('erase').hidden = !count && !supplement
    get('sheet').hidden = count < entries.length
    const jump = get<HTMLSelectElement>('jump')
    if (secret && !jump.querySelector('[value="13"]')) jump.add(new Option('00 · 月池', '13'))
  }
  function store() {
    try {
      localStorage.setItem(key, JSON.stringify({ version: 2, secret, entries, supplement }))
    } catch {
      get('storage').textContent = '当前浏览器仅能在本次漫游中保留索引。'
    }
    stats()
  }
  stats()
  function record(subject: number, seconds: number, dt: number, zoom: number, moon: boolean) {
    if (moon && !secret) {
      secret = true
      store()
    }
    if (seconds - lastMessage > 2.34) counter.hidden = true
    if (subject < 0 || entries[subject] || (subject === reel.length && supplement)) {
      rest = Math.max(0, rest - dt * 2.6)
      if (rest === 0) active = -1
      return
    }
    if (active !== subject) {
      rest = 0
      active = subject
    }
    rest += dt * Math.min(1.9, zoom)
    if (rest < 1.23 || !view.width || !view.height) return
    // Capture only this game's colour buffer. Nothing is read from a webcam,
    // microphone, screen or network. A still is taken once per subject.
    const paper = document.createElement('canvas')
    paper.width = 544
    paper.height = Math.min(724, Math.max(232, Math.round((paper.width * view.height) / view.width)))
    const g = paper.getContext('2d')
    if (!g) return
    g.drawImage(view, 0, 0, paper.width, paper.height)
    const jpg = paper.toDataURL('image/jpeg', 0.873)
    if (!jpg.startsWith('data:image/jpeg;')) return
    const { zone } = walker.position()
    const location =
      zone === '疏散长廊'
        ? 12
        : zone === '00 号池'
          ? 13
          : zone === '03 号池'
            ? 0
            : zone === '旅馆客房层'
              ? 9
              : indexStops[subject]
    const capture = { stamp: timecode(seconds), jpg, location }
    if (subject === reel.length) supplement = capture
    else entries[subject] = capture
    rest = 0
    store()
    lastMessage = seconds
    counter.textContent =
      subject === reel.length
        ? 'TIDELINE   /   01'
        : count === entries.length
          ? 'END SEARCH  06/06'
          : 'INDEX  0' + (subject + 1) + '   ' + two(count) + '/06'
    counter.hidden = document.body.dataset.hints !== 'full'
  }
  const folder = get('file-view')
  const close = () => {
    if (dialog.open) dialog.close()
  }
  const leaveFor = (i: number) => {
    close()
    visit(i)
  }
  const near = () => {
    const g = destination(handoff.current())
    if (g) {
      close()
      visit(g.stop, true)
    }
  }
  const layFile = dossier(
    handoff,
    () => choose(true),
    near,
    (e: Capture, n: number) => {
      const words = get('still-zh')
      words.textContent = e.site === 'PA' ? fieldTranslations[n] || '' : ''
      words.hidden = !words.textContent
      full.src = e.jpg
      full.alt = evidenceLabels[n]
      const file = get<HTMLAnchorElement>('save-index')
      file.href = e.jpg
      file.download = 'POOL-03-017-' + two(n) + '.jpg'
      get('caption').textContent = '交班单　' + evidenceLabels[n] + '  /  ' + e.stamp
      get('back-list').textContent = '返回交班单'
      frame.hidden = false
      folder.hidden = true
      dialog.scrollTop = 0
    }
  )
  function layoutTape() {
    slots.replaceChildren()
    const pages = supplement ? [...reel, extra] : reel
    pages.forEach(([name, place, hint], i) => {
      const entry = i === reel.length ? supplement : entries[i]
      const unit = document.createElement('article')
      const photo = document.createElement('button')
      photo.className = 'thumbnail'
      const mark = document.createElement('span')
      mark.textContent = entry ? entry.stamp : '– –  /  0' + (i + 1)
      if (entry) {
        const img = new Image()
        img.src = entry.jpg
        img.alt = name
        photo.append(img)
        photo.onclick = () => {
          get('still-zh').hidden = true
          get('still-zh').textContent = ''
          full.src = entry.jpg
          full.alt = name
          const file = get<HTMLAnchorElement>('save-index')
          file.href = entry.jpg
          file.download = 'POOL-03-' + two(i + 1) + '-' + name + '.jpg'
          get('caption').textContent = '0' + (i + 1) + '　' + name + '  /  ' + entry.stamp
          frame.hidden = false
          tape.hidden = true
          dialog.scrollTop = 0
        }
        unit.classList.add('exposed')
      } else {
        photo.setAttribute('aria-label', '前往' + place)
        photo.onclick = () => leaveFor(indexStops[i])
      }
      photo.append(mark)
      const head = document.createElement('h3')
      head.textContent = entry ? name : place
      const detail = document.createElement('p')
      detail.textContent = entry ? locationLabel(entry, i) : hint
      const move = document.createElement('button')
      move.className = 'scene-link'
      move.textContent = '前往现场'
      move.onclick = () => leaveFor(entry?.location ?? indexStops[i])
      unit.append(photo, head, detail, move)
      slots.append(unit)
    })
  }
  const zones: [AABB, string][] = [
    [[-10, 20.48, -53.56, -30.32], '#1b4855'],
    [[-10, 3.51, -30.32, -9.25], '#1b4855'],
    [[-10, 10.25, -9.25, 26.16], '#1b4855'],
    [[3.51, 31.96, -30.28, -9.25], '#55492e'],
    [[10.25, 31.96, -9.25, 26.16], '#55492e'],
    [[36.91, 62.12, -55.96, -37.17], '#584139'],
    [[36.91, 62.12, -37.17, -30.16], '#162222'],
    [[31.96, 62.12, -30, 5.16], '#273a3b'],
    [[31.96, 56.76, 5.16, 26.16], '#4a382d'],
    [[56.74, 60.34, 5.16, 44.32], '#643230'],
    [[50.26, 56.74, 26.32, 29.68], '#643230'],
    [[50.26, 56.74, 40.94, 44.32], '#643230'],
    [[-10, 9.62, 26.16, 44.32], '#55363e'],
    [[9.62, 50.26, 26.16, 44.32], '#453633'],
  ]
  const context = map.getContext('2d')!
  let zoom = 12,
    ox = 146,
    oz = 697,
    deck = 0
  const decks = Array.from(get('deck-tabs').querySelectorAll('button'))
  const onPlan = () => {
    const p = walker.position()
    return inMall(p.x) ? 3 : p.deck
  }
  const marks = () => (deck === 3 ? [] : deck ? upperLabels[deck] : stops)
  function level(i: number) {
    deck = i
    ;[zoom, ox, oz] = [
      [12, 146, 697],
      [18, -380, 485],
      [21, -147, 68],
      [10.5, 0, 0],
    ][deck]
    decks.forEach((button, index) => button.setAttribute('aria-pressed', String(deck === index)))
    get('upstairs').hidden = !deck || deck === 3
    get('mall-notes').hidden = deck !== 3
    get('ground-notes').hidden = !!deck
    magnify(false)
    layoutPlan()
  }
  decks.forEach((button, i) => (button.onclick = () => level(i)))
  const ux = (x: number) => (deck === 3 ? mallMapX(x) : ox + zoom * x),
    uz = (z: number) => (deck === 3 ? mallMapY(z, walker.position().deck) : oz + zoom * z)
  function layoutPlan() {
    const g = context
    const showRoute = deck === 0 && trace.getAttribute('aria-pressed') === 'true'
    g.fillStyle = '#0a1519'
    g.fillRect(0, 0, map.width, map.height)
    g.fillStyle = '#32464c'
    for (let z = 12; z < map.height; z += 24)
      for (let x = 12; x < map.width; x += 24) g.fillRect(x, z, 1.6, 1.6)
    function box([a, b, c, d]: AABB, fill: string) {
      g.fillStyle = fill
      g.fillRect(ux(a), uz(c), Math.max(1.9, (b - a) * zoom), Math.max(1.9, (d - c) * zoom))
    }
    if (deck === 3) drawMall(g)
    else if (deck) {
      servicePlan(deck, box, ['#354c49', '#324f5b', '#675135', '#b5c3bd', '#aa9873', '#152427'])
      g.fillStyle = '#9db6b1'
      g.font = '500 22px monospace'
      g.textAlign = 'left'
      g.textBaseline = 'alphabetic'
      g.fillText(deck === 1 ? '06    EXCHANGE' : '07    CATWALK', 63, 107)
      g.fillText('+' + (4.08 * deck).toFixed(2) + ' m', 63, 148)
      g.fillRect(63, 190, 5 * zoom, 2.4)
      for (let i = 0; i <= 5; i++) g.fillRect(63 + i * zoom, 181, 2.4, 10)
      g.fillText('5 m', 76 + 5 * zoom, 192)
      g.textAlign = 'center'
      for (const [x, z, label] of notes[deck]) {
        g.fillStyle = '#0a171bdd'
        const w = g.measureText(label).width + 14
        g.fillRect(ux(x) - w * 0.5, uz(z) - 19, w, 30)
        g.fillStyle = '#e7c480'
        g.fillText(label, ux(x), uz(z) + 4)
      }
    } else {
      for (const [area, c] of zones) box(area, c)
      box(ramp, '#775a39')
      if (secret) {
        box([21.34, 32.68, -55.96, -30.68], '#1c354b')
        box([32.62, 35.64, MOON - 1.36, MOON + 1.36], '#8d6c24')
      }
      for (const a of plan.water) if (a[0] < 21 || secret) box(a, '#286370')
      for (const a of plan.walls) {
        if (!secret && a[0] > 20.9 && a[0] < 36.5 && a[2] < -30.4) continue
        box(a, Math.min(a[1] - a[0], a[3] - a[2]) < 1.42 ? '#98aaa7' : '#0b1417')
      }
      for (const [a, b, c, d] of plan.steps) {
        if (a > 39.2 && b < 47.01 && Math.abs(d - c - 0.44) < 0.02) box([a, b, c, c + 0.065], '#ad9168')
      }
      box([32.62, 35.64, LOBBY - 1.36, LOBBY + 1.36], '#deb967')
      for (const o of plan.sets)
        if (o.kind === 'guestDoor') {
          const x = o.p[0],
            z = o.p[2]
          box([x - 0.648, x + 0.648, z - 0.14, z + 0.14], '#c38b67')
        }
    }
    if (showRoute) {
      const route = leg(handoff.current())
      if (route) {
        g.save()
        g.beginPath()
        route.forEach(([x, z], i) => (i ? g.lineTo(ux(x), uz(z)) : g.moveTo(ux(x), uz(z))))
        g.lineJoin = 'round'
        g.lineCap = 'round'
        g.lineWidth = 7
        g.strokeStyle = '#141e1bba'
        g.stroke()
        g.lineWidth = 4
        g.strokeStyle = '#ffde88'
        g.setLineDash([7, 7])
        g.stroke()
        g.restore()
      }
    }
    for (const [x, z, , title, i] of marks()) {
      if (
        showRoute &&
        leg(handoff.current())?.some(([px, pz]) => Math.abs(px - x) < 3.2 && Math.abs(pz - z) < 1.7)
      )
        continue
      if (i === 13 && !secret) continue
      g.font = 'bold 25px system-ui,sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const w = Math.min(129, g.measureText(title).width + 32),
        cx = Math.min(854, ux(x))
      g.fillStyle = '#0a1319ea'
      g.fillRect(cx - w * 0.5, uz(z) - 18, w, 36)
      g.fillStyle = i === 13 ? '#f2cc84' : '#eeede5'
      g.fillText(title, cx, uz(z) + 0.8, w - 11)
    }
    g.font = 'bold 19px system-ui'
    g.textAlign = 'left'
    if (!deck)
      for (const [x, z, label] of [
        [46.39, -50.328, '带'],
        [39.37, 18.74, '阀'],
        [22.29, 35.39, '铃'],
        [33.12, 34.78, '梯'],
        [-1.65, 38.1, '烛'],
      ] as const) {
        g.fillStyle = '#ffcc86'
        g.fillText(label, ux(x), uz(z))
      }
    const d = deck ? null : destination(handoff.current())
    get('plan-clue').hidden = !d
    if (d) {
      get('plan-place').textContent = d.name
      get('plan-route').textContent = d.route
      const x = ux(d.x),
        z = uz(d.z)
      g.save()
      g.translate(x, z)
      g.beginPath()
      g.arc(0, 0, 16, 0, Math.PI * 2)
      g.lineWidth = 9
      g.strokeStyle = '#09150fd9'
      g.stroke()
      g.lineWidth = 4
      g.strokeStyle = '#ffd379'
      g.stroke()
      g.beginPath()
      g.arc(0, 0, 5, 0, Math.PI * 2)
      g.fillStyle = '#ffdc84'
      g.fill()
      g.restore()
    }
    const p = walker.position()
    get('here').textContent = p.zone
    get('map-key').textContent =
      onPlan() === deck
        ? '红色箭头表示你的位置和方向。放大后可拖动地图。'
        : '你在' + ['下层总图', '06 层', '07 层', '潮汐广场'][onPlan()] + '。切回该图可查看拍摄位置。'
    if (onPlan() !== deck) return
    g.save()
    g.translate(ux(p.x), uz(p.z))
    g.rotate(-p.yaw)
    g.beginPath()
    g.moveTo(-6, 0)
    g.lineTo(-28, -52)
    g.lineTo(28, -52)
    g.lineTo(6, 0)
    g.fillStyle = '#ff684657'
    g.fill()
    g.beginPath()
    g.moveTo(0, -19)
    g.lineTo(12, 12)
    g.lineTo(0, 7)
    g.lineTo(-12, 12)
    g.closePath()
    g.lineWidth = 3
    g.strokeStyle = '#fff6e7'
    g.fillStyle = '#ff3c31'
    g.fill()
    g.stroke()
    g.restore()
  }
  const pane = get('map-window'),
    toggle = get<HTMLButtonElement>('scale-map')
  let scaled = false,
    originX = 0,
    originY = 0,
    dragged = false,
    mouse = false
  function magnify(enlarge: boolean) {
    scaled = enlarge
    if (!enlarge) mouse = false
    toggle.textContent = enlarge ? '－ 全图' : '＋ 放大'
    toggle.setAttribute('aria-pressed', String(enlarge))
    pane.classList.toggle('detail', enlarge)
    const p = walker.position()
    pane.scrollLeft = enlarge
      ? ((deck === onPlan() ? ux(p.x) : map.width * 0.5) * map.clientWidth) / map.width -
        pane.clientWidth * 0.5
      : 0
    pane.scrollTop = enlarge
      ? ((deck === onPlan() ? uz(p.z) : map.height * 0.5) * map.clientHeight) / map.height -
        pane.clientHeight * 0.5
      : 0
  }
  const trace = get('plan-route-line')
  trace.onclick = () => {
    const active = trace.getAttribute('aria-pressed') !== 'true'
    trace.setAttribute('aria-pressed', String(active))
    trace.textContent = active ? '收起步行路线' : '标出步行路线'
    layoutPlan()
  }
  toggle.onclick = () => magnify(!scaled)
  map.onpointerdown = (e) => {
    mouse = e.pointerType === 'mouse' && scaled && e.button === 0
    dragged = false
    originX = e.clientX
    originY = e.clientY
    if (mouse) map.setPointerCapture(e.pointerId)
  }
  map.onpointermove = (e) => {
    if (!mouse) return
    const dx = originX - e.clientX,
      dy = originY - e.clientY
    if (Math.hypot(dx, dy) > 4) dragged = true
    if (dragged) {
      pane.scrollLeft += dx
      pane.scrollTop += dy
      originX = e.clientX
      originY = e.clientY
    }
  }
  map.onpointerup =
    map.onpointercancel =
    map.onlostpointercapture =
      () => {
        mouse = false
      }
  map.onclick = (e) => {
    if (dragged) return
    const b = map.getBoundingClientRect(),
      x = ((e.clientX - b.left) * map.width) / b.width,
      z = ((e.clientY - b.top) * map.height) / b.height
    if (deck === 3) {
      const jump = hitMall(x, z)
      if (jump !== undefined) leaveFor(jump)
      return
    }
    const d = destination(handoff.current())
    if (!deck && d && Math.hypot(x - ux(d.x), z - uz(d.z)) < 22) {
      near()
      return
    }
    const match = marks().find(
      ([px, pz, , , i]) =>
        (i !== 13 || secret) && Math.abs(x - Math.min(854, ux(px))) < 63 && Math.abs(z - uz(pz)) < 24
    )
    if (match) leaveFor(match[4])
  }
  let inFile = false
  function choose(blueprint: boolean, casebook = false) {
    inFile = casebook
    folder.hidden = !casebook
    get('case-tab').setAttribute('aria-pressed', String(inFile))
    get('back-list').textContent = '返回索引'
    frame.hidden = true
    plate.hidden = !blueprint
    tape.hidden = blueprint || casebook
    get('map-tab').setAttribute('aria-pressed', String(blueprint))
    get('index-label').setAttribute('aria-pressed', String(!blueprint && !casebook))
    if (blueprint) {
      level(onPlan())
    } else if (casebook) layFile()
    else layoutTape()
    dialog.scrollTop = 0
  }
  function open(blueprint = false, casebook = false) {
    choose(blueprint, casebook)
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }
  get('open-guide').onclick = () => open(false)
  get('map-link').onclick = () => open(true)
  get('case-link').onclick = () => open(false, true)
  get('case-tab').onclick = () => choose(false, true)
  get('index-label').onclick = () => choose(false)
  get('map-tab').onclick = () => choose(true)
  get('back-list').onclick = () => choose(false, inFile)
  get('close-guide').onclick = close
  dialog.addEventListener('cancel', (e) => {
    if (!frame.hidden) {
      e.preventDefault()
      choose(false, inFile)
    }
  })
  dialog.addEventListener('click', (e) => {
    const b = dialog.getBoundingClientRect()
    if (
      e.target === dialog &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      close()
  })
  const sheet = get<HTMLButtonElement>('sheet')
  sheet.onclick = async () => {
    if (entries.some((e) => !e)) return
    sheet.disabled = true
    try {
      const jpg = await printReel(entries.slice() as Entry[])
      const link = document.createElement('a')
      link.download = 'POOL-03-INDEX-19980718.jpg'
      link.href = jpg
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch {
      get('storage').textContent = '无法合成照片。仍可点选单张保存。'
    } finally {
      sheet.disabled = false
    }
  }
  get('erase').onclick = () => {
    if (!confirm('要删除这台设备上保存的实体画面吗？已发现的月池仍可前往。')) return
    entries.fill(null)
    supplement = null
    store()
    layoutTape()
  }
  return { open, record, close, report: () => ({ count, secret, frames: entries.map((e) => e?.stamp) }) }
}

// Print the six local exposures at their original horizontal resolution.
async function printReel(entries: Entry[]) {
  const paper = document.createElement('canvas')
  paper.width = 1240
  paper.height = 1754
  const g = paper.getContext('2d')!
  const ink = '#182328',
    key = '#b23d27',
    dim = '#4a595a',
    white = '#f4f2e9'
  const mono = '"SFMono-Regular",Menlo,Consolas,monospace',
    sans = '"PingFang SC","Microsoft Yahei",sans-serif'
  function label(text: string, x: number, y: number, font: string, color = ink, right = false) {
    g.fillStyle = color
    g.font = font
    g.textAlign = right ? 'right' : 'left'
    g.fillText(text, x, y)
  }
  function rect(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  rect(0, 0, paper.width, paper.height, white)
  rect(61, 54, 12, 62, key)
  label('03 号池', 98, 106, '700 56px ' + sans)
  label('闭馆以后', 354, 104, '500 29px ' + sans)
  label('MINI DV     /     06 EXPOSURES', 1180, 76, 'bold 22px ' + mono, ink, true)
  label('1998. 7.18', 1180, 113, '24px ' + mono, dim, true)
  rect(61, 145, 1118, 3, ink)
  const photos = await Promise.all(
    entries.map(async (e) => {
      const p = new Image()
      p.src = e.jpg
      await p.decode()
      return p
    })
  )
  entries.forEach((entry, i) => {
    const x = 61 + (i % 2) * 574,
      y = 180 + Math.floor(i / 2) * 483
    const p = photos[i],
      scale = Math.min(544 / p.width, 408 / p.height)
    rect(x, y, 544, 408, '#091013')
    const w = Math.round(p.width * scale),
      h = Math.round(p.height * scale)
    g.drawImage(p, x + Math.floor((544 - w) / 2), y + Math.floor((408 - h) / 2), w, h)
    label(two(i + 1), x, y + 444, 'bold 25px ' + mono, key)
    label(reel[i][0], x + 51, y + 443, 'bold 24px ' + sans)
    label(locationLabel(entry, i), x + 161, y + 442, '20px ' + sans, dim)
    label(entry.stamp, x + 543, y + 443, 'bold 21px ' + mono, ink, true)
  })
  rect(61, 1645, 1118, 2, ink)
  label('POOL 03    /    AFTER HOURS', 61, 1701, 'bold 23px ' + mono, ink)
  label('END SEARCH   ■', 1179, 1701, 'bold 22px ' + mono, dim, true)
  return paper.toDataURL('image/jpeg', 0.96)
}
