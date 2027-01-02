import { graphic } from '../../../print'
import type { Kit } from '../../shared/kit'
import { up } from './construction'

// Keep marks locked to specific causes: old water levels, the flaking
// edges of steel pressings, and the return trip across a silty floor.
// Each print has a cut-out boundary; only the occupied pixels take light.
function random(seed:number){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216
}
export function tide(b:Kit,x:number,y:number,z:number,w:number,yaw:number,seed:number){
  // All four seed patterns run through y=32.5 on their strips, so the
  // small ruler and the broad wall panels retain the same old elevation.
  // Salt precipitates just above the iron line. Washed patches, dark
  // bloom on the open grout and a few fine tails break up long spans.
  const art=graphic('pool:iron deposit:'+seed,768,137,(c,u,v)=>{
    const rnd=random(80141+seed)
    const colours=['#72492f','#99744e','#8d6842','#a48567','#704b30']
    let oxide=0,lip=0
    for(let i=0;i<u;i++){
      const t=i+seed*228
      lip=.95*lip+(rnd()-.51)*.89
      oxide=.965*oxide+(rnd()-.49)*.19
      const y=32.5+.91*Math.sin(t*.052)+.77*Math.sin(t*.019)+lip+.65*rnd()
      const d=Math.max(.52,2.84+Math.sin(.149*t)+Math.sin(t*.038)+rnd()*2.26)
      const age=Math.min(1,Math.max(.29,.833+oxide))
      c.globalAlpha=age
      c.fillStyle=colours[Math.floor(5*rnd())]
      if(rnd()>.053)c.fillRect(i,y-.42*d,1,d)
      c.globalAlpha=.54*age
      c.fillStyle='#663e28'
      if(rnd()>.21)c.fillRect(i,y-.19*d,1,.84+rnd()*1.4)
      c.globalAlpha=.29*age
      c.fillStyle='#796346'
      if(rnd()<.46)c.fillRect(i,y+.242*d,1,rnd()**2*v*.109)
      c.fillStyle='#dfcea5'
      for(let j=0;j<6;j++){
        c.globalAlpha=(.18+.51*rnd())*age
        if(rnd()<.52)c.fillRect(i,y+Math.floor(5*rnd())-4-.19*d,.73+rnd()*.94,.86+rnd())
      }
    }
    for(let i=0;i<64;i++){
      const p=6+(u-12)*rnd(),start=32+rnd()*3
      const len=4+rnd()**4*(v-start-14),thick=.31+rnd()**2*2.76
      const dx=(rnd()-.49)*.041
      for(let j=0;j<len;j++){
        const x=p+dx*j+.53*Math.sin(p+j*.22)+(rnd()-.5)*.81
        const a=1-j/len
        c.fillStyle=i%6?'#69412b':'#dec5a5'
        c.globalAlpha=(.35+.34*rnd())*(.42+.58*a)
        c.fillRect(x-.4*thick,start+j,.64+a*thick,1.14)
        c.globalAlpha=.138*a
        c.fillRect(x-1.825*thick,start+j,3.65*thick,1.2)
      }
    }
    c.globalAlpha=1
  })
  b.print(x,y-.524*(.5-32.5/137),z,w,.524,art,yaw,{mat:'trace',color:0xffffff,density:11,rough:.894})
}

export function corrosion(b:Kit,x:number,y:number,z:number,w:number,h:number,yaw:number,seed=1){
  const art=graphic('pool:corrosion:'+seed,153,177,(c,u,v)=>{
    const rnd=random(924+seed)
    const shades=['#a19475','#856c4f','#8c583c','#977854','#a39b83','#a3825e','#9a8062']
    for(let i=0;i<42;i++){
      const a=u*(.412+.17*rnd())+13*Math.sin(i*.32)
      const y=4+rnd()*8
      const end=(v-18)*rnd()**1.35
      c.fillStyle=shades[Math.floor(rnd()*shades.length)]
      for(let j=0;j<end;j++){
        const x=a+2*Math.sin(j*.15)+.22*rnd()
        const r=.55+(end-j)/v*1.97
        if(rnd()<.69)c.fillRect(x,y+j,r,1.24)
        if(rnd()<.27)c.fillRect(x+(rnd()-.5)*r*15,y+j,1,1)
      }
    }
  })
  b.print(x,y-.5*h,z,w,h,art,yaw,{mat:'rust',color:0xffffff,density:8})
}

export function tread(b:Kit,length:number,seed:number){
  const art=graphic('pool:wheelprint:'+seed,315,88,(c,u,v)=>{
    const rnd=random(339231+seed)
    const colors=['#5e6b5a','#70765e','#6b7868','#788276','#797e6a','#7c8978']
    for(let i=0;i<u;i++){
      const m=44+Math.sin(i*.065+seed)*1.18
      const r=12-3*Math.sin(i*.005+seed)
      const loss=Math.max(0,1-Math.min(i,u-1-i)/39)**1.33
      for(let j=-r;j<r;j++){
        const edge=Math.abs(j/r)
        if(Math.abs(j)<5&&rnd()>.31)continue
        if(rnd()<.093+loss+Math.max(0,edge-.6)*.8)continue
        if((i-Math.abs(j)*.53+10)%15<2)continue
        c.fillStyle=colors[Math.floor(rnd()*colors.length)]
        c.fillRect(i,m+j,1.22,1.56)
      }
      c.fillStyle='#9a9b83'
      for(let j=0;j<4;j++){
        const q=rnd()>.5?1:-1
        if(rnd()>loss)c.fillRect(i,m+q*(r+24*rnd()**3),1.7,1.3)
      }
    }
  })
  b.print(0,.0028,0,length,.244,art,up,{mat:'grout',color:0xffffff,density:6})
}

export function dampPaper(b:Kit,x:number,y:number,z:number,yaw:number,seed:number){
  const art=graphic('pool:waybill:'+seed,172,228,(c,w,h)=>{
    const rnd=random(728+seed)
    c.fillStyle='#b0ad8e';c.fillRect(0,0,w,h)
    c.fillStyle='#4b5044';c.font='bold 13px Courier New';c.fillText('RECORDS   /   B1',12,22)
    c.fillRect(9,32,w-18,1)
    for(let j=0;j<10;j++){
      const t=53+j*14
      c.fillStyle='#777964';c.fillRect(13,t,w-26,1)
      c.fillStyle='#626555'
      for(let i=0;i<4;i++)if(rnd()>.25)c.fillRect(17+34*i,t-7,9+19*rnd(),3)
    }
    c.strokeStyle='#743e30';c.lineWidth=1.9
    c.translate(91,169);c.rotate(-.209)
    c.strokeRect(-34,-10,74,24)
    c.font='bold 17px Courier New';c.fillStyle='#843e2a';c.fillText('FILED',-21,9)
  })
  b.group(x,y,z,yaw,k=>{
    k.print(0,.002,0,.207,.252,art,up)
    // Ragged wash along the torn margin.
    const rnd=random(42+seed)
    for(let i=0;i<15;i++){
      const z=(i-7)*.016
      k.box(.106,.001,z,.013+rnd()*.018,.002,.015,{mat:'paper',color:0x9d9b83,shadow:false},rnd()*.34)
    }
  })
}
