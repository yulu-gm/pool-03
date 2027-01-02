import {graphic,circle,line} from '../../../print'
import type {Kit} from '../../shared/kit'
import {pi,trim} from './finish'

const residue=trim('trace',0x736046,.96)
const scuff=trim('trace',0x4d453d,.92)
function random(seed:number){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// The inside corner of the tread is protected by the stringer and the
// guard base. Brooms reach the exposed sheet, but not the last few mm.
const dust=graphic('stairs:fillet',86,78,(g,w,h)=>{
  const rand=random(419837151)
  for(let i=0;i<120;i++){
    const x=rand()*w,y=rand()**3*h*.39
    circle(g,'#523b254f',x,y,.26+rand()*1.51)
  }
  for(let i=0;i<200;i++)circle(g,'#5d4227bc',rand()*w,rand()**2.19*h,.21+rand()*.71)
  const grad=g.createLinearGradient(0,0,0,h*.41)
  grad.addColorStop(0,'#32231880');grad.addColorStop(.22,'#58432b32');grad.addColorStop(1,'#50372900')
  g.fillStyle=grad;g.fillRect(0,0,w,h*.41)
})
// Unequal crescent-shaped toe marks on the vertical painted return.
const toe=Array.from({length:2},(_,i)=>graphic('stairs:toe:'+i,128,36,g=>{
  const rand=random(7366073+i*13)
  for(let k=0;k<28;k++){
    const u=9+rand()*63,v=12+rand()*16,dx=rand()*21+13
    g.beginPath()
    g.moveTo(u,v);g.quadraticCurveTo(u+dx*.54,v-7,u+dx,v-(i?3:1))
    g.strokeStyle=k%2?'#36291c46':'#46362459'
    g.lineWidth=rand()*.84+.47;g.stroke()
    circle(g,'#523d2a67',u+dx*.68,v-6,.7*rand())
  }
}))
export function dirt(b:Kit,tag:string,edge:number,y:number,s:number,half:number,j:number){
  const k=(tag.charCodeAt(0)*337+191*j+Math.round(Math.abs(53*y)))%28
  if(k%3===1||tag==='A'&&j===9){
    const z=k&1?1:-1,H=.107+.021*(k%4)
    b.print(edge+.167*s,y+.0012,z*(half-.013-H/2),.18,H,dust,[-pi/2,0,z>0?pi:0],residue)
  }
  if(k%4===2||tag==='A'&&j===8){
    const z=(k&4?1:-1)*(.26+.044*(k%7))
    b.print(edge+.0024*s,y-.113,z,.303+(k%5)*.041,.087,toe[k%3===0?0:1],-s*pi/2,scuff)
  }
}

// The turn is where a bag catches, leaving intermittent rubs on the
// outer wall. The dark streak and the pale repair never cover a junction.
const corner=Array.from({length:2},(_,i)=>graphic('stairs:bend:'+i,177,98,(g,w,h)=>{
  const rand=random(33397+i*7)
  for(let k=0;k<7;k++){
    const x=w*(.104+rand()*.59),y=h*(.092+rand()*.675),rise=.6+rand()*7
    for(let j=0;j<18;j++){
      const a=rand()*14,t=x+rand()*12,l=rand()*33
      line(g,j%2?'#644b363b':'#5d524341',.24+rand()*.8,t,y+a,t+l,y+a+rise*(l/30))
    }
    for(let j=0;j<8;j++)circle(g,'#352b1d64',x+rand()*46,y+rand()*21,rand()*.771)
  }
}))
export function bendWear(b:Kit,id:string,s:number,turn:number){
  if(id==='D'||id==='F')return
  const a=id==='E'||turn<0?1:0
  b.print(s-.0015,.793,a?.131:-.046,.852,.453,corner[a],-pi/2,scuff)
}
