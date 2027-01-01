import { nightAtMall } from './galleria/watch'
import { closingTake, floorTake, garageInView, mallInView, mallShots, JOIN } from './galleria/plan'
import { roofHits } from './galleria/roofLeaks'
import { jetX, jetZ, seep } from './seep'
import { encounters } from './encounters'
import { nightShift } from './handoff'
import { guide } from './guide'
import { signsInView } from './legends'
import { afterHours } from './afterhours'
import { buildPlan } from './plan'
import { levelNames, lower as stairLanding } from './towers'
import { createRenderer, WebGLUnavailable } from './render'
import { TextureLoadError } from './textureRequest'
import { createWalker, shots, clamp, smooth, type Controls, type Pose } from './simulation'
import { soundStage } from './audio'
import { cameraCapture } from './capture'
import { mouseLook } from './mouse'
import { bookmark, clearBookmark, interruptedTake } from './interruption'
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = (id: string) => $<HTMLInputElement>(id)
const select = (id: string) => $<HTMLSelectElement>(id)
const canvas = $<HTMLCanvasElement>('view')
const gauge = $('magnification')
const panel = $<HTMLDialogElement>('panel')
const body = document.body
const lowMemory = new URL(location.href)
lowMemory.searchParams.set('compat', '1')
const compatible = new URLSearchParams(location.search).get('compat') === '1'
const fallback = $<HTMLAnchorElement>('compat')
fallback.href = lowMemory.href
let lost = false
let phase = '准备场景'
let pauseOnLoss: (() => boolean) | undefined
let restoreView: (() => void) | undefined
let lossId = 0
let startupFailed = false
const reload = $<HTMLAnchorElement>('reload')
const curtain = $('boot')
function showStandby() {
  curtain.classList.remove('interrupted', 'failed')
  fallback.hidden = true
  reload.textContent = '重新加载'
  reload.setAttribute('href', '')
}

function fail(e: unknown) {
  startupFailed = true
  ++lossId
  showStandby()
  console.error('Startup', phase, e)
  body.dataset.mode = 'loading'
  $('boot').classList.add('failed')
  fallback.hidden = compatible || e instanceof TextureLoadError || e instanceof WebGLUnavailable
  $('load-text').innerText =
    e instanceof TextureLoadError
      ? '场馆材质下载或解码失败，请检查网络后重新加载。'
      : e instanceof WebGLUnavailable
        ? '浏览器未能创建 WebGL 2 画面。请关闭多余的游戏标签页，检查图形加速设置后重试。'
        : '启动中断（' + phase + '）。请重新加载。'
}
// The graphics context can disappear before the textures finish arriving.
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  if (lost || startupFailed) return
  lost = true
  const id = ++lossId
  body.dataset.mode = 'loading'
  curtain.classList.add('interrupted')
  fallback.hidden = true
  $('load-text').textContent = '画面中断，正在等待浏览器恢复…'
  reload.href = lowMemory.href
  reload.textContent = pauseOnLoss?.() ? '从中断位置重新载入' : '以低显存模式重试'
  window.setTimeout(() => {
    if (lost && id === lossId) {
      $('load-text').textContent = '仍在等待图形设备。可继续等待，或手动重新载入。'
      curtain.classList.add('failed')
    }
  }, 8000)
})
canvas.addEventListener('webglcontextrestored', () => {
  if (!lost || startupFailed) return
  const id = ++lossId
  $('load-text').textContent = '正在恢复画面…'
  // Three resets its GL bookkeeping in its own listener on the same event.
  // Rebuild our render targets on the next frame, after that listener.
  requestAnimationFrame(() => {
    if (!lost || id !== lossId) return
    try {
      lost = false
      showStandby()
      restoreView?.()
    } catch (err) {
      console.error('Graphics recovery', err)
      lost = true
      curtain.classList.add('failed', 'interrupted')
      reload.href = lowMemory.href
      reload.textContent = '以低显存模式重试'
      $('load-text').textContent = '无法恢复画面，请手动重新载入。'
    }
  })
})
async function boot() {
  const params = new URLSearchParams(location.search)
  const testing = params.has('qa')
  // Location links work with the single-file build as well. They do not
  // advance the case or change the default view at the main entrance.
  const feature = [
    { name: 'checks', caption: '办公区　访客铜牌柜', pose: [18.71, 6.437, -1.66, -0.032, 0] },
    { name: 'offices', caption: '办公区　配电风道', pose: [27.22, 11.71, 0.044, -0.062, 0] },
    { name: 'backwater', caption: '01 号池　旧档案柜', pose: [15.313, -34.61, 0.662, -0.191, 0] },
    { name: 'starter', caption: '02 层　回流泵控制柜', pose: [41.076, 19.872, 1.464, -0.521, 0] },
    { name: 'shutter', caption: '06 号库位　卷帘门', pose: [47.16, -28.268, 0.006, -0.071, 0] },
    { name: 'threshold', caption: '05 层　中庭入口', pose: [13.88, 27.14, -2.837, 0.118, 0] },
    { name: 'pbx', caption: '06 层　电话交换机房', pose: [52.17, 7.35, 2.222, -0.175, 1] },
    { name: '704', caption: '07 层　704 设备间', pose: [33.111, 27.613, 2.388, -0.106, 2] },
    { name: 'service', caption: '07 层　188 检修走道', pose: [22.88, 27.921, 2.17, -0.072, 2] },
    { name: 'eaststeps', caption: '01 号池　浸水办公区东梯', pose: [7.404, -40.449, -1.028, -0.107, 0] },
    { name: 'risers', caption: '02 层　管道间', pose: [42.44, 21.99, -0.329, 0.006, 0] },
    { name: 'stairs', caption: '07 层　南梯间', pose: [37.38, 30.82, -1.92, -0.063, 2] },
    { name: 'vents', caption: '办公区　通风口', pose: [21, -4.6, 0, 0.12, 0] },
    { name: '509', caption: '05 层　客房连廊东侧', pose: [15.31, 28.014, -1.36, -0.023, 0] },
    { name: 'hotel', caption: '05 层　客房连廊', pose: [11.21, 28.327, -1.503, -0.044, 0] },
    { name: 'sconce', caption: '501　门旁壁灯', pose: [13.351, 27.048, 0.78, 0.451, 0] },
    { name: '188', caption: '188　采光中庭', pose: [15.312, 30.012, -3.231, 0.064, 0] },
    { name: 'bridge', caption: '07 层　中庭连桥', pose: [18.241, 35.414, 1.555, 0.071, 2] },
    { name: 'mall', caption: '潮汐广场　喷泉大厅', pose: mallShots[0] },
    { name: 'blackout', caption: '潮汐广场　应急照明', pose: mallShots[1] },
    { name: 'giant', caption: '潮汐广场　巡游路线', pose: floorTake.camera },
    { name: 'lastcall', caption: '潮汐广场　收场以后', pose: closingTake.camera },
    { name: 'galleria', caption: '潮汐广场　二层回廊', pose: mallShots[1] },
    { name: 'cinema', caption: '潮汐影院　售票厅', pose: mallShots[2] },
    { name: 'photo', caption: '潮汐广场　冲印店', pose: mallShots[3] },
    { name: 'passage', caption: 'B1　商场联络道', pose: mallShots[4] },
    { name: 'foodcourt', caption: '潮汐广场　美食庭院', pose: mallShots[5] },
    { name: 'arcade', caption: '潮汐广场　游艺厅', pose: mallShots[6] },
    { name: 'records', caption: '潮汐广场　唱片行', pose: mallShots[8] },
    { name: 'department', caption: '潮汐广场　百货部', pose: mallShots[7] },
    { name: 'market', caption: '潮汐广场　地下商街', pose: mallShots[9] },
    { name: 'escalator', caption: '潮汐广场　南扶梯', pose: mallShots[10] },
    { name: 'mannequins', caption: '潮汐广场　西侧展台', pose: mallShots[11] },
  ].find((entry) => entry.name === params.get('scene'))
  let time = 0,
    duration = 0,
    last = 0,
    frame = 0,
    statusTimer = 0,
    introTime = 0,
    zoomUntil = -1,
    zoomValue = 1
  let mode: 'intro' | 'paused' | 'live' = 'intro',
    light = 0,
    lightOn = false,
    muted = false
  // Apply the chosen aspect before WebGL measures the viewfinder for the first time.
  const picture = select('picture')
  const steady = select('steady')
  const hotelStudy =
    feature && ['threshold', '509', 'hotel', 'sconce', '188', 'bridge'].includes(feature.name)
  if (feature) {
    body.dataset.cue = 'locate'
    $('load-text').textContent = '正在定位　' + feature.caption
    if (hotelStudy) picture.add(new Option('酒店白模 · B', 'clay'))
    const view =
      params.get('view') || (['hotel', 'sconce', '188', 'bridge'].includes(feature.name) ? 'clean' : 'tape')
    picture.value = view === 'clay' && hotelStudy ? 'clay' : ['tape', 'dv'].includes(view) ? view : 'clean'
    input('overlay').checked = picture.value === 'tape' || picture.value === 'dv'
  }
  body.dataset.picture = picture.value
  // The hotel material study is temporary. Remember the selected gate,
  // leaving the separately controlled viewfinder overlay alone.
  let previousPicture = picture.value === 'clay' ? 'clean' : picture.value
  let previousHandheld = steady.value === '1' ? '2' : steady.value
  const plan = buildPlan()
  const sound = soundStage(plan)
  const boards = signsInView(plan)
  const subtitleMode = select('subtitles')
  const subtitleBox = $('subtitle'),
    subtitleLine = subtitleBox.querySelector('span')!
  const subtitleKey = 'pool03.subtitles'
  try {
    const saved = localStorage.getItem(subtitleKey)
    if (saved === 'speech' || saved === 'off' || saved === 'all') subtitleMode.value = saved
  } catch {}
  function screenText(words: string) {
    if (words === subtitleLine.textContent) return
    subtitleLine.textContent = words
    subtitleBox.hidden = !words
  }
  subtitleMode.onchange = () => {
    boards.clear()
    screenText('')
    try {
      localStorage.setItem(subtitleKey, subtitleMode.value)
    } catch {}
  }
  const setMode = (m: typeof mode) => {
    if (lost) return
    body.dataset.mode = mode = m
    if (m !== 'live') screenText('')
  }
  function text(note: string) {
    $('status').textContent = note
    $('status').classList.add('up')
    clearTimeout(statusTimer)
    statusTimer = window.setTimeout(() => $('status').classList.remove('up'), 1650)
  }
  const coarse = matchMedia('(pointer: coarse)').matches
  // High FPS does not measure spare GPU memory for a multisampled HDR target.
  const windowsAuto = /Windows NT/i.test(navigator.userAgent)
  body.classList.toggle('coarse', coarse)
  let footCount = 0
  phase = '初始化图形'
  const progress = (done: number, total: number, bytes: number, retrying: boolean) => {
    const page = $('boot')
    if (lost || page.classList.contains('failed')) return
    page.classList.add('measured')
    page.style.setProperty('--loaded', (100 * done) / total + '%')
    $('load-count').textContent = done + ' / ' + total
    phase = done === total ? '构建三维场景' : '载入场馆材质'
    const amount = bytes ? ' · ' + (bytes / 1e6).toFixed(1) + ' MB' : ''
    $('load-text').textContent =
      done === total ? '正在启动摄像机' : (retrying ? '正在重试材质' : '正在载入场馆材质') + amount
  }
  const [engine, walker] = await Promise.all([
    createRenderer(canvas, plan, progress, compatible),
    createWalker(plan, (e) => {
      footCount++
      sound.step(e)
      engine.footprint(e, time)
      if (e.water > 0)
        engine.ripple(
          e.x,
          e.z,
          time,
          Math.min(1.38, (0.91 + 0.091 * e.water) * e.impulse),
          e.velocityX,
          e.velocityZ
        )
    }),
  ])
  const interrupted = interruptedTake()
  const entry = interrupted?.pose ?? feature?.pose ?? shots[0]
  // Both wings can be visible in the passage. Advance both before waiting.
  function prepareView(x: number, z: number, groundFloor: boolean) {
    const poolReady = !garageInView(x, z) || engine.pool.prepare()
    const mallReady = !mallInView(x, z, groundFloor) || engine.mall.prepareEntry()
    if (!poolReady) return '正在准备场馆光照　' + engine.pool.progress()
    if (!mallReady) return '正在准备商场光照　' + engine.mall.programs.progress()
    return ''
  }
  let programs = engine.prepareCamera()
  const loading = $('load-text')
  let step = 0
  let preparedAt = lossId
  // No gameplay or input handlers until every required startup pass is ready.
  for (;;) {
    if (lost || engine.renderer.getContext().isContextLost()) {
      await new Promise<void>((resolve) => {
        restoreView = resolve
      })
      restoreView = undefined
    }
    if (preparedAt !== lossId) {
      engine.restoreGraphics()
      programs = engine.prepareCamera()
      step = 0
      preparedAt = lossId
    }
    const pending = prepareView(entry[0], entry[1], !entry[4])
    const message = programs.next().done ? pending : '正在准备摄像机　' + ++step + ' / 5'
    if (!message && !engine.renderer.getContext().isContextLost()) break
    if (loading.textContent !== message) loading.textContent = message
    await new Promise(requestAnimationFrame)
  }
  phase = '初始化场景'
  const { camera } = engine
  const tidal = nightAtMall(walker, engine.mall, sound, camera)
  const estate = afterHours(walker, engine.objects, sound)
  const residents = encounters(plan, engine.objects, walker, (...args) => sound.emit(...args), engine.ripple)
  const handoff = nightShift(
    walker,
    estate,
    engine,
    (...args) => sound.emit(...args),
    canvas,
    plan,
    sound,
    () => go(0)
  )
  const notebook = guide(
    plan,
    walker,
    canvas,
    (i, near) => {
      go(i, near)
      play()
    },
    engine.objects.reader.sync,
    handoff
  )
  const use = $<HTMLButtonElement>('use')
  use.onclick = () => {
    if (mode === 'live') {
      if (!tidal.act()) handoff.act()
      syncAction()
    }
  }
  const nouns: Record<string, string> = {
    放下唱针: '唱针',
    抬起唱针: '唱针',
    打开看样灯箱: '看样灯箱',
    关闭看样灯箱: '看样灯箱',
    启动放映机: '放映机',
    停止放映: '放映机',
    查看检修牌: '检修牌',
    查看总机纸带: '纸带',
    按响前台铃: '铜铃',
    接听总机电话: '听筒',
    重听电话录音: '听筒',
    翻看值班簿: '值班簿',
    重读值班簿: '值班簿',
    '取出 04 机原带': '退带',
    取下红绳铜牌: '红绳',
    交还原带和铜牌: '移交',
    复看签收回执: '回执',
    对照录像里的钟: '对时',
    回放机内录像: '回放',
    放下寻像器: '■',
    离开电视: '■',
    '拉开 17 号柜': '17 号柜',
    查看柜内: '17 号柜',
    '取出 17 号带': '17 号带',
    升起卷帘门: '卷帘门',
    接通照明: '电闸',
    切断照明: '电闸',
    '查看 06 号机电源': '电源',
    '回放 17 号带': '播放',
    '重播 17 号带': '重播',
    启动回流泵: '启动泵',
    停止回流泵: '停泵',
    关闭蒸汽阀: '阀门',
    打开蒸汽阀: '阀门',
    呼叫电梯: '电梯',
    '前往 00 层': '00',
    '返回 05 层': '05',
    吹灭蜡烛: '蜡烛',
    重新点燃: '火柴',
  }
  function syncAction() {
    const label = tidal.label() || handoff.label()
    use.hidden = !label
    if ($('interaction').textContent !== label) {
      $('interaction').textContent = label
      $('short-label').textContent = nouns[label] ?? (label ? '录像机' : '')
      use.setAttribute('aria-label', label)
    }
  }
  const record = cameraCapture(canvas, sound.recordingTrack, text)
  const keys = new Set<string>(),
    stick = $('joystick'),
    knob = stick.firstElementChild as HTMLElement
  let dx = 0,
    dy = 0,
    stickId = -1,
    aimId = -1,
    ox = 0,
    oy = 0,
    px = 0,
    py = 0,
    previousZoom = false,
    zoomHeld = false
  let drag = false,
    hadLock = false,
    failedLock = false,
    mouseGrip = false,
    mouseX = 0,
    mouseY = 0,
    pausedAt = 0
  const mouse = mouseLook()
  const follow = () => document.pointerLockElement === canvas
  const resetInput = () => {
    keys.clear()
    stickId = aimId = -1
    dx = dy = 0
    zoomHeld = mouseGrip = false
    mouse.reset()
    walker.settleLook()
    stick.style.display = 'none'
  }
  const settings = () => {
    body.dataset.hints = select('hints').value
    body.classList.toggle('clean', !input('overlay').checked)
    if (steady.value !== '1') previousHandheld = steady.value
    residents.configure(+select('residents').value)
    tidal.configure(+select('residents').value)
    engine.objects.reader.allowVisitors(+select('residents').value !== 0)
    walker.configure(steady.value === '1', +input('sensitivity').value / 100, steady.value === '2' ? 0.45 : 1)
    sound.set(!muted, +input('volume').value / 100)
  }
  function torch() {
    lightOn = !lightOn
    $('light-button').classList.toggle('on', lightOn)
  }
  let sizeFactor = 1,
    quality = coarse ? 1 : 2,
    auto = true,
    times: number[] = [],
    grace = performance.now() + 2800
  function resolution(level = select('detail').value) {
    auto = level === '-1'
    quality = auto ? (coarse || windowsAuto ? 1 : 2) : Number(level)
    sizeFactor = [0.61, 0.815, 1][quality]
    engine.setQuality(quality, sizeFactor)
    times = []
    grace = performance.now() + 2000
  }
  let overloaded = 0
  function monitor(s: number) {
    if (!auto || mode !== 'live' || performance.now() < grace || record.live() || testing) return
    // The normal median needs 125 frames. At very low FPS react sooner,
    // but never resize the recorder for a single late frame or a tab switch.
    overloaded = s > 0.082 ? overloaded + 1 : 0
    if (overloaded >= 6 && quality > 0) {
      overloaded = 0
      quality--
      sizeFactor = [0.61, 0.815][quality]
      engine.setQuality(quality, sizeFactor)
      times = []
      grace = performance.now() + 4000
      return
    }
    times.push(s)
    if (times.length < 125) return
    times.sort((a, b) => a - b)
    const p = times[70]
    times = []
    if (p > 0.027 && sizeFactor > 0.595) {
      sizeFactor = Math.max(0.58, sizeFactor * 0.835)
      quality = sizeFactor < 0.74 ? 0 : 1
    } else if (p < 0.018 && sizeFactor < (windowsAuto ? 0.815 : 0.99) && !coarse) {
      sizeFactor = Math.min(windowsAuto ? 0.815 : 1, sizeFactor + 0.059)
      quality = sizeFactor < 0.75 ? 0 : sizeFactor < 0.91 ? 1 : 2
    } else return
    grace = performance.now() + 4000
    engine.setQuality(quality, sizeFactor)
  }
  function dragFallback() {
    if (mode !== 'live' || follow()) return
    drag = true
    body.classList.add('dragging')
    if (!failedLock) text('按住鼠标拖动环视 · Esc 暂停')
    failedLock = true
  }
  function lock() {
    if (coarse || follow()) return
    if (!canvas.requestPointerLock) {
      dragFallback()
      return
    }
    try {
      const result = canvas.requestPointerLock()
      if (result) result.catch(dragFallback)
    } catch {
      dragFallback()
    }
  }
  function play(pointer = true) {
    if (lost || mode === 'live') return
    $('head').textContent = '拍摄暂停'
    if (mode === 'intro') introTime = time * 0.54
    if (panel.open) panel.close()
    setMode('live')
    resetInput()
    drag = false
    body.classList.remove('dragging')
    if (pointer) lock()
    else if (!coarse) {
      drag = true
      body.classList.add('dragging')
    }
    void sound
      .activate()
      .then(() => {
        if (sound.status().unavailable && mode === 'live' && !record.live()) text('部分环境音暂时不可用')
      })
      .catch(() => text('浏览器未能开启环境音'))
    last = performance.now()
  }
  function showArea() {
    const { zone, deck, z } = walker.position()
    // The south stair is the looping stair. At a landing match the level
    // painted opposite the viewer without changing the encounter zone.
    $('area').textContent =
      zone === '循环楼梯' && deck && z < stairLanding ? levelNames[deck + 2] + ' 南楼梯' : zone
  }
  function pause() {
    if (mode !== 'live') return
    resetInput()
    record.stop()
    sound.pause()
    handoff.checkpoint()
    pausedAt = performance.now()
    setMode('paused')
    // The exit notification can arrive after a fast menu selection.
    // A release requested here must never pause the next walk.
    hadLock = false
    if (follow()) document.exitPointerLock()
    openPause()
  }
  function openPause() {
    showArea()
    $('fullscreen').textContent = document.fullscreenElement ? '退出全屏' : '全屏'
    select('jump').selectedIndex = 0
    panel.showModal()
    panel.scrollTop = 0
  }
  function resetZoom() {
    previousZoom = false
    walker.clearZoom()
    $('zoom-button').innerText = '1×'
  }
  let waiting = false
  function go(i: number, near = false, spot?: readonly number[]) {
    const t = spot || (near ? handoff.approach() || shots[i] : shots[i] || shots[0])
    const before = walker.position()
    walker.moveTo(t[0], t[1], t[2], t[3], t[4] || 0)
    if (before.x < JOIN || t[0] < JOIN) tidal.reset()
    estate.reset()
    residents.reset()
    boards.clear()
    screenText('')
    handoff.interrupt()
    introTime = 0
    wet = walker.position().wet
    zoomValue = 1
    zoomUntil = -1
    gauge.classList.remove('up')
    resetInput()
    resetZoom()
    engine.clearWaves()
    inFlight = undefined
    nextLeak = time + 4
    showArea()
    engine.resize(sizeFactor)
  }
  function photo() {
    record.shot()
    if (mode === 'paused') {
      engine.draw(time, 0, walker.position().wet, light, walker.operator())
      record.afterFrame()
    }
  }
  function recording() {
    if (record.live()) {
      record.stop()
      return
    }
    if (mode !== 'live') play()
    else void sound.activate().catch(() => {})
    // The mixer creates a stable MediaStream track before fetching any
    // samples. Never enqueue an R press behind an unrelated file transfer.
    if (mode === 'live') {
      record.start()
      if (record.live()) text(coarse ? '暂停时保存片段' : '再按 R 或暂停，保存片段')
    }
  }
  function full() {
    const task = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()
    task?.catch(() => text('当前窗口不支持全屏'))
  }
  if (compatible) select('detail').value = '0'
  engine.setVideoMode(picture.value)
  settings()
  resolution()
  for (const id of ['steady', 'sensitivity', 'overlay', 'volume', 'hints'])
    $(id).addEventListener('input', () => {
      if (id === 'volume') muted = false
      settings()
    })
  select('detail').onchange = () => {
    resolution()
    if (mode === 'paused') drawView(0)
  }
  picture.onchange = () => {
    const next = picture.value
    if (next !== 'clay') previousPicture = next
    body.dataset.picture = next
    engine.setVideoMode(next)
    engine.resize(sizeFactor)
    if (mode === 'paused') drawView(0)
  }
  select('residents').onchange = () => {
    if (!Number(select('residents').value)) sound.stopCues()
    settings()
    if (mode === 'paused') drawView(0)
  }
  select('jump').onchange = () => {
    if (select('jump').value !== '') {
      go(+select('jump').value)
      play()
    }
  }
  $('record').hidden = !record.supported
  $('record').onclick = recording
  $('photo').onclick = photo
  $('fullscreen').hidden = !document.fullscreenEnabled
  $('fullscreen').onclick = full
  $('start').onclick = () => play()
  $('resume').onclick = () => play()
  $('pause-button').onclick = pause
  $('light-button').onclick = torch
  $('zoom-button').onclick = () => {
    if (previousZoom) resetZoom()
    else {
      previousZoom = true
      walker.zoom(Math.log(2))
      $('zoom-button').innerText = '2×'
    }
  }
  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (performance.now() - pausedAt > 240) play()
  })
  panel.addEventListener('click', (e) => {
    if (e.target === panel) {
      const r = panel.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) play()
    }
  })
  document.addEventListener('pointerlockchange', () => {
    mouse.reset()
    mouseGrip = false
    if (follow()) {
      if (mode !== 'live') {
        document.exitPointerLock()
        return
      }
      hadLock = true
      drag = false
      body.classList.remove('dragging')
    } else if (hadLock) {
      hadLock = false
      pause()
    }
  })
  document.addEventListener('pointerlockerror', dragFallback)
  window.addEventListener('blur', () => {
    resetInput()
    if (mode === 'live') pause()
  })
  window.addEventListener('pagehide', () => {
    if (mode === 'live') handoff.checkpoint()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    last = 0
  })
  let resizeTimer = 0
  window.addEventListener('resize', () => {
    if (lost) return
    mouse.reset()
    mouseGrip = false
    aimId = -1
    clearTimeout(resizeTimer)
    grace = performance.now() + 2000
    resizeTimer = window.setTimeout(() => {
      if (lost || engine.renderer.getContext().isContextLost()) return
      engine.resize(sizeFactor)
      if (mode === 'paused') drawView(0)
    }, 100)
  })
  window.addEventListener('keydown', (e) => {
    if (lost || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const c = e.code
    if (mode === 'paused') {
      if (c === 'KeyJ' && !e.repeat) {
        e.preventDefault()
        if ($<HTMLDialogElement>('journal').open && $('case-tab').getAttribute('aria-pressed') === 'true') {
          notebook.close()
          play()
        } else notebook.open(false, true)
      }
      return
    }
    if (mode === 'intro') {
      if (c === 'KeyI' || c === 'KeyJ' || (c === 'Tab' && !e.shiftKey && e.target === body)) {
        e.preventDefault()
        play(false)
        pause()
        notebook.open(c === 'Tab', c === 'KeyJ')
        return
      }
      if (['Enter', 'Space'].includes(c)) {
        e.preventDefault()
        play()
        return
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(c))
        play(false)
      else if (c === 'Escape') {
        play(false)
        pause()
        return
      } else if (c === 'KeyH') {
        input('overlay').checked = !input('overlay').checked
        settings()
        return
      } else return
    }
    if (c === 'Escape') {
      e.preventDefault()
      pause()
      return
    }
    if (c === 'KeyI' || c === 'KeyJ' || c === 'Tab') {
      e.preventDefault()
      pause()
      notebook.open(c === 'Tab', c === 'KeyJ')
      return
    }
    if (
      [
        'Tab',
        'Space',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Home',
        'PageUp',
        'PageDown',
      ].includes(c)
    )
      e.preventDefault()
    if (e.repeat) return
    keys.add(c)
    if (hotelStudy && c === 'KeyB') {
      picture.value = picture.value === 'clay' ? previousPicture : 'clay'
      picture.dispatchEvent(new Event('change'))
    }
    if (c === 'KeyF') torch()
    if (c === 'KeyX') {
      if (!tidal.act()) handoff.act()
      syncAction()
    }
    if (c === 'KeyH') {
      input('overlay').checked = !input('overlay').checked
      settings()
    }
    if (c === 'KeyM') {
      muted = !muted
      if (!muted && +input('volume').value === 0) input('volume').value = '83'
      settings()
      text(muted ? '已静音' : '环境音已开启')
    }
    if (c === 'KeyP') photo()
    if (c === 'KeyR') void recording()
    if (c === 'KeyT') {
      subtitleMode.selectedIndex = (subtitleMode.selectedIndex + 1) % subtitleMode.options.length
      subtitleMode.dispatchEvent(new Event('change'))
      text('中文字幕　' + subtitleMode.selectedOptions[0].textContent)
    }
    if (c === 'KeyV') {
      steady.value = steady.value === '1' ? previousHandheld : '1'
      settings()
      text(steady.value === '1' ? '稳定镜头' : steady.value === '2' ? '轻微手持' : '手持镜头')
    }
    if (c === 'Home') {
      go(0)
      text('已返回 03 号池')
    }
    if (c === 'Digit0') resetZoom()
    if (c === 'Equal' || c === 'NumpadAdd') walker.zoom(0.173)
    if (c === 'Minus' || c === 'NumpadSubtract') walker.zoom(-0.173)
    if (c === 'KeyG') full()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const pressed = (...codes: string[]) => codes.some((k) => keys.has(k))
  const control = (): Controls => ({
    forward: Number(pressed('KeyW', 'ArrowUp')) - Number(pressed('KeyS', 'ArrowDown')) - dy,
    right: Number(pressed('KeyD')) - Number(pressed('KeyA')) + dx,
    turn: Number(pressed('ArrowRight', 'KeyE')) - Number(pressed('ArrowLeft', 'KeyQ')),
    tilt: Number(pressed('PageDown')) - Number(pressed('PageUp')),
    fast: pressed('ShiftLeft', 'ShiftRight') || Math.hypot(dx, dy) > 1.14,
    crouch: pressed('KeyC'),
    zoom: zoomHeld || pressed('KeyZ', 'Space'),
  })
  // Mouse button events include chord changes that do not start or end
  // the pointer. Releasing one button must not strand the other control.
  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'live') return
    if (e.button === 2) zoomHeld = true
    else if (e.button === 1) resetZoom()
    else if (e.button === 0 && !follow()) {
      mouse.reset()
      mouseGrip = true
      mouseX = e.clientX
      mouseY = e.clientY
    }
  })
  window.addEventListener('mouseup', (e) => {
    if (!(e.buttons & 1)) mouseGrip = false
    if (!(e.buttons & 2)) zoomHeld = false
  })
  document.addEventListener('mousemove', (e) => {
    if (mode !== 'live') return
    if (!(e.buttons & 2)) zoomHeld = false
    if (follow()) {
      if (hadLock && !handoff.framing()) mouse.locked(e)
      return
    }
    if (!(e.buttons & 1)) mouseGrip = false
    if (!mouseGrip || !drag) return
    // Unlocked drag has real client coordinates. Never use an OS delta
    // from a previous drag, another display or a cursor warp here.
    const x = e.clientX - mouseX,
      y = e.clientY - mouseY
    mouseX = e.clientX
    mouseY = e.clientY
    if (!handoff.framing()) mouse.sample(x, y, e.timeStamp)
  })
  // With a 4:3 picture the unused margins are still within thumb reach.
  // Keep look / walk usable there without routing button presses to the camera.
  body.addEventListener('pointerdown', (e) => {
    const outside = e.target === body && picture.value === 'tape' && e.pointerType !== 'mouse'
    if (e.target !== canvas && !outside) return
    if (mode === 'intro') {
      play(e.pointerType === 'mouse')
      return
    }
    if (mode !== 'live') return
    if (e.pointerType === 'mouse') {
      if (e.button === 0 && !follow()) {
        if (!failedLock) lock()
        if (drag && failedLock && e.isTrusted) canvas.setPointerCapture(e.pointerId)
      }
      return
    }
    body.classList.add('coarse')
    canvas.setPointerCapture(e.pointerId)
    const rect = canvas.getBoundingClientRect()
    if (e.clientX < rect.left + rect.width * 0.47 && stickId === -1) {
      stickId = e.pointerId
      ox = e.clientX
      oy = e.clientY
      stick.style.left = ox + 'px'
      stick.style.top = oy + 'px'
      stick.style.display = 'block'
    } else if (aimId === -1) {
      aimId = e.pointerId
      px = e.clientX
      py = e.clientY
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (mode !== 'live') return
    if (e.pointerType === 'mouse') {
      if (hadLock && follow() && !handoff.framing()) mouse.observe(e)
      return
    }
    if (stickId === e.pointerId) {
      let x = e.clientX - ox,
        y = e.clientY - oy
      const d = Math.max(1, Math.hypot(x, y))
      const k = Math.min(1, 42 / d)
      knob.style.transform = 'translate(' + x * k + 'px,' + y * k + 'px)'
      const s = clamp((d - 5) / 39, 0, 1.35) / d
      dx = x * s
      dy = y * s
    } else if (aimId === e.pointerId) {
      const factor = Math.max(1.7, 1590 / Math.max(400, canvas.clientWidth))
      if (!handoff.framing()) walker.look((e.clientX - px) * factor, (e.clientY - py) * factor)
      px = e.clientX
      py = e.clientY
    }
  })
  const release = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      mouseGrip = false
      if (e.type === 'pointercancel' || !(e.buttons & 2)) zoomHeld = false
    }
    if (e.pointerId === stickId) {
      stickId = -1
      dx = dy = 0
      stick.style.display = 'none'
    }
    if (e.pointerId === aimId) aimId = -1
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (mode === 'live') {
        e.preventDefault()
        if (!handoff.framing()) walker.zoom(clamp(-e.deltaY * 0.0017, -0.196, 0.196))
      }
    },
    { passive: false }
  )
  canvas.oncontextmenu = (e) => e.preventDefault()
  let beforeLoss: 'intro' | 'paused' | 'live' = 'intro'
  pauseOnLoss = () => {
    beforeLoss = mode
    const saved = mode !== 'intro' && bookmark(walker.position(), duration, lightOn)
    mode = 'paused'
    resetInput()
    hadLock = false
    if (follow()) document.exitPointerLock()
    for (const dialog of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) dialog.close()
    if (beforeLoss === 'live') {
      record.stop()
      sound.pause()
      handoff.checkpoint()
    }
    return saved
  }
  restoreView = () => {
    // Keep the walker, the case, timers, film and actor simulation intact.
    // Never navigate to the entry point on a graphics event.
    select('detail').value = '0'
    resolution('0')
    frameErrors = 0
    engine.restoreGraphics()
    const pos = walker.position()
    prepareView(pos.x, pos.z, !pos.deck)
    mode = beforeLoss === 'intro' ? 'intro' : 'paused'
    drawView(0)
    if (engine.renderer.getContext().isContextLost()) return
    setMode(mode)
    last = 0
    if (mode === 'paused') {
      pausedAt = performance.now()
      $('head').textContent = '画面已恢复'
      openPause()
    }
    clearBookmark()
  }
  let override: number[] | undefined,
    freeze = false,
    wet = 1,
    current: Pose | undefined
  const view = () => walker.pose(camera.aspect, mode === 'intro' ? time * 0.54 : introTime)
  function drawView(dt: number) {
    const p = handoff.view(view(), camera.aspect)
    let [x, y, z, yaw, pitch, roll, fov, room = wet, led = light] = override || [
      p.x,
      p.y,
      p.z,
      p.yaw,
      p.pitch,
      p.roll,
      p.fov,
      wet,
      light,
    ]
    const working = mode === 'live' && !override
    const eyeHeight = y + (override ? 0 : estate.offset())
    if (working) {
      const pending = prepareView(x, z, eyeHeight < 3.58)
      if (pending && (!waiting || $('status').textContent !== pending)) {
        text(pending)
        clearTimeout(statusTimer)
      } else if (waiting && !pending) $('status').classList.remove('up')
      waiting = !!pending
      if (waiting) return
    }
    current = { x, y, z, yaw, pitch, roll, fov }
    camera.position.set(x, eyeHeight, z)
    camera.rotation.set(pitch, yaw, roll)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    if (working) handoff.secondLook.before(dt, duration, !handoff.framing() && !estate.inTransit())
    engine.draw(time, dt, room, Math.max(led, handoff.fill()), walker.operator())
    if (working) handoff.secondLook.expose(dt)
    if (mode === 'live' && !override) handoff.expose(dt)
    if (mode === 'live' && subtitleMode.value !== 'off') {
      const cue = handoff.translation(subtitleMode.value === 'speech')
      if (cue !== null) boards.clear()
      const place = walker.position()
      const mallText = place.x > JOIN - 5.3 ? tidal.subtitle() : ''
      screenText(cue ?? (mallText || (place.x <= JOIN ? boards.read(camera, place.deck, dt) : '')))
    } else screenText('')
    if (mode === 'live' && !override) {
      const subject = residents.subject(camera)
      notebook.record(tidal.framed() ? 6 : subject, duration, dt, walker.zoomLevel(), estate.events.night)
      handoff.witness(subject)
    }
    record.afterFrame()
    frame++
  }
  const two = (n: number) => String(n).padStart(2, '0')
  const leaks = [
    [-2.74, 1.94],
    [3.06, -2.64],
    [-3.96, -21.31],
    [-5.46, 22.24],
    [-1.97, -36.19],
    [12.38, -34.94],
    [12.97, -43.17],
    [25.51, -43.55],
    [27.52, -38.1],
    [27.08, -49.16],
  ]
  let nextLeak = 3.38,
    inFlight: { x: number; z: number; at: number } | undefined
  function waterFromAbove(dt: number) {
    const p = walker.position()
    if (p.x > JOIN) roofHits(p, time, dt, sound.drip)
    const distance = Math.hypot(jetX - p.x, jetZ - p.z)
    if (distance < 7.8 && p.wet > 0.19) {
      const { age, index } = seep(time)
      if (age < dt) {
        const side = (jetX - p.x) * Math.cos(p.yaw) - (jetZ - p.z) * Math.sin(p.yaw)
        sound.drip(side / Math.max(1, distance), distance + 0.811, index % 4)
      }
    }
    if (inFlight && time >= inFlight.at) {
      const a = inFlight.x - p.x,
        b = inFlight.z - p.z
      const distance = Math.hypot(a, b)
      if (distance < 14)
        sound.drip(
          (a * Math.cos(p.yaw) - b * Math.sin(p.yaw)) / Math.max(1, distance),
          distance,
          Math.floor(Math.random() * 4)
        )
      inFlight = undefined
    }
    if (time < nextLeak) return
    nextLeak = time + 4.1 + Math.random() * 8.3
    if (p.wet < 0.19) return
    const choices = leaks.filter(([x, z]) => Math.hypot(x - p.x, z - p.z) < 9.8)
    if (!choices.length) return
    const [x, z] = choices[Math.floor(Math.random() * choices.length)]
    inFlight = { x, z, at: time + 0.606 }
    engine.ripple(x, z, inFlight.at, 0.265)
  }
  let stamp = -1
  let frameErrors = 0
  function loop(ms: number) {
    // A draw can throw before the browser delivers webglcontextlost.
    // Keep exactly one callback alive across both loss and restoration.
    requestAnimationFrame(loop)
    if (
      lost ||
      mode === 'paused' ||
      document.hidden ||
      freeze ||
      engine.renderer.getContext().isContextLost()
    ) {
      last = ms
      return
    }
    if (mode === 'intro' && !testing && last && ms - last < 30) return
    try {
      advance(ms)
      frameErrors = 0
    } catch (error) {
      if (engine.renderer.getContext().isContextLost()) return
      console.error('Frame interrupted', error)
      if (++frameErrors < 2) return
      const saved = pauseOnLoss?.()
      body.dataset.mode = 'loading'
      curtain.classList.add('failed')
      fallback.hidden = true
      reload.href = lowMemory.href
      reload.textContent = saved ? '从中断位置重新载入' : '以低显存模式重试'
      $('load-text').textContent = '画面连续绘制失败，请重新载入。'
    }
  }
  function advance(ms: number) {
    const raw = last === 0 ? 1 / 60 : Math.max(0, (ms - last) / 1000),
      dt = Math.min(0.094, raw)
    last = ms
    if (waiting) {
      drawView(0)
      return
    }
    time += dt
    if (mode === 'live') {
      monitor(raw)
      duration += dt
      const motion = control()
      if (estate.inTransit() || handoff.stationary()) motion.forward = motion.right = 0
      if (handoff.framing()) {
        motion.turn = motion.tilt = 0
        motion.zoom = false
        mouse.reset()
        walker.settleLook()
      } else mouse.apply(dt, walker.lookScale(), walker.look)
      walker.step(dt, motion)
      estate.tick(time, dt)
      handoff.tick(time, dt, duration, Math.hypot(motion.right, motion.forward) > 0.09)
      tidal.tick(dt)
      syncAction()
      residents.tick(time, dt, light, estate.events)
      sound.motor(walker.motor())
      const power = walker.zoomLevel()
      if (Math.abs(power - zoomValue) > 0.00067) {
        zoomValue = power
        zoomUntil = duration + 1.03
        gauge.style.setProperty('--reading', ((Math.log(power) / Math.log(3.65)) * 100).toFixed(2) + '%')
        gauge.classList.add('up')
      } else if (zoomUntil > 0 && duration > zoomUntil) {
        gauge.classList.remove('up')
        zoomUntil = -1
      }
      const pos = walker.position()
      wet = pos.wet
      sound.mix(wet, pos.water)
      waterFromAbove(dt)
      light = smooth(light, lightOn ? 1 : 0, 32, dt)
      if (stamp !== Math.floor(duration)) {
        stamp = Math.floor(duration)
        $('counter').textContent =
          Math.floor(stamp / 3600) + ':' + two(Math.floor(stamp / 60) % 60) + ':' + two(stamp % 60)
      }
    }
    drawView(dt)
    if (mode === 'intro' && frame > 6) engine.mall.preflight()
    if (frame > 12 && !compatible && !coarse && !record.live() && raw < 0.05) {
      engine.pool.idle()
      engine.mall.programs.idle()
    }
  }
  if (testing) {
    Object.assign(window, {
      point: (arr: number[]) => {
        override = arr
      },
      engine,
      walker,
      info: () => ({
        count: frame,
        mode,
        pose: current,
        pos: walker.position(),
        footCount,
        locked: follow(),
        sound: sound.status(),
        recording: record.live(),
        quality,
        sizeFactor,
      }),
      freeCamera: () => {
        override = undefined
      },
      shotFrame: (a: number[], t: number, dt: number) => {
        freeze = true
        override = a
        time = t
        drawView(dt)
      },
      resumeFrames: () => {
        freeze = false
        override = undefined
      },
      audioStage: sound,
      estate,
      residents,
      tidal,
      notebook,
      handoff,
    })
  }
  if (interrupted) {
    go(0, false, interrupted.pose)
    duration = interrupted.duration
    if (interrupted.light !== lightOn) torch()
    light = +lightOn
    $('intro-clue').textContent = '已返回中断位置　' + walker.position().zone
    body.dataset.cue = 'locate'
  } else if (feature) {
    go(0, false, feature.pose)
    if (feature.name === 'lastcall' || feature.name === 'giant') tidal.arrange(feature.name === 'lastcall')
    if (feature.name === 'blackout') {
      tidal.afterDark()
      torch()
      light = 1
    }
    $('intro-clue').textContent = feature.caption
  }
  phase = '绘制第一帧'
  drawView(1 / 60)
  if (!engine.renderer.getContext().isContextLost()) {
    engine.objects.reader.addCover(canvas)
    if (interrupted) clearBookmark()
  }
  setMode('intro')
  requestAnimationFrame(loop)
}
boot().catch(fail)
