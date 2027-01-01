import {annexRooms,annexEdges,annexGates,annexObjects,openFront} from './secondHand.js'
// East is +x and south is +z. The narrow return door is in the shared
// 2.80 m wall between the parcel hall and the southern escalator.
const rooms=[
  ['receiving','卸货口',.8,1.9,1.7,1.15],
  ['sorting','分拣间',2.5,1.9,3.5,1.55],
  ['parcel','寄存处',6,1.9,2.2,1.35],
  ...annexRooms
]
const edges=[
  ['market','receiving'],['receiving','sorting'],['market','sorting'],
  ['sorting','escalator'],['sorting','parcel'],['parcel','second'],
  ['escalator','parcel'],...annexEdges
]
const gates={
  marketreceiving:[-20.8,6.65,2.9], receivingsorting:[-12.95,11.25,2.65],
  marketsorting:[-8.15,6.65,2.6], sortingescalator:[6.65,6.65,3.05],
  sortingparcel:[11.55,13.65,2.75], parcelsecond:[21.8,6.65,2.75],
  escalatorparcel:[12.61,6.65,1.76],...annexGates
}
const start=[-11.55,.2], hunter=[-2.4,.25]
const pickup=[21.8,7.5],intercept=[-8,0],west=[-29.45,0],south=[7.28,.28]
// Paired starts and goals keep M from serving as an instant retreat at the
// entrance to the shopping street. The two parcel runs test different traps.
const scenarios=[
  {label:'商街到扶梯',title:'穿过收货门',start,hunter,dest:south,exit:'南扶梯',tip:'迎面的脚步挡住商街。试着从修表台对面的收货门绕过去。'},
  {label:'归还门',title:'寄存处的第二扇门',start:pickup,hunter:[14.35,0],dest:south,exit:'南扶梯',tip:'旧货市场入口有人。沿寄存柜找绿门，分拣间和旧货市场都可以绕开。'},
  {label:'寄存处到西梯',title:'听见脚步，折回后场',start:pickup,hunter:intercept,dest:west,exit:'商街西梯',tip:'脚步正从西面逼近。试着穿过寄存柜，或先出归还门，再折回后场。'},
  {label:'穿修表铺',title:'走后巷绕开摊位',start:[-25.7,0],hunter:[-17.65,.15],dest:south,exit:'南扶梯',tip:'直走会撞上追兵。贴着表柜进后巷，在配件行和维修铺间选一个出口。修表长台下可双向穿行。'},
  {label:'绕拆机库',title:'回收区的两道门',start:[16.88,.12],hunter:[20.9,.25],dest:[21.8,12.2],exit:'寄存处',tip:'前面的寄存处被堵。旧货摊背后留着两道卷帘门，绕到拆件后场再从回收区出来。'}
]
const runs=[
  {
    name:'绕开正面', note:'商街迎面被堵，拐进收货门。追兵跟入分拣间后，绕过纸箱，从另一侧折回扶梯。',
    player:[start,[-9.35,.2],[-8.15,1.6],[-8.15,8.25],[-7,9.1],[5.55,9.1],[6.65,8.45],[6.65,1.05],south],
    enemy:[hunter,[-6.9,0],[-8.15,1.7],[-8.15,10.7],[-7.05,11.65],[-2.65,11.65],[-1.4,9.35],[5,9.35],[6.4,8.2],[6.4,2.6]],
    marks:[[-8.15,6.65,'收货门'],[-5.25,10.43,'高货垛'],[6.65,0,'扶梯口']]
  },
  {
    name:'反绕寄存处', note:'追兵折回扶梯堵门。沿分拣台背面进入寄存处，绕开柜排，穿过旧货摊从东面回来。',
    player:[start,[-9.35,.2],[-8.15,1.6],[-8.15,10.55],[-7.2,11.65],[-4.2,11.65],[-2.55,13.65],[14.25,13.65],[15.9,12.2],[21.8,12.2],[21.8,8.2],[21.8,2.1],[20.2,.1],[8.5,.46],[7.28,.28]],
    enemy:[hunter,[5.1,.65],[6.65,1.2],[6.65,9.4],[3.5,9.4],[2.3,10.6],[2.3,13.6],[14.25,13.6],[15.9,12.2],[21.8,12.2],[21.8,2],[20,.1],[11.8,.1]],
    marks:[[6.65,6.65,'堵截'],[11.55,13.65,'寄存处'],[21.8,6.65,'旧货摊'],[6.65,0,'扶梯口']]
  },
  {
    name:'再绕西环', note:'收货门后听见扶梯那边的脚步，立刻右转去卸货口。绕过整排商铺，赶在追兵探头前穿回原路。',
    player:[start,[-9.35,.2],[-8.15,1.6],[-8.15,9.9],[-9.55,11.25],[-19.65,11.25],[-20.8,10.1],[-20.8,1.75],[-19.35,.2],[-9,.2],[-2,.2],[4.85,.53],[7.28,.28]],
    enemy:[hunter,[5.1,.65],[6.65,1.35],[6.65,8.1],[5.15,9.2],[-.55,9.2],[-2.73,11.65],[-7.2,11.65],[-8.15,10.7],[-8.15,8.1],[-8.15,1.8],[-7,.35],[5,.37],[6,.64]],
    marks:[[-20.8,6.65,'卸货口'],[-8.15,.2,'二次穿越'],[6.65,0,'扶梯口']]
  },
  {
    name:'归还门后的脚步',note:'从寄存处出发。绿门外传来鞋底摩擦声，贴着扶梯后墙折进分拣间，穿过卸货口，赶到西梯。',
    player:[pickup,[15,8.28],[13.04,8.15],[12.61,6.65],[11.83,5.94],[7.32,5.94],[6.65,6.65],[6.1,8.44],[3.94,8.68],[-7.92,9.36],[-11.98,10.13],[-13.05,10.61],[-19.6,10.61],[-20.8,6.65],[-22.29,5.35],west],
    enemy:[intercept,[-1.05,.6],[.92,1.08],[6.11,4.18],[6.03,5.51],[5.58,7.14],[5.52,7.38],[4.05,8.32],[-5.96,9.33],[-11.95,10.3],[-13.17,10.95],[-19.57,10.67],[-20.8,6.65],[-22.29,5.35],[-26.2,2.41]],
    marks:[[21.8,7.5,'寄存处'],[12.61,6.65,'归还门'],[6.65,6.65,'折返'],[-20.8,6.65,'卸货口'],west.concat('商街西梯')]
  },
  {
    name:'修表铺后巷',note:'拐入修表铺，贴柜台东端绕到备货巷。追兵还在查配件行，趁机从维修铺另一头冲回扶梯。',
    player:[[-25.7,0],[-23.95,-1.35],[-23.95,-7.55],[-22.66,-9.08],[-22.66,-13.25],[-24.08,-14.29],[-27.6,-14.58],[-27.6,-18.87],[-10.15,-18.87],[-10.15,-14.6],[-9.35,-13.6],[-4.02,-13.6],[-3.45,-12.12],[-3.45,-1.37],[-2.07,.28],[4.8,.65],south],
    enemy:[[-28.92,0],[-24.03,-1.28],[-23.95,-7.62],[-22.69,-9.8],[-22.69,-13.47],[-23.7,-14.54],[-27.48,-14.84],[-27.61,-18.78],[-15.9,-18.78],[-15.9,-14.16],[-14.99,-13.38],[-14.99,-10.49],[-19.87,-10.38],[-19.87,-1.19]],
    marks:[[-23.95,-6.65,'修表铺'],[-15.9,-17.15,'配件行'],[-3.45,-6.65,'维修铺']]
  },
  {
    name:'拆机库折返',note:'绕过电视机堆，从拆件后场折向回收柜。听见身后的轮声，贴着东墙出门，就能从旧货摊另一侧切回寄存处。',
    player:[[16.88,.12],[15.27,-1.25],[15.27,-4.92],[15.98,-6.13],[15.98,-12.42],[17.18,-13.65],[19.85,-13.93],[19.85,-18.96],[24.65,-18.96],[24.65,-13.32],[28.97,-13.15],[29.1,-8.09],[28.77,-6.65],[29.42,-4.92],[29.42,-1.06],[28.33,.34],[22.34,.46],[21.8,1.71],[21.8,12.2]],
    enemy:[[10.83,.25],[15.11,-.41],[15.32,-4.76],[15.95,-6.27],[15.95,-12.84],[17.21,-13.75],[19.82,-13.88],[19.85,-18.72],[24.65,-18.92],[24.65,-13.35],[29.03,-13.28],[29.15,-8.14],[28.82,-6.73],[29.39,-4.9],[29.39,-1.01],[27.8,.26],[22.55,.31],[21.8,1.93]],
    marks:[[15.98,-6.65,'拆机库'],[22.27,-18.85,'拆件后场'],[28.77,-6.65,'回收出口']]
  }
]
export const market={rooms,edges,gates,runs,scenarios,decorate}

// Layout is specified in site coordinates here and in the route survey. The
// wall cutter uses exactly the same sill coordinates for both sides of a door.
function decorate(r,b){
  const box=(x,y,z,...args)=>b.box(x-r.x,y,z-r.z,...args)
  const {id}=r
  const cream='white', slate='steel', chalk='chalk', stone='stone', green='accent', teal=0x638d86
  const pair=[-1,1]
  function pier(x,z){
    box(x,1.8,z,.54,3.6,.54,cream)
    box(x,.25,z,.63,.5,.63,stone)
    box(x,3.38,z,.9,.38,.79,chalk)
  }
  // Shutters terminate before each return wall; crossing the service apron
  // should feel like slipping in through a closed shop, not a secret portal.
  function shutter(x,z,w,n,sign=false){
    box(x,1.21,z,w,2.42,.18,slate)
    for(let i=0;i<12;i++)box(x,.15+i*.19,z-n*.095,w-.16,.04,.06,stone)
    for(const s of pair)box(x+s*(w-.085)/2,1.24,z,.11,2.48,.26,cream)
    box(x,2.62,z,w+.05,.4,.53,sign?green:cream)
    box(x,2.62,z-n*.275,w*.65,.18,.035,chalk)
  }
  function jamb(x,z,w){
    for(const s of pair)box(x+s*(w*.5+.03),1.29,z,.14,2.58,.39,stone)
    box(x,2.59,z,w+.18,.35,.47,teal)
    box(x,2.59,z-.25,w*.66,.13,.032,cream)
  }
  // A pallet of strapped parcels. Height is tactical: a wrapped load hides
  // a person completely; a single layer still gives a view over the counter.
  function load(x,z,w,d,h,n=2){
    box(x,.09,z,w,.17,d,slate)
    for(const s of pair)box(x+s*w*.36,.11,z,w*.08,.17,d+.06,stone)
    const dh=h>1.45?(h-.18)/3:(h-.18)/2
    for(let i=0;i<n;i++){
      const u=x+((i+.5)/n-.5)*w
      for(let j=0;j<(h>1.45?3:2);j++){
        box(u,.18+(j+.5)*dh,z,w/n-.03,dh-.02,d-.035,(i+j)%3===0?stone:cream)
        box(u,.18+(j+.57)*dh,z-.5*d,.19,.11,.018,chalk)
      }
      box(u,h+.005,z,.079,.017,d-.03,teal)
      for(const s of pair)box(u,(h+.18)/2,z+s*(d/2-.014),.079,h-.16,.026,teal)
    }
  }
  if(annexObjects(r,b,box,load))return true
  if(id==='market'){
    // The through-axis is deliberately visible from a distance. A returning
    // player recognises its two shaded side openings by their unequal bays.
    for(const side of pair){
      for(const x of [-28.5,-22.25,-17.95,-12.75,-5.76,-2.42])pier(x,side*2.58)
      box(-15.75,3.28,side*2.58,28.94,.35,.33,stone)
    }
    for(let i=0;i<7;i++)if(i!==3){
      const x=-28.05+i*4.1
      const gate=[annexGates.marketwatchFix,annexGates.marketspares,annexGates.marketserviceLab].find(v=>Math.abs(x-v[0])<.01)
      if(gate)openFront(box,x,4.04,gate[2],i===1?1:i===2?2:3)
      else shutter(x,-6.09,4.04,-1,i===4)
    }
    // Former bag check, with a separate narrow bank for daily rentals.
    box(-15.75,1.29,-6.26,3.99,2.58,.21,stone)
    box(-15.75,2.64,-6.07,4.02,.37,.56,green)
    for(const x of [-15.28,-14.72,-14.16]){
      box(x,1.09,-5.61,.55,2.17,.78,slate)
      for(let j=0;j<4;j++)box(x,.32+j*.52,-5.21,.51,.484,.055,cream)
    }
    for(const [x,w] of [[-26.42,7.68],[-16.92,4.15],[-12.23,4.99],[-4.15,4.94]])shutter(x,6.11,w,1)
    jamb(-20.8,6.03,2.95)
    jamb(-8.15,6.03,2.66)
    // Leave the bay opposite the sorting door open for the watch repair table.
    for(const [x,z,w] of [[-15.35,2.8,4.08],[-26.40,-2.8,3.00]]){
      box(x,1.02,z,w,2.04,1.41,stone)
      box(x,2.16,z,w+.36,.24,1.68,cream)
      box(x,1.19,z-.72,w-.32,.78,.055,'glass')
      box(x,.84,z-.83,w-.2,.12,.3,chalk)
      for(const s of pair)box(x+s*w*.38,1.4,z-.755,.08,1.19,.075,cream)
      box(x,.23,z,w+.055,.46,1.45,slate)
    }
    // Sentry end-stop shortens the sightline through the receiving door.
    for(const x of [-18.42,-10.17]){
      box(x,1.07,4.89,1.08,2.14,1,cream)
      box(x,1.32,4.36,.9,1.19,.074,'glass')
      box(x,.43,4.36,.75,.29,.077,'dark')
    }
    return true
  }
  if(id==='receiving'){
    // A wrapped pallet sits inside the bend. A second path behind it
    // reaches the same post without a turn-in-place at the roll-up door.
    load(-17.56,9.06,3.35,1.94,2.08,3)
    load(-18.23,12.95,2.75,1.13,.85)
    load(-14.35,8.25,1.46,1.44,.86)
    shutter(-17.31,14.31,5.25,1,true)
    box(-23.5,1.22,10.65,.57,2.44,4.36,stone)
    for(let i=0;i<6;i++)box(-23.185,1.14,8.92+i*.69,.11,1.85,.58,cream)
    return true
  }
  if(id==='sorting'){
    // The ends of the three rollers never touch. Their offset creates a
    // fast front run and a second route with two genuine cross-cuts.
    load(-5.25,10.43,3.54,.96,2.03,3)
    load(-.04,11.64,2.34,1.62,2.04)
    load(6.27,11.55,5.59,1.61,1.99,5)
    load(-10.76,8.33,2.28,1.35,1.91)
    load(9.7,8.55,2.08,1.92,1.25)
    // The western end is reserved for the pass-through packing table.
    for(const [x,w] of [[.74,6.24],[7.86,3.91]]){
      for(const s of pair)box(x+s*(w-.28)/2,.44,15.84,.133,.86,1.07,slate)
      box(x,.842,15.84,w,.14,1.15,stone)
      const count=Math.ceil(w/.27)
      for(let k=0;k<count;k++)box(x+((k+.5)/count-.5)*w,.92,15.84,.145,.078,1.05,chalk)
      for(const s of pair)box(x+s*w*.2,1.21,15.8,.56,.5,.72,s<0?stone:cream)
    }
    // Postal cages hold the line of sight at both sides of the front run.
    for(const [x,w] of [[-3.24,4.38],[2.13,3.8]]) {
      box(x,1.085,7.354,w,2.17,.88,stone)
      for(let k=0;k<6;k++)box(x+(k-2.5)*(w-.1)/6,1.13,7.826,(w-.3)/6,1.84,.07,cream)
      box(x,2.15,7.4,w+.05,.125,.97,teal)
    }
    return true
  }
  if(id==='parcel'){
    // A parked roller grille and its green letterbox mark the return door.
    // All projecting parts sit above the 2.10 m clearance envelope.
    box(12.61,2.69,6.65,2.01,.35,.56,teal)
    for(const s of pair){
      box(12.61,2.68,6.65+s*.29,.92,.16,.028,chalk)
      box(12.61,2.69,6.65+s*.31,.56,.058,.018,green)
    }
    // The first cabinet blocks the direct diagonal. Two staggered rows
    // leave an east bypass and a way around the rear of the inner bank.
    function lockers(x,z,n){
      const width=.62*n
      box(x,1.065,z,width,2.13,1,slate)
      box(x,2.155,z,width+.12,.087,1.05,teal)
      for(const side of pair)for(let i=0;i<n;i++)for(let j=0;j<3;j++){
        const dx=x+(i+.5-n/2)*.62, y=.46+j*.67
        box(dx,y,z+side*.51,.586,.632,.061,i%2===0?cream:stone)
        box(dx+.175,y,z+side*.555,.082,.12,.03,slate)
      }
    }
    lockers(16.43,10.02,11)
    lockers(19.75,14,10)
    lockers(23.91,9.5,3)
    for(const s of pair)box(14.83+s*1.16,.28,7.45,.1,.51,.55,slate)
    box(14.83,.543,7.45,2.69,.157,.65,cream)
    return true
  }
  if(id==='second'){
    // Moving one row apart creates a real north–south cut through the
    // market instead of leaving the new southern cut behind a stall.
    function kiosk(x,z,w,canvas){
      box(x,.45,z,w,.9,1.37,stone)
      box(x,.91,z,w+.11,.13,1.51,chalk)
      box(x,2.53,z,w+.23,.154,1.82,cream)
      for(const side of pair){
        box(x+side*(w/2-.05),1.71,z,.09,1.64,.09,slate)
        box(x+side*w*.23,1.26,z,.77,.59,.77,cream)
      }
      if(canvas)box(x,1.72,z,w-.06,1.54,.21,stone)
      for(let i=0;i<7;i++)box(x+((i+.5)/7-.5)*w,2.37,z+.88,w/7,.195,.058,i%2===0?green:cream)
    }
    for(const x of [17.88,22.31,26.74])kiosk(x,-3.02,3.54,x!==22.31)
    kiosk(17.92,3.65,4.31,true)
    kiosk(25.98,3.43,4.66,true)
    shutter(22.34,-6.18,5.6,-1,true)
    for(const [x,,w] of [annexGates.secondsalvage,annexGates.secondsortingBay])
      openFront(box,x,2.91,w,2)
    jamb(21.8,6.07,2.87)
    return true
  }
  // Keep the exact original twin flights, handrails and landings.
  return false
}
