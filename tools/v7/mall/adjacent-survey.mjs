// Extract only the permanent, closed-state solids of the two companion
// decks. The game never imports the whitebox inspector or builds its scene.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Object3D } from 'three'
import { upperMall } from '../../../whitebox/v7h/upperMall.js'
import { market } from '../../../whitebox/v7h/market.js'
import { mall } from '../../../whitebox/v7h/mall.js'
import { fitShelters } from '../../../whitebox/v7h/shelters.js'
import { colors } from '../../../whitebox/v7h/model.js'
import upper from '../../../src/v7/mall/upper.json' with { type: 'json' }
import lower from '../../../src/v7/mall/basement.json' with { type: 'json' }

const out = new URL('../../../src/v7/mall/adjacent/', import.meta.url)
const verify = process.argv.includes('--verify')
if (!verify) mkdirSync(out, { recursive: true })
const mm = v => Math.round(v * 1000)
const batches = () => ({ box: [], cyl: [], rod: [], tread: [] })

function extract({ code, rooms }, generator, accent) {
  const palette = [], groups = {}
  function colour(c) {
    const rgb = c === 'accent' ? accent : colors[c] ?? c
    assert.ok(Number.isInteger(rgb), String(c))
    if (!palette.includes(rgb)) palette.push(rgb)
    return palette.indexOf(rgb)
  }
  let count = 0
  for (const r of rooms) {
    const data = batches()
    // Nested hide pivots use absolute floor coordinates, whereas the room
    // decorators start at room-local zero. Record the default closed pose.
    function builder(x, z, angle) {
      const C = Math.cos(angle), S = Math.sin(angle)
      const pos = (u, y, v) => [mm(x + C*u + S*v), mm(y), mm(z + C*v - S*u)]
      const append = (kind, record, c) => {
        assert.ok(record.every(Number.isFinite) && record.length === 7, r.id)
        data[kind].push(...record, colour(c))
        count++
      }
      return {
        box(u, y, v, w, h, d, c = 'white', yaw = 0) {
          if (w <= 0 || h <= 0 || d <= 0) return
          // Raised rows, three stepped aisles and projection deck. The
          // 14 mm nosing strips are a finish, not another stair riser.
          const tier = r.id === 'film' && Math.abs(y-h/2) < 1e-5 &&
            [6080,1340,880,15260].includes(mm(w))
          const kind = tier ? 'tread' : 'box'
          append(kind, [...pos(u,y,v),mm(w),mm(h),mm(d),Math.round((yaw+angle)*10000)], c)
        },
        cyl(u,y,v,radius,h,c='white',sides=20) {
          append('cyl', [...pos(u,y,v),mm(radius),mm(h),sides,0], c)
        },
        rod(u,y,v,i,j,k,radius,c='steel') {
          append('rod', [...pos(u,y,v),...pos(i,j,k),mm(radius)], c)
        },
        animate(id, draw, update) {
          if (id === 'audience' || id === 'dvMask') return
          const g = new Object3D()
          update(g, 0)
          if (g.visible) {
            const [u,,v] = pos(g.position.x,0,g.position.z)
            draw(builder(u/1000,v/1000,angle+g.rotation.y))
          }
          return g
        },
      }
    }
    const room = { ...r, f: code }
    const b = builder(r.x, r.z, 0)
    if (!generator.decorate(room, b)) {
      assert.equal(r.id, 'escalator')
      // Keep the original four piers and two troughs. The middle 2.7 m,
      // including both inclined belts and their rails, belongs to M1.
      mall(room, { box(x,...a) { if (Math.abs(x)>1.5) b.box(x,...a) }, rod() {} })
      assert.equal(data.box.length / 8, 18)
    }
    fitShelters(room, builder(0,0,0))
    groups[r.id] = Object.fromEntries(Object.entries(data).filter(([,v]) => v.length))
  }
  return { palette, groups, count }
}

for (const [name, plan, generator, accent] of [
  ['upper',upper,upperMall,0xcd855a], ['basement',lower,market,0xb48765],
]) {
  const { palette, groups, count } = extract(plan,generator,accent)
  const url = new URL(name + '-props.json', out)
  const text = JSON.stringify({ palette, groups }) + '\n'
  if (verify) assert.ok(readFileSync(url,'utf8').replaceAll('\r\n','\n') === text,
    name + ' is stale. Run node tools/v7/mall/adjacent-survey.mjs')
  else writeFileSync(url,text)
  console.log(plan.code, count, 'pieces', Buffer.byteLength(text), 'bytes', gzipSync(text).length, 'gzip')
}
