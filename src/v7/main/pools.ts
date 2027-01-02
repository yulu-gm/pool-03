import {staged} from '../shared/survey'
import type { Kit, Surface } from '../shared/kit'
import { rooms } from '../shared/world'
import { shell } from './structure/shell'
import { deck, lining, overhead, pi, portal, tile } from './pools/construction'
import { daylightHall } from './pools/sun'
import { changing } from './pools/locker'
import { training, well } from './pools/well'
import { colonnade, platform } from './pools/gallery'
import { deepHall } from './pools/abyss'
export { waters, drawdown, waterAt, poolActions, diveLadders } from './pools/data'
export { prepare, clear } from './pools/effigy'

// Portal centres, nominal widths and room boundaries remain the V7H grid.
// The 01 bridge and 08 gallery have their own clear heights above the pool.
export const build=staged(function*(b:Kit){
  const doors=['sunwell','sunlock','deckwell','lanecolumns','columnsdeck','columnsabyss']
  const heights={deck:5.45,abyss:11.35}
  // Allocate the detailed charts to the occupied side of the shell.
  const ceiling={...overhead,faceDensity:{2:1}}
  shell(b,'P−1',{
    skipFloors:['sun','well','lane','abyss','lock'],omitWall:['welllane'],
    omitExterior:['sun:S','lane:S','columns:W','deck:E','abyss:N'],
    customDoors:doors,heights,
    walls:{sun:tile,lock:tile,well:tile,lane:tile,columns:tile,deck:tile,abyss:{...tile,density:6,scale:2}},
    floors:{columns:{...lining,faceDensity:{3:1}},deck:{...deck,faceDensity:{3:1}}},
    ceilings:{sun:ceiling,lock:ceiling,lane:ceiling,columns:ceiling,deck:ceiling,abyss:{...ceiling,density:5}}
  })
  const placed=new Set<string>()
  for(const room of [rooms.sun,rooms.well,rooms.columns]){
    for(const d of room.doors){
      if(!doors.includes(d.key)||placed.has(d.key))continue
      placed.add(d.key)
      const H=d.o==='abyss'?heights.abyss:d.o==='deck'?heights.deck:room.h
      portal(b,d.x,d.z,d.s==='E'||d.s==='W'?pi/2:0,d.width,H,d.key==='columnsabyss'?.658:.461)
    }
  }
  // Sealed expansion coves return at the upper wall edges. The channels
  // hide the construction joint and tie the tile field into the soffit.
  const flush:Surface={mat:'grout',color:0x9caaa4,density:6,rough:.63}
  for(const id of ['sun','well','lock','lane','columns'] as const){
    const r=rooms[id]
    for(const s of [-1,1]){
      const z=r.z+s*(r.d/2-.157)
      const x=r.x+s*(r.w/2-.157)
      b.box(r.x,4.248,z,r.w-.252,.094,.118,flush)
      b.box(x,4.25,r.z,.118,.098,r.d-.419,flush)
      for(const a of [-1,1])b.box(x-.004*s,2.103,r.z+a*(r.d/2-.161),.093,4.206,.093,flush)
    }
  }
  yield
  daylightHall(b)
  yield
  changing(b)
  yield
  well(b)
  yield
  training(b)
  yield
  colonnade(b)
  yield
  platform(b)
  yield
  deepHall(b)
})
