import { CX, CZ, entry, flights, mallWalls, palms, trees, widthOf } from './plan.ts'
import {
  subwaySlabs,
  lowerRuns,
  top,
  toe,
  pairs,
  spindle,
  throat,
  shafts,
  north,
  south,
} from './marketPlan.ts'
import type { AABB } from '../plan'

const scale = 10.5
const X = (x: number) => 489 + scale * x
const Y = (z: number, level: number) => 297 + level * 669 + scale * z
export const mallMapX = (x: number) => X(x - CX)
export const mallMapY = (z: number, f: number) => Y(z - CZ, f)
export const mallMarks: [number, number, number, string, number][] = [
  [-38.4, -3.98, 0, '停车层', 32],
  [-6, 1.4, 0, '喷泉大厅', 28],
  [-8.8, -17, 0, '冲印店', 31],
  [8.8, -17, 0, '唱片行', 36],
  [8.8, 17, 0, '游艺厅', 34],
  [30, 0, 0, '百货部', 35],
  [-17.44, 5.394, 0, '西侧展台', 39],
  [-22.581, 29, 0, '地下商街', 37],
  [30, 28.65, 0, '南扶梯', 38],
  [-9, -5.2, 1, '扶梯口', 29],
  [-1, -16.3, 1, '美食庭院', 33],
  [29.5, 0.4, 1, '潮汐影院', 30],
]
export function hitMall(x: number, z: number) {
  return mallMarks.find(([u, v, f]) => Math.abs(x - X(u)) < 59 && Math.abs(z - Y(v, f)) < 24)?.[4]
}
// The two flights and the active pillars share their dimensions with
// the collision plan. Browser canvas and printed SVG get identical cuts.
export function marketMap(
  paint: (r: AABB, color: string) => void,
  slab: string,
  step: string,
  line: string,
  shop: string,
) {
  for (const rect of subwaySlabs) paint(rect, slab)
  for (let i = 1; i < shafts.length; i++)
    for (const v of [north + 0.61, south - 0.61])
      paint([shafts[i - 1] + 0.13, shafts[i] - 0.13, v - 0.491, v + 0.491], shop)
  const runs = [...lowerRuns, { begin: top, end: toe, across: false, steps: pairs }]
  for (const run of runs) {
    const x = run.begin === top ? spindle : -35
    const w = run.begin === top ? throat : 1.6
    const portion = (a: number, b: number): AABB => (run.across ? [a, b, 27.4, 30.6] : [x - w, x + w, a, b])
    paint(portion(run.begin, run.end), step)
    for (let i = 1; i < run.steps; i++) {
      const v = run.begin + ((run.end - run.begin) * i) / run.steps
      paint(portion(v - 0.058, v + 0.058), line)
    }
  }
}
export function drawMall(g: CanvasRenderingContext2D) {
  g.save()
  for (const f of [0, 1]) {
    const rect = ([a, b, c, d]: AABB, color: string) => {
      g.fillStyle = color
      g.fillRect(X(a), Y(c, f), Math.max(1.6, (b - a) * scale), Math.max(1.6, (d - c) * scale))
    }
    const label = (a: number, b: number, s: string, fill: string, font = 'bold 20px system-ui') => {
      g.fillStyle = fill
      g.font = font
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(s, X(a), Y(b, f))
    }
    const trim = '#a0afa4'
    label(
      -26.3,
      f ? -26.6 : -25.66,
      f ? 'TIDELINE   /   02     +5.20 m' : 'TIDELINE   /   01     ±0.00 m',
      trim,
      'bold 21px monospace'
    )
    rect([-43, 38, -23.7, -23.6], '#4a615f')
    if (!f) {
      for (const a of entry) rect(a, '#3d5656')
      marketMap(rect, '#294244', '#78624a', '#baa379', '#426565')
    }
    rect([-22, 22, -13, 13], '#4d4437')
    if (!f) {
      rect([-13.2, -4.4, -21, -13], '#375654')
      rect([4.4, 13.2, -21, -13], '#375654')
      rect([4.4, 13.2, 13, 21], '#374d5e')
    } else {
      rect([-13.2, 13.2, -21, -13], '#375654')
      rect([-16, 16, -7.4, 7.4], '#111e20')
      label(0.33, 0.82, '中 庭 上 空', trim)
    }
    rect([22, 38, -13, 13], f ? '#613932' : '#524841')
    for (const wall of mallWalls[f]) rect(wall, trim)
    for (const t of flights) {
      const u = t.side > 0 ? t.lo : -t.hi,
        v = t.v
      rect([u, u + t.hi - t.lo, v - t.half, v + t.half], '#8c6749')
      for (let i = 0; i < t.steps; i++) {
        const x = u + i * widthOf(t) + (i >= t.steps / 2 ? t.landing : 0)
        rect([x, x + 0.055, v - t.half, v + t.half], '#cfab71')
      }
      if (f && t.side < 0) continue
      label(u + 5.2, v - 4.05, t.side < 0 ? '← 扶梯' : '东梯 →', '#ead193')
    }
    if (!f) {
      g.fillStyle = '#73a59e'
      g.beginPath()
      g.arc(X(0), Y(0, f), 29, 0, Math.PI * 2)
      g.fill()
      label(5, 29, '− 4.40 m    /    LOWER   MARKET', '#a6c4be', 'bold 18px monospace')
      label(-31.2, 16.28, '西梯', '#ebd8ac', '18px system-ui')
      label(30, 19.17, '↑', '#fff3da', 'bold 24px system-ui')
    } else {
      label(-30, 0, '＋ 5.20 m', trim, '18px monospace')
      label(-10, 24.3, '沿回廊往东走到尽头，从灯牌两侧进入影院。', trim, '19px system-ui')
    }
    for (const [x, z] of f ? trees : palms) {
      g.fillStyle = '#54835b'
      g.beginPath()
      g.arc(X(x), Y(z, f), 8, 0, Math.PI * 2)
      g.fill()
    }
  }
  for (const [x, z, f, name] of mallMarks) {
    const w = name.length * 24 + 18
    g.fillStyle = '#091518ee'
    g.fillRect(X(x) - w / 2, Y(z, f) - 17, w, 35)
    g.fillStyle = '#f3ecde'
    g.font = 'bold 23px system-ui'
    g.fillText(name, X(x), Y(z, f), w - 6)
  }
  g.restore()
}
