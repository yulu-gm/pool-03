// Export an optional floor plan from the same walls and camera bookmarks as the experience.
import {
  entry,
  mallWalls,
  flights,
  palms,
  trees,
  widthOf,
  startX,
  CZ,
  JOIN,
  PORT,
  BAY,
  tenantOpen,
} from '../src/galleria/plan.ts'
import { mallMarks, marketMap } from '../src/galleria/map.ts'
import { buildPlan } from '../src/plan.ts'
import { servicePlan, upperLabels, notes } from '../src/floorplan.ts'
import { ramp, walls } from '../src/levels.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/simulation.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  packages: 'external',
  outfile: 'bake/tmp/sim.mjs',
})
const { shots } = await import('../bake/tmp/sim.mjs')
const plan = buildPlan()
const out = []
const push = (s) => out.push(s)
const ink = '#172e31',
  dim = '#466163',
  sea = '#83cdc6',
  tile = '#e4ebe5',
  paper = '#e9d4a1',
  hot = '#bf4626',
  stone = '#22393d',
  page = '#faf9f3'
const garage = '#bac5c2',
  plant = '#ceb9a3',
  alert = '#e29f93',
  velvet = '#d8b9a3',
  rose = '#e9c7c6',
  gold = '#ebbc4c'
const W = 1760,
  H = 4583,
  S = 17.02
const X = (x) => +(80 + (x + 10) * S).toFixed(2)
const Y = (z) => +(221 + (z + 55.96) * S).toFixed(2)
const rect = (x, y, w, h, fill, m = '') =>
  push(
    '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w.toFixed(2) +
      '" height="' +
      h.toFixed(2) +
      '" fill="' +
      fill +
      '" ' +
      m +
      '/>'
  )
const area = ([x0, x1, z0, z1], c, m = '') =>
  rect(X(x0), Y(z0), Math.max(1.3, X(x1) - X(x0)), Math.max(1.3, Y(z1) - Y(z0)), c, m)
const circle = (x, y, r, fill, m = '') =>
  push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + m + '/>')
const line = (a, b, c, d, color, width = 1) =>
  push(
    '<path d="M' + a + ' ' + b + 'L' + c + ' ' + d + '" stroke="' + color + '" stroke-width="' + width + '"/>'
  )
const t = (x, y, v, size = 18, color = ink, weight = 500, more = '') =>
  push(
    '<text x="' +
      x +
      '" y="' +
      y +
      '" font-size="' +
      size +
      '" fill="' +
      color +
      '" font-weight="' +
      weight +
      '" ' +
      more +
      '>' +
      v +
      '</text>'
  )
const right = 'text-anchor="end"',
  mid = 'text-anchor="middle"'
const mark = (i, x, y) => {
  const col = i === 0 ? hot : i === 13 ? '#214c75' : ink
  circle(x, y, 18.5, col, 'stroke="' + page + '" stroke-width="2.2"')
  t(x, y + 6.8, String.fromCharCode(65 + i), 19, page, 700, mid)
}
push(
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    W +
    '" height="' +
    H +
    '" viewBox="0 0 ' +
    W +
    ' ' +
    H +
    '" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif"><title>03 号池 · 夜班交接</title><desc>上方为北。A 至 S 为下层机位。楼上九个机位分列在下方两张平面图。装卸坡道与南楼梯可以步行往返。下方附潮汐广场两层平面图。</desc>'
)
push(
  '<defs><pattern id="grid" width="85.1" height="85.1" x="80" y="221" patternUnits="userSpaceOnUse"><path d="M85.1 0H0V85.1" fill="none" stroke="#264d49" stroke-opacity=".14" stroke-width="1.2"/></pattern><pattern id="high" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#d9e2e1"/><path fill="none" stroke="#a5b8b6" stroke-width="1.2" d="M0 9L9 0"/></pattern><pattern id="plant" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#344547"/><path d="M0 7L7 0" stroke="#516867" stroke-width="1.15"/></pattern></defs>'
)
rect(0, 0, W, H, page)
rect(77, 64, 10, 78, hot)
t(118, 129, '03 号池', 64, ink, 700)
t(437, 122, '夜班交接', 33, dim, 530, 'letter-spacing="8"')
t(1682, 90, '1998. 7.18', 28, ink, 660, right + ' letter-spacing="4"')
t(1682, 136, '场馆平面图    /    拍摄位置索引', 21, dim, 500, right + ' letter-spacing="3"')
line(77, 175, 1682, 175, ink, 2.2)
area([-10, 31.98, -30.56, 26.32], tile)
area([-10, 20.48, -53.56, -30.56], tile)
for (const r of plan.offices) area(r, paper)
area([36.91, 62.12, -55.96, -37.17], '#dfcdb2')
area([36.91, 62.12, -37.17, -30.16], '#8eaaa8')
area([31.96, 62.12, -30, 5.16], garage)
area([31.96, 56.74, 5.16, 26.16], plant)
area([56.74, 60.34, 5.16, 44.32], alert)
for (const z of [28, 42.6]) area([50.26, 56.74, z - 1.68, z + 1.68], alert)
area([-10, 9.62, 26.16, 44.32], rose)
area([9.62, 50.26, 26.16, 44.32], velvet)
area([10.16, 20.74, 29.94, 40.7], tile)
area([36.59, 46.98, 29.94, 40.7], garage)
area([21.34, 32.62, -55.96, -30.68], '#bbc6d2')
for (const r of plan.water) area(r, r[0] > 21 ? '#89b1cc' : sea)
area([-10, 20.48, -53.56, -48.44], 'url(#high)')
for (const [a, b, c, d, h] of plan.steps) {
  if (d - c > 0.52) continue
  area([a, b, c, d], h >= -0.115 ? '#d5dfdc' : '#a6d9d2', 'stroke="#637e7f" stroke-width=".6"')
}
for (const z of [-43.32, 35.32]) {
  area([32.62, 35.64, z - 1.35, z + 1.35], gold)
  t(X(34.21), Y(z) + 6, '梯', 18, ink, 670, mid)
}
rect(X(-10), Y(-55.96), X(62.12) - X(-10), Y(44.32) - Y(-55.96), 'url(#grid)')
area(ramp, '#c6905a')
for (const wall of walls[0]) area(wall, stone)
for (const [a, b, c, d] of plan.walls) area([a, b, c, d], b - a > 2 && d - c > 2 ? 'url(#plant)' : stone)
for (const {
  p: [x, , z],
  kind,
} of plan.sets) {
  if (kind === 'guestDoor') area([x - 0.644, x + 0.644, z - 0.12, z + 0.12], '#915539')
  if (kind === 'stop') area([x - 0.76, x + 0.76, z - 0.08, z + 0.08], '#758982')
}
for (const [x, z, name] of [
  [47.16, -51.75, '带'],
  [47.16, -33.55, '闸'],
  [39.78, 17.73, '阀'],
  [-1.44, 36.14, '烛'],
  [23.56, 35.39, '铃'],
]) {
  circle(X(x), Y(z), 15, gold, 'stroke="' + ink + '" stroke-width="1.5"')
  t(X(x), Y(z) + 5.2, name, 16, ink, 700, mid)
}
for (const [i, [x, z, yaw]] of shots.slice(0, 19).entries()) {
  const xx = X(x),
    yy = Y(z)
  push(
    '<g transform="translate(' +
      xx +
      ' ' +
      yy +
      ') rotate(' +
      (-yaw * 180) / Math.PI +
      ')"><path d="M0 -34L-7.2 -22H7.2Z" fill="' +
      (i ? ink : hot) +
      '" stroke="' +
      page +
      '" stroke-width="1.5"/></g>'
  )
  mark(i, xx, yy)
}
for (const [x, z] of [
  [-10, -53.56],
  [32.62, -55.96],
  [62.12, -55.96],
  [-10, 44.32],
  [60.34, 44.32],
]) {
  const dx = x === -10 ? -1 : 1,
    dz = z === 44.32 ? 1 : -1
  line(X(x) + dx * 10, Y(z), X(x) + dx * 23, Y(z), dim)
  line(X(x), Y(z) + 10 * dz, X(x), Y(z) + 23 * dz, dim)
}
// B1 east wall, same clear width as the pair of swinging doors.
area([JOIN - 0.34, JOIN + 0.54, CZ - PORT, CZ + PORT], garage)
line(X(JOIN - 0.72), Y(CZ), X(JOIN + 1.28), Y(CZ), hot, 5.2)
push('<path d="M' + X(JOIN + 1.31) + ' ' + Y(CZ) + 'l-10 -10v20z" fill="' + hot + '"/>')
// Keep the scale clear of the north-east stacks.
t(869, 91, 'N', 20, ink, 690, mid)
push('<path fill="' + ink + '" d="M869 98l-14 42 14-8 14 8z"/>')
for (const i of [0, 1, 2]) t(937 + S * i * 5, 102, String(i * 5) + (i === 2 ? ' m' : ''), 16, dim, 560)
rect(937, 117, S * 5, 13, ink)
rect(937 + S * 5, 117, S * 5, 13, page, 'stroke="' + ink + '" stroke-width="1.4"')
t(1169, 102, '每格 5 米', 17, dim)
t(1169, 133, '三角指向初始视线', 17, dim)
const col = 1374
line(1346, 224, 1346, 1930, '#a4b5af', 1.3)
t(col, 256, '取景点', 30, ink, 680)
t(col, 298, '按 Tab 点选，或在暂停菜单中前往。', 17.8, dim)
const labels = [
  ['03 号池 · 起点', '沿着扶手走下水。'],
  ['02 号池 · 天井', '看看水面上逆行的波纹。'],
  ['办公区 · 入口', '访客铜牌柜就在 B1 指示牌旁。'],
  ['更衣室 · 淋浴间', '南边有一道挂着彩旗的门。'],
  ['办公区 · 长廊', '听到拖拽声，先停下来。'],
  ['01 号池 · 高台', '尽头的台阶可以走上去。'],
  ['浸水办公区', '沿着水里的柱廊走。'],
  ['B1 · 地下停车层', '东墙通往潮汐广场，详见末页。'],
  ['02 · 管道间', 'P–02 回流泵在蒸汽阀旁。'],
  ['05 · 客房走廊', '看清门牌，再找出去的路。'],
  ['05 · 旅馆大堂', '前台对面是电梯，按 X 叫梯。'],
  ['FUN · 宴会厅', '数一数桌上的蜡烛。'],
  ['！ · 疏散长廊', '红灯下有两条横廊通往旅馆。'],
  ['00 · 月池', '走进电梯，按 X 抵达月池。'],
  ['188 · 采光中庭', '听见敲击声时，抬头。'],
  ['05 · 循环楼梯', '拐过楼梯平台，再看层号。'],
  ['B1 · BAY 06 号卷帘', '升起卷帘门，沿通道向北走。'],
  ['B1 · 录像资料室', '在长桌前按 X 回看磁带。'],
  ['B1 · 装卸坡道', '沿黄线登上 06 交换层。'],
]
for (const [i, [name, hint]] of labels.entries()) {
  const y = 351 + i * 85.18
  mark(i, col + 19, y)
  t(col + 56, y + 7, name, 22.3, ink, 640)
  t(col + 56, y + 43, hint, 17.5, dim)
}
line(77, 1984, 1682, 1984, ink, 1.9)
const legend = [
  [sea, '水面'],
  [tile, '瓷砖'],
  [paper, '地毯'],
  [garage, '车库与楼梯'],
  [plant, '管道间'],
  [alert, '疏散通道'],
  [velvet, '旅馆'],
  [rose, '宴会厅'],
  ['#8eaaa8', '停电通道'],
  ['#dfcdb2', '资料室'],
  [gold, '互动点'],
]
for (const [i, [c, name]] of legend.entries()) {
  const x = 78 + i * 148
  rect(x, 2026, 31, 23, c, 'stroke="#19363c" stroke-opacity=".24"')
  t(x + 47, 2046, name, 19, dim, 540)
}
for (const [i, [title, detail]] of [
  ['行走与拍摄', 'WASD 行走，鼠标环视。按 P 拍照，按 R 录像。'],
  ['观察实体', '对准约一秒，按 I 查看磁带。F 可打开补光。'],
  ['安静漫游', '按 Esc 打开菜单，在「实体」中选择关闭。'],
].entries()) {
  const x = 78 + i * 555
  t(x, 2125, title, 22, ink, 650)
  t(x, 2166, detail, 19, dim)
}
line(77, 2215, 1682, 2215, ink, 1.8)
t(77, 2273, '上层巡检图', 37, ink, 670)
t(1682, 2270, '06   /   07      •      SERVICE   FLOORS', 20, dim, 610, right + ' letter-spacing="3"')
line(77, 2302, 1682, 2302, ink, 1.4)
line(724, 2324, 724, 3420, '#a4b5af', 1.3)
for (const deck of [1, 2]) {
  const lower = deck === 1,
    x0 = lower ? 77 : 785,
    y0 = 2364
  const s = lower ? 15.22 : 21.24
  const u = (x) => +(x0 + (lower ? 110 + (x - 32.84) * s : 51 + (x - 10.38) * s)).toFixed(2)
  const v = (z) => +(y0 + 51 + (z + (lower ? 23.04 : -12.13)) * s).toFixed(2)
  t(x0, y0, lower ? '06　电话交换层' : '07　设备走廊与连桥', 29, ink, 680)
  t(lower ? 673 : 1682, y0, lower ? '+ 4.08 m' : '+ 8.16 m', 22, dim, 610, right)
  const service = ([x, X, z, Z], c) =>
    rect(u(x), v(z), Math.max(1.53, s * (X - x)), Math.max(1.53, s * (Z - z)), c)
  servicePlan(deck, service, ['#b5cabe', '#a8c2cc', '#be905c', ink, '#40666b', '#e1e6e0'])
  const names = lower
    ? [
        [27, 49.1, -4.9, 0],
        [19, 31.6, 11.8, 0],
        [22, 47.83, 19.93, 1],
        [20, 31.78, 21.53, 0],
        [23, 47.84, 35.85, 1],
      ]
    : [
        [21, 15.54, 38.48, 2],
        [24, 30.36, 14.04, 0],
        [25, 25.04, 24.04, 2],
        [26, 42.77, 27.49, 2],
      ]
  for (const [id, x, z, dir] of names) {
    const [px, pz, , label] = upperLabels[deck].find((q) => q[4] === id)
    const w = label === '交换机房' ? 96 : label.length * 21 + 21
    const cx = u(x) + (dir === 0 ? -w * 0.5 : dir === 1 ? w * 0.5 : 0)
    const cy = v(z)
    line(u(px), v(pz), cx, cy, dim, 1.63)
    circle(u(px), v(pz), 6, hot, 'stroke="' + page + '" stroke-width="1.7"')
    rect(cx - w * 0.5, cy - 16, w, 32, page)
    t(cx, cy + 6.2, label, 19, ink, 680, mid)
  }
  for (const [x, z, txt] of notes[deck]) {
    const w = txt.length * 11 + 11
    rect(u(x) - w * 0.5, v(z) - 13, w, 25, ink)
    t(u(x), v(z) + 5, txt, 15.5, page, 620, mid)
  }
  const x = x0 + 5,
    y = lower ? 2443 : 2452
  rect(x, y, s * 5, 6, ink)
  rect(x + s * 5, y, s * 5, 6, garage)
  t(x, y + 32, '10 m', 16, dim, 620)
}
line(785, 3085, 1682, 3085, '#a4b5af', 1.5)
t(785, 3144, '从车库出发', 25, ink, 670)
t(785, 3189, 'S 点往南是装卸坡道。到顶后向右转，沿中继走廊向南。', 22, dim)
t(785, 3229, '从机房前往西南角的采光楼梯，上至 07 层。', 22, dim)
t(785, 3301, '沿 188 中庭返回', 25, ink, 670)
t(785, 3346, '设备走廊的西端有两道门，隔着中庭能看到另一侧的窗户。', 22, dim)
t(785, 3386, '从连桥回到走廊，向东走到南楼梯。下两层即是 05 层客房。', 22, dim)
line(77, 3468, 1682, 3468, ink, 1.8)
t(77, 3526, '潮汐广场', 37, ink, 670)
t(1682, 3523, 'B1   /   EAST      •      TIDELINE   MALL', 20, dim, 610, right + ' letter-spacing="3"')
line(77, 3555, 1682, 3555, ink, 1.4)
line(871, 3581, 871, 4270, '#a4b5af', 1.3)
for (const f of [0, 1]) {
  const left = f ? 909 : 77,
    rightEdge = f ? 1682 : 833
  const first = f ? -22 : startX,
    s = (rightEdge - left) / (38 - first)
  const u = (x) => +(left + (x - first) * s).toFixed(2)
  const v = (z) => +((f ? 3942 : 3865) + z * s).toFixed(2)
  const fill = ([x, X, z, Z], c) =>
    rect(u(x), v(z), Math.max(1.7, +((X - x) * s).toFixed(2)), Math.max(1.7, +((Z - z) * s).toFixed(2)), c)
  const label = (x, z, name, color = ink, size = 18) => {
    const w = name.length * size + 16
    rect(u(x) - w * 0.5, v(z) - 14, w, 28, page, 'rx="2"')
    t(u(x), v(z) + 6, name, size, color, 660, mid)
  }
  t(left, 3615, f ? '二层　回廊与影院' : '一层　喷泉大厅与地下商街', 29, ink, 680)
  t(rightEdge, 3615, f ? '+ 5.20 m' : '± 0.00 m', 22, dim, 610, right)
  if (!f) {
    for (const r of entry) fill(r, garage)
    marketMap(fill, '#cbdad5', '#bb8658', '#f6e4ce', '#99b2af')
    label(5, 29, '−4.40 m   地下商街', dim, 16)
  }
  for (const s of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      if (tenantOpen(f, s, i)) continue
      const x = (i - 0.5) * BAY
      rect(
        u(x),
        v(s === 1 ? 13 : -21),
        u(x + BAY) - u(x),
        v(8) - v(0),
        '#e6e4dc',
        'stroke="#b7b8ae" stroke-width="1.6"'
      )
      line(u(x + 0.9), v(s * 14), u(x + BAY - 0.9), v(s * 20), '#c7c5bc', 1.5)
    }
  fill([-22, 22, -13, 13], tile)
  fill([22, 38, -13, 13], f ? rose : paper)
  if (f) {
    fill([-13.2, 13.2, -21, -13], velvet)
    fill([-16, 16, -7.4, 7.4], 'url(#high)')
    label(0.2, 0, '中庭上空', dim)
  } else {
    fill([-13.2, -4.4, -21, -13], velvet)
    fill([4.4, 13.2, -21, -13], velvet)
    fill([4.4, 13.2, 13, 21], paper)
  }
  for (const r of mallWalls[f]) fill(r, stone)
  for (const r of flights) {
    const x = r.side > 0 ? r.lo : -r.hi
    fill([x, x + r.hi - r.lo, r.v - r.half, r.v + r.half], '#bc8655')
    for (let i = 0; i < r.steps; i++) {
      const at = x + i * widthOf(r) + (i >= r.steps / 2 ? r.landing : 0)
      line(u(at), v(r.v - r.half), u(at), v(r.v + r.half), page, 1)
    }
    if (r.side > 0) label(10.8, r.v, '东梯', ink, 16)
    else if (!f) label(-10.8, r.v, '扶梯', ink, 16)
  }
  for (const [x, z] of f ? trees : palms) circle(u(x), v(z), s * 0.82, '#62856e')
  if (!f) {
    circle(u(0), v(0), s * 2.8, '#578283')
    circle(u(0), v(0), s * 1.1, tile)
    line(u(-36.5), v(4), u(-40), v(7.55), dim, 1.62)
    circle(u(-36.5), v(4), 4.7, hot)
    label(-40, 9, '西门电话', dim, 16)
  }
  for (const [x, z, level, name] of mallMarks) {
    if (level === f) label(name === '喷泉大厅' ? -6.16 : x, z, name)
  }
  for (const [x, z, mark] of f
    ? [[23.38, 0, '映']]
    : [
        [-8.8, -14.02, '灯'],
        [8.1, -19.52, '针'],
      ]) {
    circle(u(x), v(z), 12, gold, 'stroke="' + ink + '" stroke-width="1.5"')
    t(u(x), v(z) + 5.1, mark, 14.3, ink, 690, mid)
  }
  rect(left, 4240, s * 5, 6, ink)
  rect(left + s * 5, 4240, s * 5, 6, garage)
  t(left + 10 * s + 15, 4250, '10 m', 17, dim, 610)
  t(rightEdge, 4251, f ? '此层货梯仅供运货' : '灰色斜线标出停业店面', 18, dim, 530, right)
}
line(77, 4301, 1682, 4301, '#a4b5af', 1.5)
for (const [i, [title, first, second]] of [
  ['停车层东门', '从 H 点向东，穿过双扇门。', '沿联络道拐两次弯，等大厅来电。'],
  ['北侧店铺', '冲印店的灯箱和唱片行的唱针', '都可以按 X 操作。沿扶梯上二楼。'],
  ['影院试映', '从灯牌两侧进入，留意票房的开关。', '沿东梯下楼，回到西门的公用电话旁。'],
].entries()) {
  const x = 77 + i * 555
  t(x, 4354, title, 24, ink, 670)
  t(x, 4396, first, 20, dim)
  t(x, 4430, second, 20, dim)
}
line(77, 4485, 1682, 4485, ink, 1.8)
t(77, 4527, 'PORT ALDER    /    POOL 03', 18, dim, 610, 'letter-spacing="3"')
t(1682, 4527, '场馆导览     06.00', 18, dim, 600, right + ' letter-spacing="3"')
push('</svg>')
mkdirSync('docs', { recursive: true })
mkdirSync('dist', { recursive: true })
writeFileSync('docs/plan.svg', out.join('\n'))
writeFileSync('dist/POOL-03-map.svg', out.join('\n'))
