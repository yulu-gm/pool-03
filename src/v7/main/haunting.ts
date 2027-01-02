import * as T from 'three'
import type {Kit,XYZ} from '../shared/kit'
import {graphic,stain} from '../../print'
import {hallLights} from './structure/ceiling'
import {rng,pi,up,tube,api} from './craft/shop'

// A single pair of service shoes. Only the broken tread blocks picked up
// enough water to print. They turn into the normally sealed fifth recess.
const step=[-1,1].map(side=>graphic('041-wet-'+side,103,205,(g,w,h)=>{
  const r=rng(65+side)
  g.translate(w*.5,0);g.scale(side,1)
  g.fillStyle='#261c12'
  g.beginPath()
  g.moveTo(-29,33);g.bezierCurveTo(-23,-2,19,-2,29,30)
  g.bezierCurveTo(47,94,16,114,19,129)
  g.lineTo(-20,129);g.bezierCurveTo(-20,102,-43,76,-29,33)
  g.closePath();g.fill()
  g.beginPath();g.moveTo(-22,143);g.lineTo(23,141);g.quadraticCurveTo(36,192,1,192)
  g.quadraticCurveTo(-34,191,-22,143);g.fill()
  g.globalCompositeOperation='destination-out'
  g.lineWidth=3;g.strokeStyle='black'
  for(let i=0;i<15;i++){
    const h=17+11.3*i
    g.beginPath();g.moveTo(-42,h);g.lineTo(-14,h+6);g.lineTo(0,h);g.lineTo(13,h+5);g.lineTo(42,h-2);g.stroke()
  }
  for(let j=0;j<410;j++){g.globalAlpha=.18+.78*r();g.fillRect(72*r()-36,h*r(),1+6*r(),1+7*r())}
  g.globalCompositeOperation='source-over'
  for(let i=0;i<39;i++){
    g.globalAlpha=.2+.6*r()
    g.beginPath();g.ellipse((r()-.5)*88,18+172*r(),r()*2.1,r()*2.8,0,0,2*pi);g.fill()
  }
}))
const docket=graphic('041-telex',80,446,(g,w,h)=>{
  g.fillStyle='#d2c291';g.fillRect(0,0,w,h)
  g.font='bold 10px Courier';g.textAlign='center'
  for(let i=0;i<27;i++){
    g.fillStyle=i%4===0?'#952413':'#473826'
    g.fillText(['041    00','23:10:32','NO REPLY','16 JUL 98'][i%4],w/2,9+i*16.5)
    for(const x of [4,w-4]){g.beginPath();g.arc(x,i*16.5+7,2.58,0,2*pi);g.fill()}
  }
  stain(g,w,h,.36)
})
// The switchboard's perforated paper has appeared inside the return duct.
// Two-sided curved strips hang from the actual grille. They disappear
// with the red light and leave only the shoe prints to orient the player.
function paper(b:Kit,x:number,z:number,length:number,seed:number){
  const r=rng(seed),w=.069+.025*r(),dir=r()-.5,twist=r()*3.1-1.68
  const points:number[]=[],uv:number[]=[],faces:number[]=[]
  const n=Math.floor(26*length)+5
  for(let i=0;i<=n;i++){
    const t=i/n,u=i*2,angle=.25+dir*pi+twist*t+.39*Math.sin(length*t*5)
    const dx=.067*Math.sin(11*t+dir*5)*t
    for(const s of [-.5,.5]){
      points.push(x+dx+Math.cos(angle)*s*w,3.145-length*t,z+.129*t*Math.sin(t*6+seed)+Math.sin(angle)*s*w)
      uv.push(s+.5,1-t)
    }
    if(i>0)faces.push(u-2,u,u+1,u+1,u-1,u-2)
  }
  for(const side of [0,1]){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(side?faces.slice().reverse():faces)
    g.computeVertexNormals()
    b.mesh(g,0,0,0,{mat:'paper',color:side?0xbaa881:0xfffbc5,mark:side?undefined:docket,shadow:false})
  }
}
export function haunting(b:Kit){
  const marks=[
    [6.82,1.37],[7.51,1.18],[8.18,1.38],[8.89,1.17],[9.56,1.32],[10.28,1.07],
    [10.93,1.24],[11.59,1.06],[12.21,1.18],[12.75,.92],[13.31,.87],[13.58,.33],
    [13.94,-.02],[13.83,-.67],[14.10,-1.36],[13.91,-1.93],[14.07,-2.65],
    [13.92,-3.29],[14.12,-3.93],[13.88,-4.58],[14.09,-5.28]
  ]
  b.motion({key:'tracks041',show:true},k=>{
    marks.forEach(([x,z],i)=>{
      const angle=i<9?-pi/2:i<13?-pi/2+(i-8)*.308:0
      k.group(x,0,z,angle+(i%2?1:-1)*.074,q=>{
        q.print(0,.0027,0,.168,.357,step[i%2],up,{mat:'trace',color:0x847456,rough:.33})
      })
    })
  })
  b.motion({key:'redShift',show:true},k=>{
    for(let i=0;i<hallLights.length;i++){
      const x=hallLights[i]+(i%2?-2:3)*.6096,z=1.2+(i%2?-1:1)*1.2192
      const r=rng(155+i)
      for(let j=0;j<6;j++){
        const len=i%2?.282+.16*r():.58+.98*r()
        paper(k,x-.22+.088*j,z+(i%2?-.303:.286)+.065*(r()-.5),len,100*i+j)
      }
      if(i%2===0){
        // The hanging phone cord runs back to the ceiling rather than
        // ending in mid-air. Keep the middle of the aisle clear.
        const path:XYZ[]=[[x-.22,3.129,z+.21],[x-.25,2.051,z+.07],[x-.13,1.48,z-.029],
          [x+.06,1.43,z-.041],[x+.26,1.72,z-.079],[x+.3,2.679,z-.121],[x+.29,3.15,z-.202]]
        tube(k,path,.008,api.ink,33,6)
      }
    }
  })
}
