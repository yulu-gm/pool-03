// Verify the assembled deck models, not the survey graph in isolation.
import assert from 'node:assert/strict'
import { Matrix4, Raycaster, Vector3 } from 'three'
import { buildDeck } from '../../../src/v7/mall/adjacent/index.ts'
import { stationBlocks } from '../../../src/v7/mall/stations.ts'
import { Ground } from '../../../src/v7/shared/body.ts'
import { navigation } from '../../../src/v7/shared/navigation.ts'
import { crossing, seams, transfer } from '../../../src/v7/shared/seams.ts'
import { origin, world } from '../../../src/v7/shared/world.ts'
import { circuits } from '../../../whitebox/v7h/circuits.js'
import { upperTests } from '../../../whitebox/v7h/mallRoutes.js'
import { market } from '../../../whitebox/v7h/market.js'
import { hides, fronts } from '../../../whitebox/v7h/shelters.js'
import { buildSite } from './site.mjs'

const main = await buildSite()
const up = new Vector3(0,1,0), down = new Vector3(0,-1,0)
const near = (x,y,e=.001) => Math.abs(x-y)<e
const aperture = d => [d.x,d.z]
const stats = { length:0, substeps:0, clearances:0, crossings:0 }
const planes = new Map()
const planeKey = (axis,at,sign) => axis+':'+Math.round(at*1e5)+':'+sign

// Collect outward faces of orthogonal inserts (wall ends, slabs, jambs,
// plinths). Opposite-facing returns and edges which merely touch are fine.
function collectPlanes(deck) {
  const boxes = deck.root.getObjectByName('decks'), matrix = new Matrix4()
  const offset = origin[deck.floor].map((v,i)=>v-origin.M1[i])
  for (let i=0; i<boxes.count; i++) {
    boxes.getMatrixAt(i,matrix)
    const m = matrix.elements
    if (Math.abs(m[2])>1e-5 || Math.abs(m[8])>1e-5) continue
    const half = [m[0],m[5],m[10]].map(v=>Math.abs(v)*.5)
    const pos = offset.map((v,k)=>v+m[12+k])
    for (let axis=0; axis<3; axis++) for (const sign of [-1,1]) {
      const k = planeKey(axis,pos[axis]+sign*half[axis],sign)
      if (!planes.has(k)) planes.set(k,[])
      planes.get(k).push({ pos,half,id:deck.floor+'#'+i })
    }
  }
}
function checkPlanes() {
  const kit = new main.Joinery(({ix,pos,tag})=>{
    for (let i=0; i<ix.length; i+=3) {
      const u=ix[i]*3, v=ix[i+1]*3, w=ix[i+2]*3
      for (let j=0; j<3; j++) {
        if (!near(pos[u+j],pos[v+j],1e-5) || !near(pos[v+j],pos[w+j],1e-5)) continue
        const a=(j+1)%3, b=(j+2)%3
        const sign=Math.sign((pos[v+a]-pos[u+a])*(pos[w+b]-pos[u+b])-
          (pos[w+a]-pos[u+a])*(pos[v+b]-pos[u+b]))
        const peers=planes.get(planeKey(j,pos[u+j],sign))
        if (!peers) continue
        for (const box of peers) {
          const overlap=k=>Math.min(box.pos[k]+box.half[k],Math.max(pos[u+k],pos[v+k],pos[w+k]))-
            Math.max(box.pos[k]-box.half[k],Math.min(pos[u+k],pos[v+k],pos[w+k]))
          assert.ok(overlap(a)<1e-5 || overlap(b)<1e-5,'coplanar M1 face '+tag+' / '+box.id)
        }
      }
    }
  })
  for (const _ of main.geometry(kit)) {}
  console.log('No coincident faces across M1 and the two adjacent shells')
}

function walk(body, path, label) {
  assert.ok(path && path.length, label)
  const p = {x:path[0][0],y:0,z:path[0][1]}
  assert.ok(!body.hit(p.x,p.z) && near(body.floor(p.x,p.z),0), label+' start')
  for (const [x,z] of path.slice(1)) {
    const length = Math.hypot(x-p.x,z-p.z)
    body.move(p,x-p.x,z-p.z)
    assert.ok(near(x,p.x) && near(z,p.z) && near(p.y,0), label+' drift '+[x,z]+' '+JSON.stringify(p))
    stats.length += length
    stats.substeps += Math.ceil(length/.045)
  }
}

function plan(deck, body) {
  const { floor, rooms, anchors, bounds, landings } = deck
  const nav = navigation(body,bounds)
  const high = floor==='M2'
  const lookup = Object.fromEntries(rooms.map(r=>[r.id,r]))
  const hub = high ? landings.K : landings.M
  const portals = new Map()
  let count = 0
  assert.equal(rooms.length,high?12:13)
  for (const r of rooms) {
    const within = navigation(body,{x0:r.l,x1:r.right,z0:r.t,z1:r.b},2.1,.316,.19)
    // N passes through the north wall at height. Its only level entrance
    // from this room is at the lower comb, never under the truss.
    const points = r.doors.map(d=>d.tag==='N' ? landings.N : aperture(d))
    for (const [i,door] of r.doors.entries()) {
      if (!door.tag) {
        portals.set(door.key,points[i])
        walk(body,nav.route(hub,points[i]),door.key)
      }
      for (let j=i+1; j<points.length; j++) {
        const why = [r.id,door.key,r.doors[j].key].join(' / ')
        const p = within.route(points[i],points[j])
        walk(body,p,why)
        walk(body,[...p].reverse(),why)
        count++
      }
    }
  }
  assert.equal(portals.size,high?17:19)
  assert.equal(portals.size-rooms.length+1,circuits[floor].length)
  for (const [name,,ids] of circuits[floor]) {
    const ring = ids.map((id,i)=>aperture(lookup[id].doors.find(d=>d.o===ids[(i+1)%ids.length])))
    for (const [i,p] of ring.entries()) walk(body,nav.route(p,ring[(i+1)%ring.length]),name)
  }
  const extra = high ? {} : {
    rollingTable:[7.86,14.78], otherRoller:[.74,14.68], receipt:[16.43,11.42],
    wristwatch:[-23.95,-8.15], westernBelt:[6.014,.28],
  }
  for (const [name,p] of Object.entries({...anchors,...landings,...extra}))
    for (const entry of Object.values(landings)) walk(body,nav.route(entry,p),name)
  for (const h of hides[floor]) for (const p of fronts(h)) walk(body,nav.route(hub,p),h.name)
  for (const q of high?upperTests:market.scenarios) {
    for (const start of [q.hunter,q.start]) walk(body,nav.route(start,q.dest),q.label)
  }
  if (high) {
    for (const [a,b] of [['boxOfficelightTrap','lightTrapfilm'],['filmfilmExit','filmExiteastLink']])
      assert.ok(!nav.visible(portals.get(a),portals.get(b)),'lost light trap '+a)
    assert.ok(nav.route(landings.K,landings.L).every(([x,z])=>z>=3.5||x>17.35))
  } else {
    assert.ok(nav.clear([-29.45,0],[21.8,0]),'market through aisle')
    assert.ok(!body.hit(6.65,-6.04,0,2.1),'high underside')
    assert.ok(body.hit(6.65,-4.06),'low underside')
    assert.ok(body.hit(6.65,-.53),'middle handrail missing')
    assert.ok(body.hit(7.922,-.53),'outer handrail missing')
    assert.ok(!body.hit(7.286,-.53),'east landing obstructed')
  }
  console.log(floor,rooms.length,'rooms',portals.size,'doors',count,'interior pairs x2',
    circuits[floor].length,'loops',deck.blocks.length,'blocks',deck.supports.length,'supports')
}

function cinema(deck,body) {
  const boxes = deck.root.getObjectByName('decks'), matrix = new Matrix4()
  const eyes = []
  for (let i=0; i<boxes.count; i++) {
    boxes.getMatrixAt(i,matrix)
    const m = matrix.elements
    if (near(m[0],.612) && near(m[5],1.082) && near(m[10],.133))
      eyes.push(new Vector3(m[12],m[13]+1.15-.631,m[14]-.306))
  }
  assert.equal(eyes.length,96)
  const cast = (from,x,y) => {
    const d = new Vector3(x,y,-23.8).sub(from)
    const ray = new Raycaster(from.clone().add(deck.root.position),d.clone().normalize(),.01,d.length()-.002)
    assert.equal(ray.intersectObject(deck.root).length,0,'screen blocked '+from.toArray())
  }
  for (const p of eyes) for (const x of [-4.79,0,4.79]) for (const y of [1.45,5.44]) cast(p,x,y)
  for (const x of [-1.448,1.448]) for (const u of [-4.79,4.79]) for (const y of [1.45,5.45])
    cast(new Vector3(x,3.219,-8.96),u,y)
  for (const x of [-7.19,0,7.19]) {
    const p = {x,y:0,z:-19}
    body.move(p,0,9)
    assert.ok(near(p.z,-10) && near(p.y,1.65),'cannot climb aisle '+x)
    body.move(p,0,-9)
    assert.ok(near(p.z,-19) && near(p.y,0),'cannot descend aisle '+x)
  }
  console.log('Cinema: 96 seats x 6 sightlines, 8 lens rays and 3 aisles to +1.65 m')
}

function links(deck, body) {
  const high = deck.floor==='M2'
  const localBody = p => p.floor==='M1' ? main.ground : body
  const point = (q,s,offset) => ({
    floor:'M1',x:q.x+s*q.nx+offset*q.nz,z:q.z+s*q.nz-offset*q.nx,y:q.y,yaw:0,pitch:0,
  })
  for (const q of seams.filter(q=>q.id in deck.landings)) {
    if (q.id==='N') assert.ok(near(q.z,3.47) && near(q.half,1.35))
    for (const offset of q.id==='N'?[-.636,.636]:[-.48,0,.48]) for (const sign of [-1,1]) {
      let p = point(q,-sign*.44,offset)
      if (sign<0) p = transfer(p,deck.floor)
      let swaps = 0
      for (let i=0; i<22; i++) {
        const x = p.x+q.nx*sign*.04, z = p.z+q.nz*sign*.04
        const link = crossing(p,[x,p.y,z])
        if (link) {
          assert.equal(link,q.id)
          p = transfer({...p,x,z},sign>0?deck.floor:'M1')
          assert.ok(!localBody(p).hit(p.x,p.z,p.y) && near(localBody(p).floor(p.x,p.z,p.y),p.y))
          swaps++
        } else assert.ok(localBody(p).step(p,x,z),'seam '+q.id+' '+JSON.stringify(p))
      }
      assert.equal(swaps,1)
      stats.crossings++
    }
  }
  // Rays against the actual rendered companion geometry while using M1
  // stairs. No ceiling or slab should appear inside the portal envelope.
  const ray = new Raycaster()
  ray.near=.002
  ray.far=2.08
  const ring = [[0,0],[.31,0],[-.31,0],[0,.31],[0,-.31]]
  for (const tag of Object.keys(deck.landings)) {
    const line = main.paths[tag]
    for (const [i,[x,y,z]] of line.slice(1).entries()) {
      const [a,h,b] = line[i], n = Math.ceil(Math.hypot(x-a,y-h,z-b)/.12)
      for (let j=0; j<=n; j++) {
        const t = j/n, u = a+(x-a)*t, v = b+(z-b)*t
        const base = h+(y-h)*t
        for (const [dx,dz] of ring) {
          ray.set(new Vector3(...world('M1',[u+dx,base+.018,v+dz])),up)
          assert.equal(ray.intersectObject(deck.root).length,0,tag+' overlap at '+[u,base,v])
          stats.clearances++
        }
      }
    }
  }
  if (high) {
    ray.set(new Vector3(...world('M2',[-3,1.58,5])),new Vector3(0,0,1))
    assert.ok(ray.intersectObject(deck.root).length,'missing inside finish when M1 is unloaded')
    ray.far=9
    for (const id of ['foam','east']) {
      const r=main.byId[id]
      for (const s of [-1,0,1]) for (const t of [-1,0,1]) {
        ray.set(new Vector3(...world('M1',[r.x+s*3.7,4.5,r.z+t*5.3])),up)
        assert.equal(ray.intersectObject(deck.root).length,0,id+' rooflight blocked')
      }
    }
  } else {
    for (const x of [6.014,7.286]) for (const z of [-.18,.04,.28]) {
      ray.set(new Vector3(...world(deck.floor,[x,1,z])),down)
      assert.ok(near(ray.intersectObject(deck.root)[0]?.distance,1),'gap beyond N comb')
    }
  }
}
for (const code of ['M2','M−1']) {
  const deck = buildDeck(code)
  if (code==='M−1') deck.blocks.push(...stationBlocks())
  const body = new Ground(deck)
  deck.root.updateMatrixWorld(true)
  assert.deepEqual(deck.root.position.toArray(),origin[code])
  assert.equal(deck.root.children.length,2)
  assert.ok(deck.root.children.every(o=>o.isInstancedMesh && !o.isLight))
  for (const mesh of deck.root.children) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  plan(deck,body)
  if (code==='M2') cinema(deck,body)
  links(deck,body)
  collectPlanes(deck)
  deck.dispose()
  assert.equal(deck.root.children.length,0)
}
checkPlanes()
console.log(stats.length.toFixed(1),'m',stats.substeps,'substeps',stats.clearances,
  'portal section rays',stats.crossings,'loaded floor handoffs')
