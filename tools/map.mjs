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
const push = s => out.push(s)
const ink = '#233438',
  muted = '#52676a',
  water = '#82cdc5',
  deck = '#e8ebe6',
  carpet = '#e1cd9f',
  start = '#bc422e',
  rock = '#24373a',
  page = '#f9f8f2'
const W = 1192,
  H = 1580,
  S = 16.4
const X = x => (78 + (x + 10) * S).toFixed(2) * 1
const Y = z => (174 + (z + 53.56) * S).toFixed(2) * 1
const rect = (x, y, w, h, fill, m = '') =>
  push(
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '" ' + m + '/>'
  )
const area = ([x0, x1, z0, z1], c, m = '') => rect(X(x0), Y(z0), X(x1) - X(x0), Y(z1) - Y(z0), c, m)
const circle = (x, y, r, fill, m = '') =>
  push('<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + m + '/>')
const line = (a, b, c, d, color, width = 1) =>
  push(
    '<path d="M' +
      a +
      ' ' +
      b +
      'L' +
      c +
      ' ' +
      d +
      '" stroke="' +
      color +
      '" stroke-width="' +
      width +
      '"/>'
  )
const t = (x, y, value, size = 18, color = ink, weight = 500, more = '') =>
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
      value +
      '</text>'
  )
const mark = (n, x, y) => {
  const col = n ? ink : start
  circle(x, y, 17, col, 'stroke="' + page + '" stroke-width="2"')
  t(x, y + 6.2, String.fromCharCode(65 + n), 17, 'white', 700, 'text-anchor="middle"')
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
    '" font-family="Arial, PingFang SC, Microsoft YaHei, sans-serif"><title>03 号池 · 平面图与拍摄位置</title><desc>图上方沿场景负 Z 轴。A 到 G 标示暂停菜单的七处落点。</desc>'
)
push(
  '<defs><pattern id="grid" width="82" height="82" x="78" y="174" patternUnits="userSpaceOnUse"><path d="M82 0H0V82" fill="none" stroke="#67827b" stroke-opacity=".12" stroke-width="1.3"/></pattern><pattern id="high" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#d9e2e1"/><path fill="none" stroke="#c1cfce" stroke-width="1" d="M0 8L8 0"/></pattern></defs>'
)
rect(0, 0, W, H, page)
rect(76, 55, 8, 60, start)
t(108, 108, '03 号池', 49, ink, 690)
t(362, 104, '游泳馆与辅助用房', 25, muted, 500)
t(1116, 78, '1998. 7.18', 21, ink, 650, 'text-anchor="end" letter-spacing="3"')
t(1116, 112, '拍摄位置索引', 18, muted, 500, 'text-anchor="end" letter-spacing="3"')
line(76, 139, 1116, 139, ink, 2)
area([-10, 31.8, -30.56, 26], deck)
area([-10, 20.48, -53.56, -30.56], deck)
for (const r of plan.offices) area(r, carpet)
for (const r of plan.water) area(r, water)
area([-10, 20.48, -53.56, -48.44], 'url(#high)')
for (const [a, b, c, d, h] of plan.steps.slice(1)) {
  if (d - c > 0.52) continue
  area([a, b, c, d], h >= -0.115 ? '#d5dfdc' : '#a6d9d2', 'stroke="#637e7f" stroke-width=".54"')
}
rect(X(-10), Y(-53.56), X(31.8) - X(-10), Y(26) - Y(-53.56), 'url(#grid)')
for (const r of plan.walls) area(r, rock)
for (const [x, z] of [
  [-10, -53.56],
  [20.48, -53.56],
  [31.8, -30.56],
  [-10, 26],
  [31.8, 26],
]) {
  const dx = x === -10 ? -1 : 1,
    dz = z === 26 ? 1 : -1
  line(X(x) + dx * 10, Y(z), X(x) + dx * 20, Y(z), muted)
  line(X(x), Y(z) + 10 * dz, X(x), Y(z) + 20 * dz, muted)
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
      ')"><path d="M0 -32L-7 -21H7Z" fill="' +
      (i ? ink : start) +
      '" stroke="' +
      page +
      '" stroke-width="1.5"/></g>'
  )
  mark(i, xx, yy)
}
const right = 831
t(right, 206, '快速前往', 26, ink, 650)
t(right, 243, '按 Esc 后，在「前往」中选择。', 17, muted)
const names = [
  '03 号池 · 起点',
  '02 号池 · 天井',
  '办公区 · 入口',
  '更衣室 · 淋浴间',
  '办公区 · 长廊',
  '01 号池 · 高台',
  '浸水办公区',
]
const details = [
  '沿正前方的扶手走下台阶。',
  '从天窗下望向远处的高台。',
  '回头可看到 03 号池的侧廊。',
  '向左穿过水池可到淋浴隔间。',
  '往前走，留意两侧的岔路。',
  '登上台阶，右侧还有一条楼梯。',
  '左转穿过水中的柱廊。',
]
for (const [i, name] of names.entries()) {
  const y = 301 + i * 89
  mark(i, right + 16, y)
  t(right + 50, y + 6, name, 21, ink, 620)
  t(right, y + 44, details[i], 16.5, muted)
}
line(right, 932, 1116, 932, '#9daba7')
t(right, 985, '地面与结构', 24, ink, 640)
for (const [i, [c, l]] of [
  [water, '浅水区'],
  [deck, '瓷砖地面'],
  [carpet, '办公区地毯'],
  ['url(#high)', '高台'],
  [rock, '墙体、隔断与立柱'],
].entries()) {
  const y = 1028 + i * 43
  rect(right, y - 16, 32, 22, c, 'stroke="#39595e" stroke-opacity=".19"')
  t(right + 52, y + 2, l, 18, muted)
}
line(right, 1245, 1116, 1245, '#9daba7')
t(right, 1290, '小三角指向初始视线。', 17, muted)
t(right, 1324, '图上方为场景的 −Z 方向。', 17, muted)
t(right, 1358, '每格 5 米，小件设施已省略。', 17, muted)
t(right, 1435, '0', 16, ink, 600)
t(right + S * 5 - 5, 1435, '5', 16, ink, 600)
t(right + S * 10 - 10, 1435, '10 m', 16, ink, 600)
rect(right, 1450, S * 5, 13, ink)
rect(right + S * 5, 1450, S * 5, 13, page, 'stroke="' + ink + '" stroke-width="1.5"')
line(76, 1520, 1116, 1520, ink, 1.6)
t(76, 1553, 'POOL 03    /    LOCATION PLAN', 15, muted, 600, 'letter-spacing="3"')
t(1116, 1553, '场景示意图', 15, muted, 600, 'text-anchor="end" letter-spacing="2"')
push('</svg>')
mkdirSync('docs', { recursive: true })
writeFileSync('docs/plan.svg', out.join('\n'))
