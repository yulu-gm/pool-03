import { destination, evidenceLabels, type CaseFile, type NightShift, type Capture } from './handoff'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const notes = [
  '交班时间过了。我从门卫室拿了钥匙，下面压着一张更衣室的领用单。',
  '柜门虚掩着。锁上插着一把和我兜里一模一样的钥匙。',
  '锁上那把也是 17 号。柜里有盘带子，标签上写着今晚的日期和「B1　06 资料室回放」。',
  '带头拍到了 05 层的铜铃。最后一帧是只钟。画面上是 7 月 17 日，23:10:32。',
  '前台的簿子上有陈师傅的笔迹。「00 层，站在水里，回头拍门上的钟。」',
  '秒针一动不动，和带子里一样。北岸有台摄像机，录制灯还亮着。',
  '7 月 17 日，23:10:32。画面里的人拿走了 17 号柜里的带子。我是 18 日才拿到钥匙的。',
]
const count = (n: number) => String(n).padStart(2, '0')
const marks = [
  '',
  '04  /  KEY',
  '04  /  E-180',
  '06  /  STILL',
  '05  /  FOLIO 142',
  '00  /  DIAL',
  '00  /  CAM 04',
]

function fibres() {
  const grain = document.createElement('canvas')
  grain.width = 173
  grain.height = 139
  const g = grain.getContext('2d')!
  const patch = g.createImageData(grain.width, grain.height)
  let n = 17
  for (let i = 0; i < patch.data.length; i += 4) {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    patch.data[i] = 53
    patch.data[i + 1] = 39
    patch.data[i + 2] = 14
    patch.data[i + 3] = (n & 7) + (n % 317 === 0 ? 38 : 0)
  }
  g.putImageData(patch, 0, 0)
  return grain
}
export function dossier(
  handoff: NightShift,
  showMap: () => void,
  travel: () => void,
  enlarge: (frame: Capture, n: number) => void
) {
  const paper = get('handbill'),
    photos = get('attachments'),
    btn = get<HTMLButtonElement>('save-case')
  const local = get('case-local')
  function lay() {
    const state = handoff.current(),
      goal = destination(state)
    const n = state.stills.filter(Boolean).length
    get('case-note').textContent = notes[state.stage]
    get('case-clue').hidden = !goal
    if (goal) {
      get('case-place').textContent = goal.name
      get('case-route').textContent = goal.route
    }
    if (!paper.style.getPropertyValue('--fibres'))
      paper.style.setProperty('--fibres', 'url(' + fibres().toDataURL() + ')')
    get('file-count').textContent = n ? '附照　' + count(n) + ' 张' : '附照　—'
    paper.classList.toggle('sealed', state.stage === 6)
    photos.replaceChildren()
    photos.hidden = !n
    state.stills.forEach((f, i) => {
      if (!i || !f) return
      const pick = document.createElement('button'),
        img = new Image(),
        tag = document.createElement('span')
      img.alt = evidenceLabels[i]
      img.src = f.jpg
      tag.textContent = count(i) + '　' + evidenceLabels[i]
      pick.title = '放大　' + img.alt + '  /  ' + f.stamp
      pick.append(img, tag)
      pick.onclick = () => enlarge(f, i)
      photos.append(pick)
    })
    local.textContent = !handoff.report().saved
      ? '浏览器存储不足，部分记录只能在本次拍摄中查看。'
      : n
        ? '点照片可放大。记录仅保存在本机。'
        : '靠近物件按 X 或轻触提示。进度保存在本机。'
    get('reset-case').hidden = state.stage === 0
    btn.hidden = !n
  }
  get('case-visit').onclick = get('plan-visit').onclick = travel
  get('case-plan').onclick = showMap
  get('reset-case').onclick = () => {
    if (!confirm('重新开始这次交班？交班单和附照将被清空，实体索引与已发现的地点都会保留。')) return
    handoff.reset()
    lay()
    get('journal').scrollTop = 0
  }
  btn.onclick = async () => {
    btn.disabled = true
    try {
      const url = await contact(handoff.current())
      const link = document.createElement('a')
      link.href = url
      link.download = 'POOL-03-017-19980718.jpg'
      document.body.append(link)
      link.click()
      link.remove()
    } catch {
      local.textContent = '这台设备无法合成整张交班单。点开照片仍能单张保存。'
    } finally {
      btn.disabled = false
    }
  }
  return lay
}

// The export is composed only on request. There are no photographs in the
// bundle. Each print comes from the player's own colour buffer, before HUD.
async function contact(file: CaseFile) {
  const frames = await Promise.all(
    file.stills.map(async (f, i) => {
      if (!i || !f) return null
      const img = new Image()
      img.src = f.jpg
      await img.decode()
      return { i, f, img }
    })
  )
  const film = frames.filter((v) => v != null)
  const sheet = document.createElement('canvas')
  sheet.width = 1240
  sheet.height = 535 + Math.ceil(film.length / 2) * 493
  const g = sheet.getContext('2d')!
  const rule = '#446856',
    pen = '#263954',
    rust = '#a14836',
    serif = '"Songti SC","SimSun",serif'
  function type(
    line: string,
    x: number,
    y: number,
    font: string,
    ink = rule,
    limit = 1100,
    align: CanvasTextAlign = 'left'
  ) {
    g.textAlign = align
    g.fillStyle = ink
    g.font = font
    g.fillText(line, x, y, limit)
  }
  function stroke(x: number, y: number, xx: number, yy: number, w = 2) {
    g.strokeStyle = rule
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(xx, yy)
    g.stroke()
  }
  const gradient = g.createLinearGradient(0, 0, sheet.width, sheet.height)
  gradient.addColorStop(0, '#ece5cb')
  gradient.addColorStop(0.52, '#f5f2dc')
  gradient.addColorStop(1, '#ded8bf')
  g.fillStyle = gradient
  g.fillRect(0, 0, sheet.width, sheet.height)
  g.fillStyle = g.createPattern(fibres(), 'repeat')!
  g.fillRect(0, 0, sheet.width, sheet.height)
  type('市 立 游 泳 馆　 /　保 卫 科', 80, 81, '600 24px ' + serif)
  type('№   0 0 0 1 7', 1160, 81, 'bold 27px monospace', rust, 400, 'right')
  type('夜 班 交 接 单', 620, 161, '700 58px ' + serif, rule, 830, 'center')
  type('1998 年 7 月 18 日　　夜 班', 80, 224, '24px ' + serif, pen)
  type('第二联　值班室留存', 1160, 224, '24px ' + serif, rule, 400, 'right')
  for (const y of [246, 251, 313, 420, 425]) stroke(80, y, 1160, y)
  for (const x of [81, 226, 1159]) stroke(x, 246, x, 425)
  type('交 班 人', 108, 293, '25px ' + serif)
  type('陈师傅　　未到岗', 256, 293, '25px ' + serif, pen)
  type('移交物　　更衣柜钥匙一把　 17 号', 679, 293, '25px ' + serif, pen)
  type('备　  注', 108, 376, '25px ' + serif)
  const note = notes[file.stage]
  const line =
    note.search(/^.{17,30}[。！？，]/u) === -1 ? 30 : note.match(/^.{17,30}[。！？，]/u)?.[0].length || 30
  type(note.slice(0, line), 256, note.length <= line ? 375 : 357, '26px ' + serif, pen, 864)
  type(note.slice(line), 256, 394, '26px ' + serif, pen, 864)
  film.forEach(({ i, img, f }, n) => {
    const x = 88 + 546 * (n % 2),
      y = 466 + 493 * Math.floor(n / 2)
    g.save()
    g.translate(x + 253, y + 216)
    g.rotate([-0.014, 0.011, 0.004, -0.013, -0.006, 0.016][i - 1])
    g.translate(-253, -216)
    g.shadowOffsetY = 4
    g.shadowBlur = 10
    g.shadowColor = '#241d1549'
    g.fillStyle = '#fcfbf1'
    g.fillRect(0, 0, 516, 442)
    g.shadowColor = 'transparent'
    g.drawImage(img, 18, 18, 480, 360)
    type(count(i) + '　' + evidenceLabels[i], 19, 417, 'bold 22px ' + serif, pen, 228)
    type(marks[i], 497, 416, '19px monospace', pen, 232, 'right')
    type(f.stamp, 475, 356, '600 19px monospace', '#fff8e5', 200, 'right')
    g.restore()
  })
  const y = sheet.height - 99
  stroke(80, y, 1160, y)
  type('接班人签字　_______________', 87, y + 47, '24px ' + serif)
  type(
    '照片共 ' + film.length + ' 张　　POOL–03   /   AV–17',
    1158,
    y + 47,
    '22px monospace',
    pen,
    710,
    'right'
  )
  return sheet.toDataURL('image/jpeg', 0.925)
}
