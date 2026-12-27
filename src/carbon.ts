import * as T from 'three'
import { fill, type as ink, line, border, stain, barcode } from './print'
import { seeded } from './workshop'

// Carbon sheets share one print negative with their on-demand enlargements.
// These are bent objects in the world. No text is composited over the finder.
type Kind = 'issue' | 'return' | 'dispatch' | 'service'
type Pen = CanvasRenderingContext2D
const navy = '#1f3855',
  rule = '#2e5548',
  red = '#993729'
const font = 'bold serif',
  hand = 'italic serif',
  mono = 'bold monospace'
function seal(g: Pen, x: number, y: number, message: string) {
  const r = seeded(237)
  g.save()
  g.translate(x, y)
  g.rotate(-0.134)
  g.globalAlpha = 0.82
  border(g, red, -93, -40, 186, 80, 5)
  border(g, red, -86, -33, 172, 66, 1.7)
  ink(g, message, 0, 0, 42, red, 146, font)
  for (let i = 0; i < 326; i++) {
    g.globalAlpha = r() * 0.64
    fill(g, '#ede7c5', r() * 180 - 90, r() * 79 - 39, r() * 5, 0.5 + 2 * r())
  }
  g.restore()
}
function aged(g: Pen, w: number, h: number) {
  const r = seeded(728)
  stain(g, w, h, 0.145)
  for (let j = 0; j < 630; j++) {
    const x = r() * w,
      y = r() * h
    line(g, j % 2 ? '#f4f0dd42' : '#4e4d3624', 0.2 + r() * 0.7, x, y, x + r() * 12, y + r() * 3 - 1.5)
  }
  for (const y of [0.271, 0.679]) {
    const grad = g.createLinearGradient(0, y * h - 13, 0, y * h + 18)
    grad.addColorStop(0, '#79643a00')
    grad.addColorStop(0.46, '#67523832')
    grad.addColorStop(0.523, '#ffead18c')
    grad.addColorStop(1, '#ffead100')
    g.fillStyle = grad
    g.fillRect(0, y * h - 14, w, 34)
  }
}
export function sheet(kind: Kind, accepted = true) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!
  const issue = kind === 'issue' || kind === 'service'
  const w = (c.width = issue ? 800 : 1160),
    h = (c.height = issue ? 512 : 746)
  fill(g, issue ? '#e7ddba' : '#f6eed1', 0, 0, w, h)
  if (kind === 'service') {
    fill(g, '#b98b48', 0, 0, w, h)
    fill(g, '#e4cf96', 9, 8, w - 18, h - 16)
    border(g, rule, 22, 22, w - 44, h - 44, 3)
    ink(g, 'V–02   /   隔 离 复 检', 388, 85, 46, '#75271d', 662, font)
    for (const y of [135, 208, 292, 376, 454]) line(g, rule, 2, 39, y, w - 39, y)
    ink(g, '1998. 7.17　22:51　　　陈建平　041', 399, 172, 32, rule, 668, mono)
    ink(g, '两边都关了。表针归零。', 391, 251, 44, navy, 672, hand)
    ink(g, '管子里还是两下，隔一会儿刮一声。', 402, 334, 44, navy, 682, hand)
    ink(g, '去 05 总台，要昨晚的录音。', 384, 416, 45, navy, 659, hand)
    const r = seeded(191)
    for (let i = 0; i < 17; i++) {
      const x = i % 2 ? 45 + r() * 16 : 754 + r() * 16,
        y = r() * h,
        a = 7 + r() * 17
      const d = g.createRadialGradient(x, y, 0, x, y, a)
      d.addColorStop(0, '#96683808')
      d.addColorStop(0.89, '#8b54262f')
      d.addColorStop(1, '#91532d00')
      g.fillStyle = d
      g.fillRect(x - a, y - a, 2 * a, 2 * a)
    }
  } else if (kind === 'dispatch') {
    ink(g, '市 立 游 泳 馆　 /　 保 卫 科', 255, 52, 29, rule, 393, font)
    ink(g, '1998.07.18   06:40', 823, 53, 30, rule, 399, mono)
    ink(g, '夜 班 查 访 单', w / 2 - 15, 132, 61, rule, 805, font)
    for (const yy of [177, 183, 259, 348, 442, 536, 621, 627])
      line(g, rule, 2, 44, yy, yy > 264 && yy < 619 ? 865 : w - 44, yy)
    for (const x of [44, 198, 865, w - 44]) line(g, rule, 2, x, 177, x, 627)
    const log = [
      ['接 班', '许　川　  ／　  录像取证'],
      ['16 日', '封了四年的 00 号池，夜里报了险。'],
      ['17 日', '陈建平下去查，至今未归。'],
      ['钥 匙', '04 更衣室　17 号柜　备用'],
      ['交 回', '现场原带送 05 总台。自盖收讫章。'],
    ]
    for (const [i, [l, r]] of log.entries()) {
      const yy = [222, 304, 396, 493, 579][i]
      ink(g, l, 118, yy, 38, rule, 116, font)
      g.save()
      g.translate(527, yy)
      g.rotate(0.008 * Math.sin(i * 9.37))
      ink(g, r, 0, 0, 43, navy, 622, hand)
      g.restore()
    }
    ink(g, '附　件', 991, 222, 33, rule, 178, font)
    fill(g, '#81522e19', 886, 276, 210, 328)
    ink(g, '注　05 总台自 94 年撤岗。', 313, 680, 34, red, 518, font)
    barcode(g, 677, 649, 195, 33, 17, rule)
    ink(g, 'AV 17　　  98 / 07', 771, 701, 20, rule, 215, mono)
    seal(g, 994, 670, '门　卫')
  } else if (issue) {
    ink(g, '市立游泳馆    /    保卫科', 201, 41, 28, rule, 331, font)
    ink(g, 'No.  041', 664, 45, 35, red, 196, mono)
    ink(g, '调 查 员 领 用 存 根', w / 2, 105, 52, rule, 676, font)
    for (const yy of [150, 155, 222, 292, 362, 434, 439]) line(g, rule, 2, 38, yy, w - 38, yy)
    for (const x of [38, 191, w - 38]) line(g, rule, 2, x, 151, x, 438)
    for (const [i, key, val] of [
      [0, '7 月 16', '23:10:32　封池后收到求救'],
      [1, '7 月 17', '陈建平　查 00 分机来电'],
      [2, '领　用', '04 机、红绳铜牌 041'],
      [3, '转　存', 'B1　06 资料室　　18 日零时'],
    ] as const) {
      const y = 188 + 69.7 * i
      ink(g, key, 115, y, 31, rule, 132, font)
      ink(g, val, 476, y, 39, navy, 528, hand)
    }
    ink(g, '第二联　随带存放', 201, 474, 25, rule, 296, font)
    seal(g, 650, 455, '转  存')
  } else {
    ink(g, '市 立 游 泳 馆　 /　 保 卫 科', 262, 49, 28, rule, 473, font)
    ink(g, '1998.07.18    05 号总台', 891, 48, 29, rule, 411, mono)
    ink(g, '夜 班 事 故 续 报', w / 2, 122, 57, rule, 765, font)
    for (const yy of [176, 182, 258, 339, 420, 501, 588, 594]) line(g, rule, 2, 48, yy, w - 48, yy)
    for (const x of [48, 281, w - 48]) line(g, rule, 2, x, 176, x, 594)
    const entries = [
      ['7 月 16 日', '23:10:32　00 来电。两下，停顿，刮响。'],
      ['7 月 17 日', '23:10:32　陈建平下水，铜牌撞上扶栏。'],
      ['核　对', '连末尾的刮声都一样。总机早收了一天。'],
      ['处　置', '00 呼救线已切离。封池，转水上搜救组。'],
      ['移　交', '原带、041 号铜牌。陈建平未归。'],
    ]
    entries.forEach(([l, r], j) => {
      const yy = 219 + j * 81
      ink(g, l, 165, yy, 37, rule, 208, font)
      g.save()
      g.translate(693, yy)
      g.rotate(0.004 * Math.cos(3.11 * j))
      ink(g, r, 0, 0, 41, navy, 783, hand)
      g.restore()
    })
    ink(g, '交接人　 许　川', 252, 662, 39, navy, 335, hand)
    barcode(g, 487, 625, 235, 39, 41, rule)
    ink(g, 'AV 04   /   980718  017', 605, 688, 17, rule, 247, mono)
    if (accepted) seal(g, 935, 647, '收  讫')
    else ink(g, '签收_____________', 928, 650, 33, rule, 303, font)
  }
  aged(g, w, h)
  return c
}
export function paper(kind: Kind, width: number, height: number) {
  const issue = kind === 'issue'
  const tex = new T.CanvasTexture(sheet(kind, issue))
  tex.anisotropy = 4
  const geo = new T.PlaneGeometry(width, height, 29, 22)
  const p = geo.getAttribute('position'),
    uv = geo.getAttribute('uv')
  const slope = new Float32Array(uv.count)
  for (let j = 0; j < p.count; j++) {
    const u = uv.getX(j),
      v = uv.getY(j)
    const fold = Math.abs(v - 0.73) + Math.abs(v - 0.321)
    const d = 0.0012 * fold + 0.0006 * Math.sin(u * 9.2 + 0.5 * v) + 0.0031 * (u ** 12 + (1 - u) ** 10)
    p.setZ(j, d + (issue ? 0.007 : 0.003) * Math.pow(v, 4) * Math.sin(6.5 * u))
    slope[j] = 0.96 + 0.122 * Math.sin(6.55 * u - 1.3) + 0.058 * Math.cos(12.17 * v)
  }
  geo.setAttribute('shade', new T.BufferAttribute(slope, 1))
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { stock: { value: tex }, light: { value: issue ? 0.486 : 0.624 } },
    vertexShader:
      'attribute float shade;varying vec2 st; varying float a;void main(){st=uv;a=shade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform sampler2D stock;uniform float light;varying vec2 st;varying float a;void main(){vec3 c=texture2D(stock,st).rgb;gl_FragColor=vec4(pow(c,vec3(2.14))*a*light*vec3(1.,.938,.793),1.);}',
  })
  const mesh = new T.Mesh(geo, material)
  let done = issue
  return {
    mesh,
    accept(value: boolean) {
      if (done === value) return
      done = value
      tex.image = sheet(kind, done)
      tex.needsUpdate = true
    },
  }
}
