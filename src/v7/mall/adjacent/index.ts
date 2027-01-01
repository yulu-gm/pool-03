import * as T from 'three'
import { align } from '../../shared/world.ts'
import { obstacle, rect, type Block, type Rect, type Support, type XZ } from '../../shared/space.ts'
import type { Door, Room, ShopLink } from '../plan.ts'
import upper from '../upper.json' with { type: 'json' }
import basement from '../basement.json' with { type: 'json' }
import top from './upper-props.json' with { type: 'json' }
import bottom from './basement-props.json' with { type: 'json' }
import { batches } from './batch.ts'

type Group = Partial<Record<'box'|'tread'|'cyl'|'rod', number[]>>
type Level = 'M2'|'M−1'
const opposite = { N: 'S', S: 'N', W: 'E', E: 'W' } as const
const plane = (r: Room, side: Door['s']) => ({ N:r.t,S:r.b,W:r.l,E:r.right })[side]
const white = 0xeff0eb, trim = 0x839391, stone = 0xc0c8c4

// M1 owns the stairs. This model adds walkable horizontal surfaces on
// the two far sides, plus the rake of the auditorium.
export function buildDeck(floor: Level) {
  const high = floor === 'M2'
  const plan = high ? upper : basement
  const rooms = plan.rooms as Room[]
  const { groups, palette }: { groups: Record<string,Group>; palette:number[] } = high ? top : bottom
  const root = new T.Group()
  root.name = 'survey-' + floor
  align(root,floor)
  const blocks: Block[] = [], supports: Support[] = []
  const draw = batches(root,!high)
  const bounds: Rect = {
    x0: Math.min(...rooms.map(r=>r.l)), x1: Math.max(...rooms.map(r=>r.right)),
    z0: Math.min(...rooms.map(r=>r.t)), z1: Math.max(...rooms.map(r=>r.b)),
  }

  function shell(r: Room) {
    const { id, l, right, t, b, h, x, z, w, d } = r
    supports.push({ id, y:0, ...rect(x,z,w,d) })
    // The upper face also fills the last 470 mm beyond the N comb.
    const tile = high ? 0xd8dbd6 : 0xc4cbc6
    draw.box(x,-.385,z,w,.77,d,id==='film'?0x8e9b9d:tile)
    const ceiling = (a:number,c:number,u:number,v:number) =>
      draw.box((a+c)/2,h+.09,(u+v)/2,c-a,.18,v-u,white)
    if (id === 'escalator') {
      // The well above is 3.20 m wide. Set the lower ceiling lip back
      // 380 mm from the concrete edge for the moving cylinder's head.
      ceiling(l,x-1.6,t,b)
      ceiling(x+1.6,right,t,b)
      ceiling(x-1.6,x+1.6,-2.72,b)
      undercarriage(x,t)
    } else ceiling(l,right,t,b)
    for (let u=Math.ceil((l+.72)/4.5)*4.5; u<right-.72; u+=4.5) {
      for (let v=Math.ceil((t+.4)/4.5)*4.5; v<b-.4; v+=4.5) {
        if (id==='escalator' && Math.abs(u-x)<2.28 && v< -2.35) continue
        draw.box(u,h-.036,v,1.23,.072,.47,trim)
        draw.box(u,h-.077,v,1.16,.018,.403,0xfff9e7,0,2.65)
      }
    }
    for (const side of ['N','S','E','W'] as const) {
      const across = side==='N' || side==='S', edge = plane(r,side)
      const lo = (q: Room) => across?q.l:q.t, hi = (q: Room) => across?q.right:q.b
      const adjacent = rooms.filter(q => q!==r && Math.abs(plane(q,opposite[side])-edge)<.001 &&
        hi(q)>lo(r) && lo(q)<hi(r))
      const at = (q: Door) => across?q.x:q.z
      const doors = r.doors.filter(q => q.s===side)
      const cuts = [lo(r), hi(r)]
      for (const q of adjacent) for (const a of [lo(q),hi(q)]) if (a>lo(r) && a<hi(r)) cuts.push(a)
      for (const q of doors) cuts.push(at(q)-q.width/2,at(q)+q.width/2)
      // The back of the clerestory and K jambs are finished by M1.
      const shared = id==='promenade' && side==='S'
      if (shared) cuts.push(2.65)
      cuts.sort((a,b)=>a-b)
      for (let i=1; i<cuts.length; i++) {
        const u = (cuts[i]+cuts[i-1])/2, len = cuts[i]-cuts[i-1]
        if (len<.001) continue
        const other = adjacent.find(q => lo(q)<u && u<hi(q))
        if (other && (side==='N' || side==='W')) continue
        const door = doors.find(q => Math.abs(at(q)-u)<q.width/2)
        if (door?.tag==='N') continue
        const existing = shared && u<2.65
        const cheek = id==='escalator' && side==='N'
        const thickness = cheek ? .15 : other || existing ? .20 : .30
        // The sides of the N shaft above end exactly at this plane.
        // Wall returns below must not extend into it by another half-wall.
        const middle = cheek ? edge+thickness/2 : edge
        const height = Math.max(h,other?.h??0)
        const piece = (a:number, width:number, depth:number, base:number, top:number, tint:number) => {
          const px = across?a:middle, pz = across?middle:a
          const sx = across?width:depth, sz = across?depth:width
          const contact = existing && !door ? pz-.019 : pz
          blocks.push(obstacle('wall:'+(door?.key??id),px,contact,sx,sz,top,base))
          if (existing) {
            // The long promenade must have its own inside finish while
            // M1 is streamed out. Keep every face clear of the existing
            // 200 mm core and recess the liner behind the metal casing.
            const inset = door ? .003 : 0
            draw.box(px,(base+top)/2,pz-.111,sx-inset,top-base-inset,.016,tint)
          } else draw.box(px,(base+top)/2,pz,sx,top-base,sz,tint)
        }
        if (door) {
          const cinema = id==='film'||other?.id==='film'
          const opening = door.tag ? 2.40 : cinema ? 2.448 : 2.29
          const depth = thickness+.15
          for (const sign of [-1,1])
            piece(u+sign*(len/2-.08),.16,depth,0,opening,door.tag?0x517471:trim)
          // The auditorium has a surveyed sign lintel on all three doors.
          if (!cinema) piece(u,len,depth,opening,opening+.16,door.tag?0x517471:trim)
          piece(u,len,thickness,cinema?2.826:opening+.16,height,white)
        } else {
          piece(u,len,thickness,0,height,white)
          const depth = existing ? .017 : thickness+.028
          const face = existing ? edge-.126 : cheek ? middle+.014 : middle
          draw.box(across ? u : face,across ? .086 : .085,across ? face : u,
            across ? len-.004 : depth,across ? .172 : .17,across ? depth : len-.004,stone)
        }
      }
    }
  }

  function undercarriage(x:number, north:number) {
    // Match M1's stopped pair. The space under the high half stays open,
    // while the half below head height is solid even when approached
    // from behind in the lower room. Keep both belt centres clear.
    // Half-tread slices bound the lowest brace without losing the walk
    // behind it. The deepest longitudinal tube sits 555 mm below grade.
    const start = -1.1, pitch = 7.6/48, rise = 4.55/48
    for (let j=0; j<48; j++) {
      const z = start-(j+.5)*pitch
      if (z+pitch/2<=north) break
      blocks.push(obstacle('N:underside',x,z,2.694,pitch,(j+2)*rise+.006,j*rise-.56))
      for (const s of [-1,0,1])
        blocks.push(obstacle('N:side',x+s*1.272,z,.15,pitch,(j+1)*rise+1,j*rise-.53))
    }
    for (const s of [-1,0,1]) {
      const u = x+s*1.272
      blocks.push(obstacle('N:nose',u,start+.671/2,.15,.671,1.01))
    }
    // Backing below the truss. The two side returns and the upper
    // concrete wall beyond this point are part of the M1 flight.
    draw.box(x,1.40,north+.075,3.2,2.80,.15,stone)
    draw.box(x,.086,north+.164,3.20,.172,.028,trim)
    blocks.push(obstacle('N:back',x,north+.075,3.2,.15,2.80))
  }

  function fixtures(r:Room, data:Group) {
    // Each row has eight integers (mm, 1/10000 radians, palette index).
    const id = 'fixture:'+r.id
    for (const kind of ['box','cyl','rod','tread'] as const) {
      const a = data[kind]
      if (!a) continue
      for (let i=0; i<a.length; i+=8) {
        const x=a[i]/1000, y=a[i+1]/1000, z=a[i+2]/1000
        const w=a[i+3]/1000, h=a[i+4]/1000, d=a[i+5]/1000
        const color=palette[a[i+7]]
        if (kind==='rod') {
          const radius=a[i+6]/1000
          draw.rod(x,y,z,w,h,d,radius,color)
          const low=Math.min(y,h)-radius, high=Math.max(y,h)+radius
          if (low>r.h || high<=.16) continue
          blocks.push(obstacle(id,(x+w)/2,(z+d)/2,Math.abs(w-x)+2*radius,Math.abs(d-z)+2*radius,high,low))
        } else if (kind==='cyl') {
          draw.rod(x,y-h/2,z,x,y+h/2,z,w,color)
          if (y+h/2>.16) blocks.push({ ...obstacle(id,x,z,2*w,2*w,y+h/2,y-h/2), radius:w })
        } else {
          const yaw=a[i+6]/10000, base=y-h/2, top=y+h/2
          const screen=r.id==='film' && w===9.6 && h===4
          draw.box(x,y,z,w,h,d,color,yaw,screen?1.34:1)
          if (kind==='tread') supports.push({ id:'film:aisle',y:top,...rect(x,z,w,d) })
          if (top<=.16 || (r.id==='film' && h===.014 && d===.045)) continue
          const C=Math.abs(Math.cos(yaw)), S=Math.abs(Math.sin(yaw))
          blocks.push(obstacle(id,x,z,C*w+S*d,C*d+S*w,top,base))
        }
      }
    }
  }

  for (const room of rooms) {
    shell(room)
    fixtures(room,groups[room.id])
  }
  const dispose = draw.finish()
  const anchors: Record<string,XZ> = {}
  for (const [id,[x,z]] of Object.entries(plan.anchors)) anchors[id] = [x,z]
  const landings = plan.landings as Partial<Record<ShopLink,XZ>>
  return { floor, root, rooms, bounds, anchors, landings, blocks, supports, dispose }
}
