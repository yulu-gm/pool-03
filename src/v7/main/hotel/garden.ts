import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, line } from '../../../print'
import { api as a, paint, pi, side, rng, ring } from '../craft/shop'
import { kentia } from './kentia'
import { runoff } from './court-detail'

const veins=(grass:boolean)=>graphic('188-leaf-veins-'+grass,94,224,(g,w,h)=>{
  const random=rng(631)
  const gradient=g.createLinearGradient(0,0,w,0)
  for(const [t,c] of [[0,'#c2c5ac'],[.42,'#ebe7cc'],[.5,'#faf6e6'],[.52,'#cac7ad'],[1,'#ece9d5']] as const)
    gradient.addColorStop(t,c)
  g.fillStyle=gradient
  g.fillRect(0,0,w,h)
  for(const s of side)for(let j=0;j<(grass?17:26);j++){
    g.beginPath()
    if(grass){
      const x=w/2+.7+s*(3+j*2.6)
      g.moveTo(x,h);g.quadraticCurveTo(x+s*1.6,h*.42,x,0)
    }else{
      const y=11+j*8+random()*4
      g.moveTo(w/2,y)
      g.bezierCurveTo(w/2+s*14,y-2,w/2+s*36,y-17,w/2+s*48,y-31-19*random())
    }
    g.strokeStyle='rgba(56,66,57,.172)'
    g.lineWidth=.65+.96*random()
    g.stroke()
  }
  fill(g,'#ced598',46,0,2,h)
  const bronzed=g.createLinearGradient(0,0,0,h)
  bronzed.addColorStop(0,'rgba(159,97,37,.84)')
  bronzed.addColorStop(.045,'rgba(189,151,46,.22)')
  bronzed.addColorStop(.28,'rgba(168,112,31,0)')
  bronzed.addColorStop(.68,'rgba(93,104,60,0)')
  bronzed.addColorStop(1,'rgba(46,61,36,.67)')
  g.fillStyle=bronzed;g.fillRect(0,0,w,h)
  for(let i=0;i<131;i++)fill(g,'rgba(97,66,20,.23)',w*random(),h*random(),2*random(),1.2)
})
const ribs=veins(false),blades=veins(true)
const leaves=[0x4f7346,0x62834c,0x475f3f,0x687749,0x5c7e59,0x41654b]
const mulch=graphic('188-coir',456,132,(g,w,h)=>{
  const random=rng(218)
  fill(g,'#857262',0,0,w,h)
  const colors=['#5d5650','#cbc2ac','#a79c86','#706d61','#b6a18a','#544945','#ded9ca']
  for(let i=0;i<8400;i++){
    const x=random()*w,y=random()*h,d=.5+random()**3*5.1,t=.5+random()*1.9
    const a=random()*pi
    const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d
    line(g,'rgba(34,31,22,.42)',t+.6,x+.6,y+.6,u+.6,v+.6)
    line(g,colors[i%colors.length],t,x,y,u,v)
  }
  const edge=g.createLinearGradient(0,0,0,h)
  edge.addColorStop(0,'rgba(53,48,29,.68)')
  edge.addColorStop(.21,'rgba(39,37,32,0)')
  edge.addColorStop(.76,'rgba(27,22,23,0)')
  edge.addColorStop(1,'rgba(49,39,27,.5)')
  g.fillStyle=edge;g.fillRect(0,0,w,h)
})
const earth=paint('rust',0x856d57,.95)
const stalk=paint('fabric',0x829259)
const coping=paint('stone',0xb8b8a7,.63)

// Each blade has a bare petiole, tapering base and tip, a ridged midrib and
// an independent twist. Build the underside too so the canopy survives both
// ascending and descending views from the 07 gallery.
function crown(b:Kit,random:()=>number,size:number,grass:boolean){
  const count=grass?12:10
  const yaw=random()*2*pi
  for(let i=0;i<count;i++){
    const f=(i+random()*.61)/count
    const angle=yaw+i*2.39996
    const rise=size*(.242+.375*f+.196*random())
    const reach=size*(.203+.288*(1-f)+.147*random())
    const fall=Math.min(rise-.061,size*(.035+.166*random()+.205*(1-f)**2))
    const width=size*(grass?.043+.06*random():.096+.106*random())
    const twist=1.31*(random()-.5),bend=.183*(random()-.5)
    const tone=i===0&&random()>.45?0xab874e:leaves[Math.floor(random()*leaves.length)]
    const top={...paint('vinyl',tone,.6),mark:grass?blades:ribs}
    const g=new T.PlaneGeometry(1,1,grass?2:4,grass?8:10)
    const {position:p,uv}=g.attributes
    for(let j=0;j<p.count;j++){
      const u=1-2*uv.getX(j),t=uv.getY(j),r=Math.min(1,Math.max(0,(t-.18)/.82))
      const envelope=Math.max(t<.245?.005:.0008,width*.5*Math.sin(pi*r)**(grass?.739:.81))
      const X=u*envelope, tilt=twist*(.3+t*.7)
      const Z=reach*t+.024*Math.abs(u)*Math.sin(pi*r)+.007*u*Math.sin(23*t+angle)*Math.sin(pi*r)
      const Y=rise*t*(1.83-.83*t)-fall*t*t*t+Math.abs(u)*envelope*(.48-.78*t)+u*.009*Math.sin(16*t+angle)*Math.sin(pi*r)
      p.setXYZ(j,X*Math.cos(tilt)+bend*t*t,Y+X*Math.sin(tilt),Z)
    }
    g.computeVertexNormals()
    b.mesh(g,0,0,0,top,angle)
    const under=g.clone(),ix=under.index!.array
    for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+2]]=[ix[j+2],ix[j]]
    under.computeVertexNormals()
    // The original triangle set already blocks light in either direction.
    b.mesh(under,0,0,0,{...top,rough:.78,shadow:false},angle)
    if(!grass)b.group(0,0,0,angle,k=>{
      k.rod(0,-.004,0,bend*.04,rise*.333-fall*.008,reach*.2,.004,stalk,6)
    })
  }
}

export function planter(b:Kit,x:number,z:number){
  const random=rng(x<0?1898:124)
  b.group(x,0,z,0,k=>{
    k.block(0,.548,0,2.9,1.096,1.015,'court-planter')
    k.box(0,.057,0,2.644,.114,.793,a.rim)
    k.box(0,.364,0,2.802,.573,.92,coping)
    // Broad cap with a real planting pocket and a recessed irrigation liner.
    k.box(0,.646,0,2.851,.019,.949,a.stone)
    for(const s of side){
      k.box(0,.71,.444*s,2.884,.121,.112,coping)
      k.box(1.379*s,.71,0,.126,.121,.776,coping)
      k.box(0,.716,.382*s,2.632,.062,.012,a.rim)
      k.box(1.309*s,.716,0,.011,.062,.752,a.rim)
      for(const y of [.128,.614])k.box(0,y,.461*s,2.778,.006,.004,a.stone)
      k.cyl(1.223*s,.187,.463,.026,.014,a.iron,14,[pi/2,0,0])
      k.cyl(1.223*s,.187,.471,.018,.004,a.ink,11,[pi/2,0,0])
      runoff(k,1.223*s,.167,.461,.126,.089)
    }
    k.box(0,.686,0,2.615,.071,.754,{...earth,mark:mulch,contact:23},x<0?pi:0)
    // A scattering of real bark chips and clay granules breaks the rim
    // silhouette. The fine coir reuses one print across both troughs.
    for(let i=0;i<72;i++){
      const u=2.566*(random()-.5),v=.716*(random()-.5),r=.006+random()*.009
      if(i%4===0)k.ball(u,.723,v,r,earth,5)
      else if(i%4!==1)k.box(u,.722,v,2.17*r,.009,1.06*r,i%3===0?a.trim:a.walnut,[v,v*13,u*.16])
    }
    const q=x<0?-1:1
    for(const u of [-.87,.057,.811]){
      const X=u*q+.094*(random()-.5)
      const size=(u>.1?.72:.911)+.352*random()
      k.group(X,.712,-.116+.064*random(),0,c=>crown(c,random,size,false))
    }
    for(const u of [-1.04,-.455,.356,.993])
      k.group(u*q,.718,.151,0,c=>crown(c,random,.56+.138*random(),true))
    // Only the sun-facing bed kept a tall specimen after the roof repairs.
    if(x<0)kentia(k)
    // A capped standpipe occupies the bare corner at the service end.
    k.cyl(1.197*q,.844,-.284,.018,.261,a.sage,11)
    ring(k,[1.197*q,.964,-.284],.024,.006,a.steel)
    k.cyl(1.197*q,.99,-.284,.027,.052,a.blacktop,13)
  })
}
