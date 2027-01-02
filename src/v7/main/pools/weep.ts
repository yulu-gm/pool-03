import type {Kit,Surface} from '../../shared/kit'
import {fill,graphic} from '../../../print'
import {rng} from '../craft/shop'

const trace:Surface={mat:'trace',color:0xffffff,rough:.91,density:6}
// Start a wash at the actual fixing, behind its lip. The broken core
// varies in width and direction. The wet halo fades over several courses.
const washes=Array.from({length:7},(_,k)=>graphic('pool:capillary '+k,87,163,(g,w,h)=>{
  const rand=rng(7841+k*941),copper=k<4
  const tone=copper?'52,97,83':'118,85,53'
  for(let j=0;j<5;j++){
    const u=.5*w+(j-2)*(.039+.061*rand())*w
    const d=h*(j===2?.938:.236+.604*rand()**2)
    const spread=3+5*rand(),s=rand()*.02-.01
    let x=u
    for(let i=0;i<d;i++){
      x+=s+.57*(rand()-.5)
      const m=1-i/d
      const a=(.6+.4*rand())*m
      fill(g,'rgba('+tone+','+.161*a+')',x-spread,i,2*spread,1.3)
      if(rand()<.68)fill(g,'rgba('+tone+','+.43*a+')',x-1.6,i,4*m+.41,1.22)
      if(rand()<.37)fill(g,'rgba(214,201,150,'+.492*a+')',x-3-rand()*3,i,1.82,1.13)
      if(rand()<.41)fill(g,'rgba(102,71,35,'+.577*a+')',x+rand()*3,i,.7+rand(),1.33)
    }
  }
}))

export function weep(b:Kit,x:number,y:number,z:number,w:number,h:number,yaw:number,k:number){
  b.print(x,y-h/2,z,w,h,washes[k],yaw,trace)
}
