import { sheet } from './carbon'
import { listening } from './compare'
import { entries, note as remark, sequence, marks } from './incident'
import { destination, evidenceLabels, type CaseFile, type NightShift, type Capture } from './handoff'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const count = (n: number) => String(n).padStart(2, '0')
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
  const compare = listening(handoff, get('sound-reel'))
  // The original carbon copy stays with the duty sheet. It isn't an
  // exposure, and reviewing it must not add a still or advance the case.
  get('order-copy').onclick = () =>
    enlarge(
      { stamp: '1998.07.18   06:40', site: 'PA', jpg: sheet('dispatch').toDataURL('image/jpeg', 0.962) },
      0
    )
  function lay() {
    const state = handoff.current(),
      goal = destination(state)
    const n = state.stills.filter(Boolean).length
    get('case-note').textContent = remark(state)
    get('issued').textContent =
      state.stage === 8 ? '04 原带、17 转存带、041 铜牌' : '04 更衣室　17 号柜备用钥匙'
    get('nameplate').textContent = state.stage === 8 ? '接班人签字　C. Hsu' : '接班人签字　____________'
    const list = get('notebook')
    list.replaceChildren()
    for (const [label, note] of entries(state)) {
      const a = document.createElement('dt'),
        b = document.createElement('dd')
      a.textContent = label
      b.textContent = note
      list.append(a, b)
    }
    compare(state.stage)
    get<HTMLDetailsElement>('requests').open = document.body.dataset.hints === 'full'
    get('case-clue').hidden = !goal
    if (goal) {
      get('case-place').textContent = goal.name
      get('case-route').textContent = goal.route
    }
    if (!paper.style.getPropertyValue('--fibres'))
      paper.style.setProperty('--fibres', 'url(' + fibres().toDataURL() + ')')
    get('file-count').textContent = n ? '附照　' + count(n) + ' 张' : '附照　—'
    paper.classList.toggle('sealed', state.stage === 8)
    photos.replaceChildren()
    photos.hidden = !n
    sequence.forEach((i) => {
      const f = state.stills[i]
      if (!i || !f) return
      const pick = document.createElement('button'),
        img = new Image(),
        tag = document.createElement('span')
      img.alt = evidenceLabels[i]
      img.src = f.jpg
      tag.textContent =
        count(photos.children.length + 1) + '　' + evidenceLabels[i] + (f.site === 'PA' ? '' : ' · 旧档')
      pick.title = '放大　' + img.alt + '  /  ' + f.stamp
      pick.append(img, tag)
      pick.onclick = () => enlarge(f, i)
      photos.append(pick)
    })
    local.textContent = !handoff.report().saved
      ? '浏览器存储不足，部分记录只能在本次拍摄中查看。'
      : n
        ? '点照片可放大。记录仅保存在本机。'
        : '这张交班单只留存在本机。'
    if (state.stills.some((f) => f && f.site !== 'PA'))
      local.textContent += ' 旧档附照保留早期版本的姓名与原文。'
    get('reset-case').hidden = state.stage === 0 && !n
    btn.hidden = !n
  }
  get('case-visit').onclick = get('plan-visit').onclick = travel
  get('case-plan').onclick = showMap
  get('reset-case').onclick = () => {
    if (!confirm('重新交班会回到 03 号池，清空这张交班单和附照。实体索引和已发现的地点会保留。要继续吗？'))
      return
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
    sequence.map(async (i) => {
      const f = file.stills[i]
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
  type('PORT ALDER, OR　 /　 市政安全科　·　译本', 80, 81, '600 24px ' + serif)
  type('№   0 0 0 1 7', 1160, 81, 'bold 27px monospace', rust, 400, 'right')
  type('夜 班 交 接 单', 620, 161, '700 58px ' + serif, rule, 830, 'center')
  type('1998 年 7 月 18 日　　夜 班', 80, 224, '24px ' + serif, pen)
  type('第二联　值班室留存', 1160, 224, '24px ' + serif, rule, 400, 'right')
  for (const y of [246, 251, 313, 420, 425]) stroke(80, y, 1160, y)
  for (const x of [81, 226, 1159]) stroke(x, 246, x, 425)
  type('调 查 员', 108, 293, '25px ' + serif)
  type('Daniel Mercer　　未归', 256, 293, '25px ' + serif, pen)
  type(
    file.stage === 8 ? '移交物　　04 原带、17 转存带、041 铜牌' : '移交物　　更衣柜钥匙一把　 17 号',
    679,
    293,
    '25px ' + serif,
    pen
  )
  type('备　  注', 108, 376, '25px ' + serif)
  const note = remark(file)
  const line =
    note.search(/^.{17,30}[。！？，]/u) === -1 ? 30 : note.match(/^.{17,30}[。！？，]/u)?.[0].length || 30
  type(note.slice(0, line), 256, note.length <= line ? 375 : 357, '26px ' + serif, pen, 864)
  type(note.slice(line), 256, 394, '26px ' + serif, pen, 864)
  film.forEach(({ i, img, f }, n) => {
    const x = 88 + 546 * (n % 2),
      y = 466 + 493 * Math.floor(n / 2)
    g.save()
    g.translate(x + 253, y + 216)
    g.rotate([-0.014, 0.011, 0.004, -0.013, -0.006, 0.016][n % 6])
    g.translate(-253, -216)
    g.shadowOffsetY = 4
    g.shadowBlur = 10
    g.shadowColor = '#241d1549'
    g.fillStyle = '#fcfbf1'
    g.fillRect(0, 0, 516, 442)
    g.shadowColor = 'transparent'
    g.drawImage(img, 18, 18, 480, 360)
    type(count(n + 1) + '　' + evidenceLabels[i], 19, 417, 'bold 22px ' + serif, pen, 228)
    type(marks[i], 497, 416, '19px monospace', pen, 232, 'right')
    type(f.stamp, 475, 356, '600 19px monospace', '#fff8e5', 200, 'right')
    g.restore()
  })
  const y = sheet.height - 99
  stroke(80, y, 1160, y)
  type(file.stage === 8 ? '接班人签字　　C. Hsu' : '接班人签字　_______________', 87, y + 47, '24px ' + serif)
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
