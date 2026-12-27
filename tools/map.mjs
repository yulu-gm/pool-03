// Export an optional floor plan from the same walls and camera bookmarks as the experience.
import { buildPlan } from '../src/plan.ts'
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
  H = 2314,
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
    '" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif"><title>03 号池 · 夜班交接</title><desc>上方为北。A 到 R 标示 18 处取景起点。月池与旅馆之间乘电梯往返。</desc>'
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
for (const [i, [x, z, yaw]] of shots.entries()) {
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
  ['办公区 · 入口', '沿黄墙走，记住地毯的颜色。'],
  ['更衣室 · 淋浴间', '南边有一道挂着彩旗的门。'],
  ['办公区 · 长廊', '听到拖拽声，先停下来。'],
  ['01 号池 · 高台', '尽头的台阶可以走上去。'],
  ['浸水办公区', '沿着水里的柱廊走。'],
  ['B1 · 地下停车层', '留意停车位旁的方柱。'],
  ['02 · 管道间', '红色阀门可以转动。'],
  ['05 · 客房走廊', '看清门牌，再找出去的路。'],
  ['05 · 旅馆大堂', '前台对面是电梯，按 X 叫梯。'],
  ['FUN · 宴会厅', '数一数桌上的蜡烛。'],
  ['！ · 疏散长廊', '红灯下有两条横廊通往旅馆。'],
  ['00 · 月池', '走进电梯，按 X 抵达月池。'],
  ['188 · 采光中庭', '听见敲击声时，抬头。'],
  ['05 · 循环楼梯', '拐过楼梯平台，再看层号。'],
  ['06 · 停电通道入口', '向北走到卷帘门前，按 X 升起。'],
  ['END · 录像资料室', '在长桌前按 X 回看磁带。'],
]
for (const [i, [name, hint]] of labels.entries()) {
  const y = 356 + i * 89.45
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
t(77, 2262, 'POOL 03    /    AFTER HOURS', 18, dim, 610, 'letter-spacing="3"')
t(1682, 2262, '场馆导览     02.10', 18, dim, 600, right + ' letter-spacing="3"')
push('</svg>')
mkdirSync('docs', { recursive: true })
mkdirSync('dist', { recursive: true })
writeFileSync('docs/plan.svg', out.join('\n'))
writeFileSync('dist/POOL-03-map.svg', out.join('\n'))
