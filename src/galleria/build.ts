import { Joinery } from './kit.ts'
import { market } from './market.ts'
import { structure } from './structure.ts'
import { soffits } from './soffit.ts'
import { shopfronts } from './fronts.ts'
import { court } from './court.ts'
import { theatre } from './theatre.ts'
import { retail } from './retail.ts'
import { food } from './food.ts'
import { phones } from './telephone.ts'
import { residue } from './residue.ts'
import { freight } from './freight.ts'
import { rooms } from './rooms.ts'

export { Joinery, k, WIDTH } from './kit.ts'
// The bake consumes the sequence in one go. Walking to B1 spreads it
// over time, in the same deterministic chart order.
// At the foot of the same light map, sample the unobstructed radiance
// field in six directions on fourteen height slices. The decoder blends
// the six cosine lobes with the squared components of the moving normal.
// One slab is 48 by 27 texels. All 84 fit side by side in 4032 columns.
function lightField(g: Joinery) {
  const start = g.map.height
  if (g.offline)
    for (let i = 0; i < 14; i++) {
      const y = 0.274 + 0.687 * (i % 7) + (i >= 7 ? 5.2 : 0)
      for (let j = 0; j < 6; j++) {
        const n = [0, 0, 0]
        n[Math.floor(j * 0.5)] = j % 2 ? 1 : -1
        g.chartData.push(-24.5, y, -13, (i * 6 + j) * 48, 47, 0, 0, start, 0, 0, 26, 48, ...n, 27)
      }
    }
  g.map.height += 27
}
export const mallStages = [
  structure,
  soffits,
  shopfronts,
  freight,
  court,
  rooms,
  theatre,
  retail,
  food,
  residue,
  phones,
  market,
  (g: Joinery) => g.group('end'),
  lightField,
]
export function buildMall(g: Joinery) {
  for (const stage of mallStages) stage(g)
}
