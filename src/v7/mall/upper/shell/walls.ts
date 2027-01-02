import { type Joinery, k } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import type { Door, Room } from '../../plan.ts'
import { bronze, brass, dark, rubber, sides, solid, steel, teal } from '../../shell/fabric.ts'
import { threshold } from '../../shell/walls.ts'
import { strippedFrame } from '../../shell/loading.ts'
import { lintel } from './signs.ts'

const inward = { N:0, S:Math.PI, W:Math.PI/2, E:-Math.PI/2 }
const house = new Set(['boxOffice','filmExit','lightTrap'])
const utility = new Set(['kitchen','pantry','filmStore'])
const kitchenDoors = new Set(['foodkitchen','kitchendiner'])
const roll = 'filmExitfilmStore'
const cinema = (d: Door) => ['filmfilmStore','filmfilmExit','lightTrapfilm'].includes(d.key)
const clear = (d: Door) => d.tag ? 2.4 : cinema(d) ? 2.448 : 2.29
const face = (id: string, side: Door['s']) => id==='promenade' && side==='S' ? .114 : .1

// Each room owns the finish on its own side of a 200 mm core. Extend the
// floor through the core, stopping liners at the two intersecting skins.
// At K only the interior backing panel belongs to the upper concourse.
function liner(g:Joinery, r:Room, w:number, base:number, lap:number) {
  const { id, h } = r
  const theatre = house.has(id), back = utility.has(id)
  const panel = id==='film' ? 0x373844 : id==='lightTrap' ? 0x734b44 :
    id==='filmExit' ? 0xb19883 : id==='boxOffice' ? 0xc5ac91 : id==='bride' ? 0xceb8a1 :
    id==='diner' ? 0xc7ad8c : id==='kitchen' ? 0xc7c6b8 : back ? 0xb7b4a6 : 0xcac4b0
  const m = id==='film' || id==='lightTrap' ? k.cloth : id==='kitchen' || id==='eastLink' ?
    k.wall : id==='filmStore' ? k.cement : k.paint
  const rail = id==='film' ? .115 : back ? 1.075 : theatre ? .926 : .84
  const start = Math.max(base,rail)
  g.front(0,(start+h)/2,0,w,h-start,panel,m)
  if (base===0) {
    const foot = Math.min(.132,rail)
    g.front(0,foot*.5,.006,w,foot,id==='film' ? 0x292b2c : back ? 0x50544e : 0x554d42,
      back || id==='film' ? k.rubber : k.stone)
    g.box(0,foot-.003,.008,w,.014+lap,.017,back ? dark : steel,k.steel,49)
    if (id==='film') return
    const color = id==='bride' ? 0xad8b76 : id==='diner' ? 0x795943 :
      id==='kitchen' ? 0x8b9990 : back ? 0x7b877c : theatre ? 0x71473e : 0x989581
    const kind = theatre || id==='diner' ? k.wood : id==='kitchen' ? k.wall :
      back ? k.paint : id==='bride' ? k.laminate : k.stone
    // Break the backing at each proud joint. On long, continuous charts
    // even a single sample inside a 9 mm divider can blacken 20 cm of
    // the adjacent timber. Each chart now ends under the lip only.
    const pieces=back?1:Math.ceil(w/(theatre ? .884 : 1.12))
    for(let j=0;j<pieces;j++){
      const a=w*(j/pieces-.5)+(j===0?0:.00425)
      const b=w*((j+1)/pieces-.5)-(j===pieces-1?0:.00425)
      g.front((a+b)*.5,(foot+rail)*.5,0,b-a,rail-foot,color,kind)
    }
    g.detail(5,()=>{
      // Slip joins are let into the stone panels. The service wall instead
      // carries two stripes painted at trolley-buffer height.
      if (back) {
        g.front(0,rail+.033,.001,w,.043,0x526256,k.enamel)
        g.front(0,rail+.093,.001,w,.017,0x9b7852,k.enamel)
        g.box(0,.409,.012,w,.084+lap,.025,0x6b756a,k.rubber,49)
      } else {
        for (let j=1;j<pieces;j++) {
          const x=w*(j/pieces-.5)
          // Extruded divider, held between cap and skirting. A decal
          // only 1.4 mm off the backing broke up along grazing sightlines.
          g.box(x,(foot+rail)*.5,.0038,.009,rail-foot,.008,
            theatre?0x62402e:0x767568,k.enamel,13)
        }
        g.box(0,rail-.013,.01,w,.047+lap,.021,theatre ? 0x533933 : teal,k.enamel,49)
        g.box(0,rail+.006,.017,w,.014+lap,.014,theatre ? brass : bronze,k.brass,49)
        g.front(0,rail+.059,.0016,w,.018,theatre ? 0xa78755 : 0x74766a,k.enamel)
      }
    })
  }
  if (id==='film') return
  const crown = theatre ? 0x593c37 : back ? 0x74756b : 0x7e8173
  g.front(0,h-.051,.001,w,.102,crown,k.enamel)
  g.box(0,h-.084,.011,w,.039+lap,.024,theatre ? brass : steel,k.steel,49)
  if (!back && base < h-.37) {
    // The painted cornice ties the various shop bays to the common datum.
    const tone = id==='diner' ? 0x694739 : theatre ? 0x784039 : id==='bride' ? 0xb09078 : 0x566f67
    g.front(0,h-.21,.001,w,.19,tone,k.enamel)
    g.front(0,h-.324,.001,w,.018,bronze,k.brass)
  }
}

// Fire shutter parked clear of the can-handling aisle. Its rolled curtain
// sits behind the hood, not across the doorway used by the player.
function shutter(g:Joinery, s:Survey, w:number, h:number) {
  const z=.296
  g.box(0,h+.216,z,w-.018,.365,.342,0x75756a,k.enamel)
  g.box(0,h+.399,z,w+.024,.034,.373,steel,k.steel)
  g.box(0,h+.065,z+.175,w-.028,.011,.013,dark,k.steel)
  g.box(0,h+.004,z,w-.197,.085,.074,0x999589,k.shutter)
  g.box(0,h-.044,z,w-.18,.013,.081,rubber,k.rubber)
  for (const t of sides) {
    const x=t*(w/2-.096)
    solid(g,s,'jamb:shutter',x,.24,.078,.174,0,h)
    g.box(x,h/2,.239,.078,h,.154,steel,k.steel,15)
    g.box(x+.019*t,h/2,.318,.011,h,.011,dark,k.steel,15)
    g.box((w/2-.009)*t,h+.216,z,.017,.344,.357,0x54534f,k.steel)
    for (const y of [.097,.783,1.461,2.113]) g.front(x-.018*t,y,.317,.013,.013,dark,k.steel)
  }
  const u=w/2+.223
  g.box(u-.143,h+.197,.176,.35,.214,.145,0x575c55,k.steel)
  g.box(u,h+.195,.175,.182,.203,.209,steel,k.enamel)
  g.rod([u,1.346,.139],[u,h+.106,.139],.014,steel,k.steel,7)
  for(const y of [1.418,h-.071])g.box(u,y,.127,.064,.026,.055,bronze,k.steel)
  g.box(u,1.201,.148,.136,.303,.097,0x5b635e,k.enamel)
  g.box(u,1.201,.205,.124,.289,.021,0xb1afa2,k.steel)
  solid(g,s,'shutter:push',u,.176,.136,.153,1.046,1.356)
  for (const i of [-1,0,1]) {
    const y=1.201+i*.092
    g.rod([u,y,.214],[u,y,.225],.037,dark,k.steel,10,.037,true)
    g.rod([u,y,.224],[u,y,.225+(i?.008:.022)],.025,i ? 0x374d42:0x953a2a,k.enamel,9,i?.022:.035,true)
    if (i) g.panel([u-.012*i,y-.005*i,.235],[u+.012*i,y-.005*i,.235],
      [u,y+.009*i,.235],[u,y+.009*i,.235],0xd3d0bd,k.enamel)
  }
}

function portal(g:Joinery, s:Survey, d:Door, h:number) {
  const w=d.width, a=w/2-.16, depth=.169
  const metal = d.tag ? teal : cinema(d) ? 0x5d4841 : kitchenDoors.has(d.key) ? 0x768275 :
    d.key===roll ? 0x717768 : w>3 ? 0x91816b : 0x7d7061
  const wear = d.tag || kitchenDoors.has(d.key) || d.key===roll
  const trim = wear ? steel : brass
  // Mark the full opening and both stops even where M1 owns the geometry.
  const bridge = d.tag==='K', span = bridge ? .35 : depth*2
  for (const t of sides) solid(g,s,'jamb:'+d.key,t*(a+.08),0,bridge ? .161 : .16,span,0,h)
  solid(g,s,'lintel:'+d.key,0,0,w,span,h,cinema(d) ? 6.2 : 3.9)
  if (d.tag==='L') {
    // M1 owns these rails. Include their last 350 mm in the upper
    // collision survey so the body can slide around the end before its
    // centre crosses the seam. Match the wall-mounted rail in stairs.ts.
    for (const t of sides) solid(g,s,'rail:L',t*1.0325,-.175,.144,.35,-.085,1.08,true)
  }
  if (bridge) {
    // The M1 casing supplies both faces and the underside at the shared
    // landing. Only close its exposed end returns and cap at this level.
    g.box(0,h+.08,0,w,.16,span,metal,k.enamel,28)
    return
  }
  g.detail(8,()=>{
    for (const t of sides) {
      const mid=t*(a+.08)
      g.box(mid,h/2,0,.16,h,depth*2,metal,k.enamel,15)
      g.box(t*(a+.018),h/2,0,.034,h,.054,rubber,k.rubber,15)
      for (const side of sides) {
        g.place(0,0,0,side<0 ? Math.PI : 0,()=>{
          const x=t*(a+.131)
          g.box(x,h/2,depth+.006,.037,h,.014,trim,k.steel,29)
          g.box(t*(a+.058),.195,depth+.003,.098,.39,.007,0x8e8a7a,k.stainless,29)
          for (const y of [.041,.344,1.341,h-.121]) {
            g.front(x,y,depth+.014,.011,.011,dark,k.steel)
            g.front(x,y,depth+.0148,.006,.0014,0x978d74,k.steel)
          }
        })
      }
      if (d.tag==='L' || kitchenDoors.has(d.key) || cinema(d)) strippedFrame(g,t,a,depth,h)
    }
    // The header projects 69 mm beyond both liners. Its folded end
    // plates remain visible when walking parallel to a doorway.
    g.box(0,h+.08,0,w,.16,depth*2,metal,k.enamel)
    for (const t of sides) g.box(0,h+.136,t*(depth+.0065),w,.036,.013,trim,k.steel,t>0?61:62)
    threshold(g,w-.32,depth)
    if (d.key===roll) shutter(g,s,w,h)
  })
}

const opposite = { N:'S', S:'N', E:'W', W:'E' } as const
const plane = (r:Room,dir:Door['s'])=>({N:r.t, S:r.b, E:r.right, W:r.l})[dir]

export function partitions(g:Joinery, s:Survey, room:Room, rooms:Room[]) {
  for (const dir of ['N','E','S','W'] as const) {
    const across = dir==='N' || dir==='S'
    const line = plane(room,dir)
    const lo = across ? room.l : room.t, hi = across ? room.right : room.b
    const skin = face(room.id,dir), twist = inward[dir], lap = across ? 0 : .002
    const coord = (d:Door) => across ? d.x : d.z
    const openings = room.doors.filter(d=>d.s===dir).sort((a,b)=>coord(a)-coord(b))
    const place = (x:number,fn:()=>void) => g.place(across ? x : line,0,across ? line : x,twist,fn)
    const adjacent=rooms.filter(other=>other!==room && Math.abs(plane(other,opposite[dir])-line)<.001)
    const outside=(a:number,b:number)=>{
      const cuts=[a,b]
      const shared=room.id==='promenade' && dir==='S'
      if(shared && a<2.65 && b>2.65)cuts.push(2.65)
      for(const q of adjacent) for(const p of across?[q.l,q.right]:[q.t,q.b])
        if(p>a&&p<b)cuts.push(p)
      cuts.sort((x,y)=>x-y)
      for(let j=1;j<cuts.length;j++){
        const length=cuts[j]-cuts[j-1], mid=(cuts[j]+cuts[j-1])/2
        if(length<.001 || (shared&&mid<2.65))continue
        const next=adjacent.find(q=>across ? mid>q.l&&mid<q.right : mid>q.t&&mid<q.b)
        const bottom=next?.h??-.77
        if(room.h<=bottom)continue
        // The upper part of the 6.2 m theatre wall rises above the flat
        // roofs next to it. Back the extra height just like the perimeter.
        place(mid,()=>{
          g.detail(2,()=>g.wall(0,(room.h+bottom)/2,-.1,length,room.h-bottom,Math.PI,0x898676,k.cement))
          solid(g,s,'outer:'+room.id,0,-.05,length,.10,Math.max(0,bottom),room.h)
        })
      }
    }
    let cursor=lo
    function segment(end:number) {
      const a = cursor===lo ? lo+face(room.id,across ? 'W':'N') : cursor
      const b = end===hi ? hi-face(room.id,across ? 'E':'S') : end
      if (b<=a) return
      place((a+b)/2,()=>g.place(0,0,skin,0,()=>liner(g,room,b-a,0,lap)))
      // Each skin carries its own half-core to the centrelines and turns.
      // This also covers stepped triple junctions with unequal heights.
      place((cursor+end)/2,()=>solid(g,s,'wall:'+room.id,0,(skin+.024)/2,end-cursor,skin+.024,0,room.h))
      outside(cursor,end)
    }
    for (const d of openings) {
      const at = coord(d), h=clear(d)
      segment(at-d.width/2)
      place(at,()=>{
        g.place(0,0,skin,0,()=>{
          liner(g,room,d.width,h+.148,lap)
          lintel(g,room.id,d,h)
        })
        if (d.tag || dir==='E' || dir==='S') portal(g,s,d,h)
        if (d.tag==='L') {
          // Stair top has its own 3.04 m soffit; close the exposed return
          // behind the L header from the stair side too.
          g.wall(0,(room.h+h+.146)/2,-.1,d.width,room.h-h-.146,Math.PI,0xa4a18c,k.cement)
        }
      })
      cursor=at+d.width/2
    }
    segment(hi)
  }
}
