import { rooms, floors, type MainRoom } from '../../shared/world'
import type { Kit } from '../../shared/kit'
import { sides, pi, trim, mineral, nickel, bright, putty, reveal, recess } from './finish'

const foot=.3048, cell=foot*2, long=foot*4
const tee=trim('enamel',0xbdb8a7,.54)
const cross=trim('enamel',0xb4b19e,.54)
const closet=trim('enamel',0x46433c,.63)
const aged=trim('enamel',0xa29b89,.56)
const hero=new Set(['hall','typing','desk','gate','tea'])
export const hallLights=Array.from({length:6},(_,i)=>7.5+(i-2.5)*cell*7)

// A four-foot recessed troffer occupies a whole grid bay. The face sits
// inside a beaded door with two spring latches opposite the piano hinge.
function troffer(
  b: Kit, x: number, y: number, z: number, id: string, index: number,
  power:number, circuit:number, close:boolean,
) {
  // Relamping records. A new plug-in pair reads cooler. One side of the
  // old fitting can be spent while the rest of the branch is still live.
  const single=index%13===7&&close&&id!=='hall'
  const tint=single?0xffedc4:index%8===1?0xd1ecff:index%4===2?0xd5f8e7:index%5===3?0xffe9bf:0xeffaee
  const w=.528,d=1.126,flux=power*(single?.5:1)
  const h=y-.065
  b.box(x,y-.012,z,.586,.024,1.195,aged)
  b.box(x,y-.033,z,.568,.018,1.171,putty)
  b.box(x,y-.047,z,.554,.010,1.152,recess)
  const lit=single?w/2:w,X=x+(w-lit)/2
  if(single)b.box(x-w*.25,h+.006,z,w/2,.012,d,{...trim('lamp',0xcbbd9c,.59),density:7,circuit,emit:0})
  if(flux>0){
    // The emitter follows only the working half of a split diffuser.
    // Low-glare lenses over the typing bench, plan drawers and
    // visitor card table. Keep the narrow lenses in the chase aisle.
    const wide=id==='typing'&&(index===2||index===6||index===9)||id==='desk'&&index===6
    b.box(X,h+.006,z,lit,.012,d,{...trim('lamp',tint,.43),density:7,circuit,emit:4.3*power,batwing:wide})
    b.light({x:X,y:h-.0008,z,w:lit,d,color:tint,power:flux,distribution:wide?'batwing':'prism',circuit,id:id+':'+index})
  }else b.box(x,h+.006,z,w,.012,d,{...trim('lamp',0xb2ae98,.56),density:7,emit:0})
  for(const s of sides){
    b.box(x+.273*s,h+.004,z,.017,.024,1.16,putty)
    b.box(x,h+.004,z+s*.572,w,.024,.016,putty)
    if(!close)continue
    b.box(x+.278,h-.009,z+.389*s,.029,.006,.075,nickel)
    b.box(x+.278,h-.013,z+.389*s,.021,.003,.039,reveal)
    b.rod(x-.27,h-.006,z+.4*s-.054,x-.27,h-.006,z+.4*s+.054,.006,bright,6)
  }
}

function diffuser(b:Kit,x:number,y:number,z:number,returning:boolean,show:boolean){
  const length=returning?1.18:.58,center=returning?z:z-.305
  b.box(x,y-.011,center,.577,.019,length,putty)
  b.box(x,y-.022,center,.536,.005,length-.04,closet)
  if(!show)return
  if(returning){
    const teeth=20
    for(let n=0;n<teeth;n++){
      const t=(n-(teeth-1)*.5)*.0545
      b.box(x,y-.035,center+t,.526,.027,.018,aged,[.46,0,0])
    }
    for(const side of sides)b.box(x+side*.274,y-.028,center,.011,.026,1.158,nickel)
  }else{
    // Successive pressed cones have a shadow line between their overlaps.
    for(let n=0;n<4;n++){
      const span=.528-.108*n
      b.box(x,y-.032-.012*n,center,span,.015,span,tee)
      if(n<3)b.box(x,y-.041-.012*n,center,span-.051,.006,span-.051,closet)
    }
    b.cyl(x,y-.078,center,.015,.008,aged,10)
    b.cyl(x,y-.083,center,.005,.005,recess,7)
  }
}

function alarm(b:Kit,x:number,y:number,z:number){
  // Flush escutcheon, thermal element and brass deflector.
  b.cyl(x,y-.009,z,.045,.018,putty,12)
  b.cyl(x,y-.019,z,.028,.012,nickel,10)
  b.cyl(x,y-.034,z,.006,.029,trim('glass',0x9a4530),7)
  for(const side of sides)b.box(x+.013*side,y-.038,z,.005,.031,.006,bright)
  b.cyl(x,y-.054,z,.021,.003,trim('brass',0xb8a06d),10)
}

// Mineral-fibre tile sizes are the US 24 × 48 inches. Lay out each ceiling
// from the room axis so perimeter cuts share the residual span. The east
// hall uses seven modules per bay to stay close to the V7H lamp positions.
export function suspended(b:Kit){
  for(const key of floors.L0.rooms){
    const r=rooms[key as MainRoom], id=r.id, close=hero.has(id)
    const y=r.h, M=id==='hall'?hallLights[0]:r.x, Z=r.z
    const margin=.17
    const x0=r.l+margin,x1=r.right-margin,z0=r.t+margin,z1=r.b-margin
    b.box(r.x,y+.044,r.z,r.w,.088,r.d,mineral)
    const cut=[x0]
    for(let i=-Math.ceil(r.w/cell);i<=Math.ceil(r.w/cell);i++){
      const x=M+(i+.5)*cell
      if(x<x0+.052||x>x1-.052)continue
      cut.push(x)
      b.box(x,y-.003,r.z,.022,.006,z1-z0,tee)
    }
    cut.push(x1)
    for(let i=-Math.ceil(r.d/long);i<=Math.ceil(r.d/long);i++){
      const z=Z+(i+.5)*long
      if(z<z0+.052||z>z1-.052)continue
      for(let j=1;j<cut.length;j++){
        const a=cut[j-1],e=cut[j]
        b.box((a+e)/2,y-.0028,z,e-a-.022,.0056,.019,cross)
      }
    }
    let j=0
    const light=(i:number,k:number,power:number,circuit=0)=>{
      const x=M+i*cell,z=Z+k*long
      if(x-.292<x0||x+.292>x1||z-.588<z0||z+.588>z1)throw Error('Light off grid '+id+' '+x+' '+z)
      troffer(b,x,y,z,id,j++,power,circuit,close)
    }
    const vent=(i:number,k:number,returning=false)=>diffuser(b,M+i*cell,y,Z+k*long,returning,id!=='west'&&id!=='stair')
    if(id==='hall'){
      for(let q=0;q<6;q++){
        const i=7*q, circuit=1+q
        light(i,0,[.673,.187,1.003,.248,.368,.152][q],circuit)
        light(i+1,-2,[.162,.283,.057,.171,.513,.076][q],circuit)
        if(q!==2&&q!==4)light(i-1,2,[.182,.087,0,.645,0,.115][q],circuit)
        if(q%2===0)vent(i+3,1,true)
        else vent(i-2,-1)
        alarm(b,M+(i+1.8)*cell,y,Z+.29)
      }
    }else if(id==='typing'){
      for(const i of [-9,-3,3,9])for(const s of sides)light(i,2*s,s<0?(i===3?.134:i===-9?.296:i===-3?.832:.786):(i===-3?.101:i===9?.228:.91))
      for(const i of [-6,6])light(i,0,i<0?.28:.805)
      vent(-6,-2,true); vent(5,2); vent(10,0,true)
    }else if(id==='ghost'){
      for(const i of [-7,0,7])light(i,0,.25,7)
      vent(4,1,true)
    }else if(id==='cloth'||id==='copy'||id==='wet'){
      const levels=id==='wet'?[.74,.25,.26,.813,.535,.221,.775,.358]:
        id==='cloth'?[.424,1.071,.93,.212,.551,.764,.204,.623]:
        [.321,.831,1.034,.295,.842,.39,.696,.588]
      for(const i of [-5,0,5])for(const s of sides)light(i,2*s,levels[j])
      for(const i of [-4,4])light(i,0,levels[j])
      vent(0,1,true)
    }else{
      const span=r.w>11.6?6:5
      const desk=[.922,.732,.205,.317,0,.135,.658,.761,.204]
      const tea=[.813,.32,.121,1.06,.34,.215,1.113,.55]
      // Keep the return dim along the double pipe. The west pair was
      // relamped over the board lineup. C retains its half-lit lens.
      const gate=[.284,.386,.756,.385,.392,.982,.186,1.034,.31]
      const levels=id==='meet'?[.419,.83,1.029,.573,.857,.474,.291]:
        id==='wait'?[.69,.412,.66,.288,1.03,.336,.863]:undefined
      for(const i of [-span,0,span])for(const k of [-2,0,2]){
        if(id==='tea'&&k===0&&i===0)continue
        if(!close&&k===0&&i!==0)continue
        // Bring the visitor desk's low-glare lens forward a grid bay.
        // Its short side used to wash the pier across the reading area.
        light(id==='desk'&&j===6?i-1:i,k,id==='desk'?desk[j]:id==='gate'?gate[j]:id==='tea'?tea[j]:levels?.[j]??.85)
      }
      vent(-2,1,true); vent(2,-1)
    }
    if(close&&id!=='hall')for(const n of sides)alarm(b,r.x+n*2.24,y,r.z+.31)
  }
}
