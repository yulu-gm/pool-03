import type { AABB } from './plan.ts'
import { flight, ramp, slabs, walls, well } from './levels.ts'

// Shared by the handheld survey and the printable plan. The ground plan has
// its own key, since opening the lift changes which rooms can be shown.
export const upperLabels: [number, number, string, string, number][][] = [
  [],
  [
    [55.5, -5.91, '06', '卸货台', 27],
    [42.16, 10.22, '06', '交换机房', 19],
    [34.83, 20.58, '06', '采光楼梯', 20],
    [44.01, 18.87, '06', '值班室', 22],
    [42.62, 34.84, '06', '南楼梯', 23],
  ],
  [
    [15.45, 35.6, '188', '188 连桥', 21],
    [36.58, 14.63, '07', '休息室', 24],
    [26.5, 28.02, '07', '设备走廊', 25],
    [43.33, 35.3, '07', '南楼梯', 26],
  ],
]
export const notes: [number, number, string][][] = [
  [],
  [
    [56, -13.63, '↓ B1'],
    [34.18, 24.3, '↑ 07'],
    [42.77, 39.23, '05 / 07'],
  ],
  [
    [34.18, 21.38, '↓ 06'],
    [43.16, 39.32, '↓ 06'],
    [15.41, 31.92, '中庭'],
  ],
]
export function servicePlan(
  deck: number,
  rect: (b: AABB, color: string) => void,
  [floor, water, metal, wall, tread, deep]: string[]
) {
  if (deck === 1) rect(well, deep)
  if (deck === 2) rect([10.16, 20.74, 29.94, 40.7], deep)
  for (const r of slabs[deck]) rect(r, deck === 2 && r[2] >= 29.94 ? metal : floor)
  if (deck === 1) rect(ramp, metal)
  rect([36.59, 39.22, 29.94, 32.51], floor)
  rect([39.22, 46.98, 29.94, 40.7], floor)
  rect([42.439, 43.793, 32.58, 37.86], deep)
  rect(flight, water)
  for (let i = 0; i < 24; i++) {
    const z = 16.2 + 0.42 * i
    rect([32.84, 35.52, z, z + 0.058], tread)
  }
  for (const x of [39.22, 43.793])
    for (let i = 0; i < 12; i++) {
      const z = 32.58 + 0.44 * i
      rect([x, x + 3.216, z, z + 0.058], tread)
    }
  for (const r of walls[deck]) rect(r, Math.min(r[1] - r[0], r[3] - r[2]) > 0.35 ? deep : wall)
  for (const r of [
    [36.59, 36.71, 29.94, 32.51],
    [36.59, 39.22, 32.4, 32.51],
    [38.346, 46.98, 29.94, 30.1],
    [39.22, 39.33, 32.51, 40.7],
    [39.22, 46.98, 40.6, 40.7],
    [46.87, 46.98, 29.94, 40.7],
    [39.025, 39.22, 29.94, 30.934],
  ] as AABB[])
    rect(r, wall)
}
