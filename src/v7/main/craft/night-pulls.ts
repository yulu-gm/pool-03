import {BufferGeometry, Float32BufferAttribute} from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {api as a,out,paint,pi,round,side,small} from './shop'
import {glaze,rub,touch} from './occupation/wear'

// The two middle banks supply the night sorter. A few replacement pans
// were stove enamelled separately from their carcasses. Keep the red
// file card as the only strong colour in this run.
const service=paint('enamel',0xaba594,.408)
const reserve=paint('enamel',0x7e8274,.528)
function byDoor(bank:number,row:number){
  return row===2&&(bank===3||bank===4||bank===6)||row===1&&bank===4
}

export function drawerPaint(bank:number,row:number,stock:Surface){
  const match=(bank===4&&row===2)||(bank===1&&row===0)?service:
    (bank===6&&row===1)||(bank===2&&row===3)?reserve:stock
  return {...round(match,.0027),density:byDoor(bank,row)?44:9}
}

const shoe=small(round(a.iron,.002))
const latch=small(paint('steel',0xa39b83,.368))
const plated=small(paint('steel',0xbbb6a7,.283))
const dull=small(paint('steel',0x8f918a,.462))

function casting(p:number[],c:number[],indices:number[]){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setAttribute('color',new Float32BufferAttribute(c,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// Absolute Y offsets and depths from the drawer datum in mm. A cast
// thumb release slopes forward over the clasp. Pressed lower grips have
// a turned, rounded lip. Retain sharp die lines at the two cut ends.
const catchProfile=[[39,.95,.46],[38,5,.67],[31,17,.91],[28,19,1],[24,19,.88],[20,16,.65],[14,7,.42],[6,6,.34],[6,.95,.27]]
const pullProfile=[[-47,27,.47],[-32,27,.46],[-29,30,.94],[-29,38,1],[-31,41,.89],[-34,43,.92],[-43,43,.73],[-47,40,.61],[-49,34,.45]]
function rolled(section:number[][],length:number){
  const p:number[]=[],c:number[]=[],ix:number[]=[],n=section.length
  for(let i=0;i<n;i++){
    const [y,z,h]=section[i]
    for(const s of side){
      p.push(s*length*.5,y*.001,z*.001)
      c.push(h,h,h)
    }
    const a=i*2,b=(a+2)%(n*2)
    ix.push(a,b,a+1,a+1,b,b+1)
  }
  for(const s of side){
    const b=p.length/3
    for(const [y,z,h] of section){
      p.push(s*length*.5,y*.001,z*.001)
      c.push(h*.72,h*.71,h*.66)
    }
    for(let i=2;i<n;i++)ix.push(b,b+i-(s>0?1:0),b+i-(s>0?0:1))
  }
  return casting(p,c,ix)
}

// Replacement stock is a bent Ø17 rod fixed through the same 248 mm
// hole centres. The straight grip and bends share normals. Dark nickel
// survives inside the bends and where both ferrules bear against it.
function replacement(){
  const p:number[]=[],c:number[]=[],ix:number[]=[],n=12
  function ring(x:number,z:number,t:number,wear:number){
    const start=p.length/3
    for(let i=0;i<n;i++){
      const u=Math.cos(i*2*pi/n),v=Math.sin(i*2*pi/n)
      p.push(x+.0085*u*Math.cos(t),v*.0085,z+.0085*u*Math.sin(t))
      const h=(.84+.158*u)*wear
      c.push(h,h,h*.97)
      if(start){
        const a=start+i,b=start+(i+1)%n
        ix.push(a-n,a,b-n,b-n,a,b)
      }
    }
  }
  ring(-.124,.005,pi,.4)
  for(const s of side){
    for(let i=0;i<=6;i++){
      const t=pi*.5*((s<0?2:1)-i/6)
      ring(s*.108+.016*Math.cos(t),.018+.016*Math.sin(t),t,.61+.264*Math.sin(t))
    }
    if(s<0)for(const x of [-.082,.046])ring(x,.034,pi/2,1)
  }
  ring(.124,.005,0,.4)
  return casting(p,c,ix)
}

export function transferPull(k:Kit,y:number,bank:number,row:number){
  const refit=(bank===4&&(row===1||row===2))||(bank===1&&row===0)||(bank===6&&row===2)
  const active=(row===2&&bank>0&&bank<8)||(row===1&&bank===4)
  // Record the real triangle outline for the close banks. The pan
  // directly in the dispatch path changes state and casts no baked
  // shadow. Keep the remaining small hardware on the cheaper path.
  const receiver=byDoor(bank,row)
  const hardware=(stock:Surface)=>receiver?{...stock,shadow:undefined}:stock
  // One sample at the screw centre would sit entirely inside the
  // adjoining arm. A 6 × 6 receiving face also resolves the bright rim
  // of a 30.6 mm washer. This adds no geometry or global density.
  const seat=(stock:Surface)=>receiver?{...stock,density:192,shadow:undefined}:stock
  // The card remains legible through a narrow folded lower lip.
  k.box(0,y+.067,.00824,.156,.005,.00225,active?plated:shoe)
  if(refit||active){
    // Pressure creases and rolled returns hold the new card in place.
    // On original pans these clips remain dark against their frames.
    for(const d of side){
      k.box(d*.075,y+.092,.00824,.006,.045,.00225,refit?latch:shoe)
      if(refit){
        k.box(d*.083,y+.09,.00169,.012,.017,.00149,shoe)
        k.cyl(d*.086,y+.09,.00275,.0038,.00089,plated,10,out)
        k.cyl(d*.086,y+.09,.00322,.00112,.00012,shoe,7,out)
      }
    }
  }
  k.mesh(rolled(catchProfile,.198),0,y,0,hardware(active?latch:shoe))
  if(refit){
    k.mesh(replacement(),0,y-.039,0,hardware(plated))
    for(const s of side)k.cyl(s*.124,y-.039,.0034,.0153,.0051,seat(latch),16,out)
  }else{
    k.mesh(rolled(pullProfile,.268),0,y,0,hardware(active?plated:dull))
    for(const s of side)k.box(s*.124,y-.039,.0146,.018,.03,.0276,seat(shoe))
  }
  // Thumb and knuckle wear varies with handedness, not shelf index.
  if(active||refit){
    const d=bank===2||bank===7?-1:1
    k.print(d*.017,y-.004,.0015,refit?.243:.186,.107,touch,[0,0,d*.065],glaze)
    if(refit)k.print(-.069,y-.063,.00156,.116,.012,rub[bank%2],[0,0,-.038],glaze)
  }
}
