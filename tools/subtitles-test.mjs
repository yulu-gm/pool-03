import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { PerspectiveCamera } from 'three'
import { buildPlan } from '../src/plan.ts'
import { STOREY } from '../src/towers.ts'
import { subtitle, fieldTranslations, takenFromLocker } from '../src/subtitles.ts'
import { tapes, sequence, rollOver, catchAt, layDown, cutToPool } from '../src/incident.ts'

// Cues follow each source tape, even when the operator restarts a shot.
const spoken = new Set()
for (const reel of ['crt', 'lcd']) {
  const first = reel === 'crt' ? tapes.hail : tapes.reach
  assert.equal(subtitle(reel, first.at - 0.01, true), '')
  for (let f = 0; f < 720; f++) {
    const t = f / 25,
      voice = subtitle(reel, t, true)
    if (voice) {
      assert.equal(voice, subtitle(reel, t))
      spoken.add(voice)
    }
  }
  assert.equal(subtitle(reel, first.at + 0.28, true), first.zh)
}
assert.deepEqual(
  [...spoken],
  Object.values(tapes).map((t) => t.zh)
)
assert.equal(subtitle('crt', cutToPool, true), '')
assert.equal(subtitle('lcd', rollOver + catchAt, true), '')
assert.equal(subtitle('dispatch', 2, true), '')
assert.match(subtitle('dispatch', 2), /17 号柜/)
assert.match(takenFromLocker(4, 0.89), /06 号库位/)
assert.match(takenFromLocker(4, 1.094), /041/)
assert.equal(takenFromLocker(8, 0.89), '')
assert.doesNotMatch(subtitle('receipt', layDown - 0.01), /落水声/)
assert.match(subtitle('receipt', layDown + 5.1), /1\.87/)
assert.match(subtitle('receipt', layDown + 9.7), /下落不明/)
assert.equal(subtitle('receipt', layDown + 12.3), '')
assert.ok(sequence.every((i) => fieldTranslations[i]?.length))
assert.equal(new Set(sequence).size, fieldTranslations.length - 1)
assert.doesNotMatch(fieldTranslations[0], /落水声/)

// Clip the camera-to-sign segment, including the real height of the
// reception counter, landing guard and the receiver on the returns desk.
mkdirSync('bake/tmp', { recursive: true })
await build({
  entryPoints: ['src/legends.ts'],
  outfile: 'bake/tmp/legends.mjs',
  platform: 'node',
  bundle: true,
  format: 'esm',
  packages: 'external',
})
const { signsInView } = await import('../bake/tmp/legends.mjs')
const signs = signsInView(buildPlan())
const camera = new PerspectiveCamera(66, 4 / 3, 0.035, 85)
function frame(x, z, yaw, pitch, level, fps) {
  camera.position.set(x, level * STOREY + 1.596, z)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  return signs.read(camera, level, 1 / fps)
}
const fixed = [
  [20.999, 27.55, 0, -0.822, 0, '格兰酒店　五层西翼客房清扫表\n505 室　已入住'],
  [21.0, 28.951, 0, -0.316, 0, ''],
  [40.576, 17.053, 2.126, 0.0467, 0, 'V–02 蒸汽截止阀'],
  [40.66, 18.422, 1.039, 0.043, 0, 'V–02 蒸汽截止阀'],
  [24.343, 34.972, 0.655, -0.0039, 0, '收银处'],
  [25.41, 35.578, 0.816, -0.002, 0, '收银处'],
  [52.216, 0.479, -Math.PI / 2, -1.063, 1, 'PB04 已停用　7 月 14 日\n二极管断路，请勿启动。'],
  [37.143, 17.88, Math.PI * 0.5, 0.28314, 1, '07 层　188 中庭、休息室'],
  [47.16, -46.257, 0, 0.11721, 0, '墙上写着「剧终」'],
  [47.16, -51.05, 0, 0.233, 0, ''],
  [47.16, -54.131, 0, 0.575, 0, ''],
]
for (const fps of [15, 24, 60]) {
  for (const [x, z, y, p, l, expected] of fixed) {
    signs.clear()
    for (let i = 0; i < fps; i++) {
      const r = frame(x, z, y, p, l, fps)
      if (i < fps * 0.4) assert.equal(r, '')
      if (i > fps * 0.8) assert.equal(r, expected, [x, z, fps, r].join(','))
    }
  }
  // Strafe along the counter at normal speed. A glance while passing
  // must not produce the former 0.18 s flash of translation.
  signs.clear()
  for (let i = 0; i < fps * 2.34; i++)
    assert.equal(frame(24.737, 35.377 - (i * 1.457) / fps, Math.PI / 2, 0, 0, fps), '')
}
// A slip is legible only with the lens zoomed in and held still.
signs.clear()
camera.fov = 23
camera.updateProjectionMatrix()
let label = ''
for (let i = 0; i < 24; i++) label = frame(14.384, 27.181, 0, -1.212, 0, 24)
assert.equal(label, '格兰酒店　505 室送餐单')
console.log('Both recordings, 17 attachments, locker handoff, occlusion, framing and moving captions passed')
