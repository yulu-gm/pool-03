import type { Kit } from '../../shared/kit'
import { api as a, side, pi, up, round, label, screw } from './shop'
import { drape, stockForm } from './paper'
import { booth, queue } from './payments'
import { workdesk, seat } from './office'
import { copier } from './duplicating'
import { rollingFile } from './rolling-file'
import { filing } from './records-filing'
import { transferBay, nightDoor, crashRail, cubbies, trolley } from './records-night'

function rocker(b:Kit,yaw:number,x:number){
  b.group(x,1.28,-6.88,yaw,k=>{
    k.box(0,0,.016,.096,.152,.032,round(a.abs,.005))
    k.box(0,0,.035,.047,.076,.009,a.rim)
    k.motion({key:'copywet',pivot:[0,0,.037],turn:[.44,0,0]},u=>{
      u.box(0,0,.042,.035,.063,.022,a.key,[-.22,0,0])
    })
    for(const s of side)screw(k,0,s*.059,.033)
    k.print(0,.149,.002,.249,.072,label('COPY ROOM','LIGHTS','#d5cba5','#463d2c',190,63))
    k.box(0,.149,.0005,.251,.0729,.002,a.steel)
  })
}
export function copy(b:Kit){
  copier(b)
  rocker(b,pi/2,-18.8)
  rocker(b,-pi/2,-19)
  // Close the gap behind the mobile unit. The old open back could be
  // reached end-on by a 62 cm body without moving the cabinet at all.
  for(const s of side){
    const z=-9.6+s*2.451
    b.box(-18.189,1.121,z,1.222,2.242,.098,a.sage)
    b.block(-18.189,1.121,z,1.222,2.242,.098,'archive-stop')
    b.box(-18.189,2.245,z,1.234,.032,.113,a.iron)
    b.box(-17.576,1.105,z,.021,2.199,.104,a.iron)
  }
  rollingFile(b)
  for(const s of side)for(const z of [-13.42,-6.66])workdesk(b,-12.3+s*3.78,z,0,z< -10?3:2,true)
  b.motion({key:'copywet',hide:true},k=>{
    workdesk(k,-14.1,-11.3,0,1,true)
    workdesk(k,-14.1,-9.52,0,3,true)
  })
  b.motion({key:'copywet',show:true},k=>{
    for(const z of [-13.42,-6.66])workdesk(k,-10.68,z,0,4,true)
    for(let j=0;j<3;j++)k.group(-16.44,0,-10.2+j*.54,.2*j,q=>drape(q,[0,.003,0],.215,.279,stockForm(j),up,.01))
  })
}
export function archive(b:Kit){filing(b)}

export function waiting(b:Kit){
  booth(b)
  for(const x of [-29.1,-20.7])for(const s of side)seat(b,x+s*.4,14.68,0,a.teal,false)
  queue(b)
}

export function ghost(b:Kit){
  for(let i=0;i<9;i++){
    const x=6.73+1.444*i
    if(i===5){
      b.motion({key:'dispatch',hide:true},k=>transferBay(k,x,i))
      b.motion({key:'dispatch',show:true},k=>nightDoor(k,x))
      crashRail(b,x)
    }else transferBay(b,x,i)
  }
  for(const x of [7.85,10.79])cubbies(b,x)
  trolley(b,17.93,-5.07,false)
  trolley(b,17.93,-6.77,true)
}
