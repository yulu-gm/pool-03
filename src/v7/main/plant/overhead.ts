import type {Kit} from '../../shared/kit'
import {api as a,side,paint,small,along,out,tube} from '../craft/shop'

// Plane of the underside of the long north-south ribs is 3.034 m. Keep
// the wet mains, couplings, power rails and return flanges below that plane.
// All dimensions here are floor-local, never the height of the building.
const y=2.916
const cast=paint('enamel',0x814432,.57)
const barrel=paint('enamel',0x89422f,.48)
const sleeve=small(paint('enamel',0x673c32,.56))
const weather=small(paint('rust',0x845137,.71))
const iron=small(a.iron),steel=small(a.steel),ring=small(a.rim)
const bronze=small(paint('brass',0xc49f59,.426))
export const rampBays=Array.from({length:4},(_,i)=>{
  const column=3.09+i*5.23
  return {column,lamp:column+2.61}
})
export const entryLamp=1.472,endLamp=24.145
export const duct={y:2.782,offset:.388,depth:.564}
const gas=small(paint('enamel',0xbf4c37,.26))

// The lower part of each pendant is a brass fork around a fusible
// glass bulb. Only the threaded drop shades the concrete at this scale.
function pendant(b:Kit,x:number,z:number){
  b.cyl(x,y,z,.046,.132,sleeve,9,along)
  b.cyl(x,y-.073,z,.018,.085,cast,8)
  b.cyl(x,y-.112,z,.026,.035,bronze,6)
  b.cyl(x,y-.149,z,.006,.049,gas,6)
  for(const s of side)b.rod(x+.018*s,y-.125,z,x+.011*s,y-.172,z,.0038,bronze,5)
  b.cyl(x,y-.174,z,.026,.006,bronze,10)
}

// Narrow two-piece riser clips on rods drilled into the slab. A hanger
// never passes through a beam, a flexible lead or a recessed outlet.
function support(b:Kit,x:number,z:number,trunk=false){
  const r=trunk?.069:.043
  b.cyl(x,y,z,r,.037,steel,10,trunk?out:along)
  b.cyl(x,(3.381+y+r)/2,z,.007,3.386-y-r,steel,6)
  b.cyl(x,y+r+.007,z,.014,.02,iron,6)
  b.box(x,3.388,z,.079,.024,.065,ring)
}

function plug(b:Kit,x:number,z:number,dir:number){
  b.cyl(x,y,z,.043,.091,sleeve,9,along)
  b.cyl(x+.052*dir,y,z,.036,.02,weather,6,along)
}

export function wetSystem(b:Kit){
  // A single 4-inch trunk enters above the west hose cabinet. Tees are
  // cast onto the five 2-1/2" branches. The blind end next to the ramp is
  // short of the shutter, and the north leg stops at the concrete screen.
  const wall=-25.65,main=-25.152
  b.cyl(main,y,5.575,.056,21.45,barrel,12,out)
  for(const s of side)b.cyl(main,y,5.575+s*10.698,.096,.058,iron,12,out)
  b.cyl((wall+.093+main)/2,y,-1.76,.041,main-wall-.093,cast,11,along)
  b.cyl(wall+.093,y,-1.76,.054,.132,sleeve,10)
  b.cyl(main,y,-1.76,.073,.189,sleeve,12,out)
  b.cyl(main-.125,y,-1.76,.057,.048,steel,10,along)
  for(const z of [-4.611,-1.278,1.91,4.992,8.49,11.751,15.45])support(b,main,z,true)
  for(const z of [-3.541,.879,5.188,9.556,13.985]){
    const end=z<2?-2.794:-1.186
    b.cyl((main+end)/2,y,z,.036,end-main,cast,10,along)
    b.cyl(main,y,z,.071,.171,sleeve,12,out)
    b.cyl(main+.138,y,z,.051,.067,steel,9,along)
    plug(b,end,z,1)
    for(const x of [-24.288,-20.853,-17.925,-14.638,-11.401,-8.095,-4.976,-3.296,-1.411]){
      if(x>end-.1)continue
      support(b,x,z)
    }
    for(let i=0;i<7;i++){
      const x=i===6?-1.875:-23.693+3.728*i
      if(x<end-.3)pendant(b,x,z)
    }
  }
  // The loading aisle is served from the opposite wall, on either side of
  // J. No feed passes through the rolling shutter, duct or overhead lamp.
  for(const z of [8.982,13.384]){
    b.cyl(13.148,y,z,.036,25.004,barrel,10,along)
    b.cyl(25.62,y,z,.077,.067,iron,12,along)
    plug(b,.646,z,-1)
    for(const x of [1.106,4.381,7.453,10.694,13.993,17.176,20.457,23.788])support(b,x,z)
    for(let i=0;i<7;i++)pendant(b,1.694+3.72*i,z)
  }
}

// The upper tungsten feed passes behind the hose cabinet riser, bends
// around the return and finishes inside the two concrete wall sleeves.
export function reserveRun(b:Kit){
  const x=-25.618,z=16.269,h=2.674
  b.rod(x,h,-5.15,x,h,z-.161,.013,iron)
  b.rod(x+.161,h,z,-.1,h,z,.013,iron)
  tube(b,[[x,h,z-.163],[x+.012,h,z-.099],[x+.048,h,z-.048],
    [x+.099,h,z-.012],[x+.163,h,z]],.013,iron,8,7)
  for(let i=0;i<9;i++){
    const p=-4.504+i*2.421
    b.cyl(x,h,p,.02,.034,steel,7,out)
    b.box(x-.021,h,p,.022,.068,.027,ring)
  }
  for(let i=0;i<10;i++){
    const p=-24.62+i*2.607
    b.cyl(p,h,z,.02,.034,steel,7,along)
    b.box(p,h,z+.02,.027,.068,.022,ring)
  }
  for(const u of [-21.281,-5.209]){
    b.box(u,h,16.256,.143,.097,.079,a.rim)
    b.cyl(u,2.599,16.251,.018,.15,steel,9)
  }
  for(const v of [-2.72,9.145]){
    b.box(-25.593,h,v,.119,.112,.148,a.rim)
    b.cyl(-25.592,2.549,v,.017,.234,steel,9)
  }
}

export function parkingLightFeed(b:Kit,x:number,sites:number[]){
  // An EMT run fixed to the slab feeds one line of strip lights. Each
  // outlet touches the fixture's left insert and the flex below it.
  const c=x-.579
  b.cyl(c,3.374,5.575,.014,21.45,steel,7,out)
  for(let j=0;j<9;j++){
    const z=-4.643+j*2.585
    b.box(c,3.388,z,.077,.024,.024,iron)
    b.cyl(c,3.374,z,.019,.029,iron,7,out)
  }
  for(const z of sites)outlet(b,c,z)
}

function outlet(b:Kit,c:number,z:number){
  b.box(c,3.373,z,.133,.054,.137,iron)
  b.box(c,3.342,z,.123,.009,.124,steel)
}

// A short return above the fire main serves the grille lamp on the wall
// side of the beam. Its cable comes through a sleeve in the west wall.
export function grilleFeed(b:Kit,x:number,z:number){
  const wall=-25.65,c=x-.579,mid=(wall+c-.0665)*.5
  outlet(b,c,z)
  b.cyl(mid,3.374,z,.014,c-.0665-wall,steel,7,along)
  b.cyl(wall+.023,3.374,z,.024,.046,iron,9,along)
  b.box(mid,3.388,z,.024,.024,.077,iron)
  b.cyl(mid,3.374,z,.019,.029,iron,7,along)
}

export function rampLightFeed(b:Kit){
  // In the ramp the conduits cross the concrete ribs. Two parallel steel
  // runs stay below the beam and slip over the luminaires using short
  // curved tails, with a take-off box on every branch.
  const z=12.434
  for(const s of side)b.cyl(13.173,2.942,z+s*.054,.024,24.954,steel,8,along)
  b.box(.711,2.944,z,.169,.103,.227,iron)
  const brackets=[1.003,...rampBays.flatMap(b=>[b.column,b.column+2.434]),23.654]
  for(const u of brackets){
    const h=rampBays.some(v=>v.column===u)?3.034:3.4
    b.box(u,2.897,z,.053,.042,.301,iron)
    for(const s of side){
      const v=z+s*.121
      b.cyl(u,(2.853+h)/2,v,.009,h-2.853,steel,6)
      b.cyl(u,2.865,v,.017,.015,iron,6)
      b.box(u,h-.011,v,.088,.022,.065,iron)
    }
  }
  for(const x of [entryLamp,...rampBays.map(b=>b.lamp),endLamp]){
    b.box(x,2.94,z,.156,.104,.217,iron)
    tube(b,[[x,2.94,z-.101],[x,2.958,z-.263],[x,3.168,11.969],
      [x,3.341,11.832],[x,3.38,11.706]],.014,steel,8,6)
  }
}

// Flanged rectangular air duct resting on strut across two threaded rods.
// These are the same Z centres used by the return grilles in systems.ts.
export function rampDuct(b:Kit,wall:number,dir:number){
  const z=wall+dir*duct.offset
  const zinc=small(paint('steel',0x85867d,.54))
  const liner=paint('enamel',0x656961,.67)
  b.box(12.875,duct.y,z,25.55,.438,duct.depth,liner)
  for(const x of [.71,2.465,4.743,7.193,9.448,11.641,13.876,15.956,17.721,20.136,22.339,24.649]){
    b.box(x,duct.y,z,.041,.471,duct.depth+.043,zinc)
    b.box(x,2.526,z,.064,.041,.701,iron)
    for(const t of side){
      const v=z+t*.323
      b.cyl(x,2.94,v,.007,.919,zinc,6)
      b.cyl(x,2.496,v,.015,.019,steel,6)
      b.cyl(x,3.389,v,.022,.022,iron,7)
    }
  }
}
