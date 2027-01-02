import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,line} from '../../../print'
import {foliage} from './leaf-light'
import {paint,pi,rng,side} from '../craft/shop'

const V=T.Vector3
const fibre=graphic('188-leaf-sheath',74,351,(g,w,h)=>{
  const rnd=rng(208)
  const ramp=g.createLinearGradient(0,0,0,h)
  ramp.addColorStop(0,'#e2ebb6')
  ramp.addColorStop(.29,'#e2deb1')
  ramp.addColorStop(.66,'#c1af8c')
  ramp.addColorStop(.93,'#b9ab96')
  ramp.addColorStop(1,'#776953')
  g.fillStyle=ramp;g.fillRect(0,0,w,h)
  for(let i=0;i<751;i++){
    const x=w*rnd(),y=h*rnd(),d=1+(.4+y/h)*rnd()**2*16
    line(g,rnd()<.5?'rgba(67,63,27,.2)':'rgba(238,233,161,.26)',.4+.85*rnd(),x,y,x-.4+rnd(),y+d)
  }
  for(let i=0;i<482;i++){
    const x=w*rnd(),y=h*Math.sqrt(rnd())
    fill(g,'rgba(82,55,29,.48)',x,y,.7+2*rnd(),.62+rnd()*2.32)
  }
})
const culm={...paint('vinyl',0x8b8d78,.72),mark:fibre,density:9}
const rib=paint('vinyl',0x7d872f,.68)
const tints=[0x335328,0x55733b,0x4e7624,0x3e6024,0x455d29,0x5c7630]

// Each node stores a point on the actual support. The cut reflects the
// available clearance under the foliage and in front of the casements.
type Node={p:T.Vector3,r:number,tone:number}
function shaft(b:Kit,knots:Node[],n:number,mat:Surface){
  const points:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[]
  const columns=n+(mat.mark?1:0)
  const normal=new V(),binormal=new V(0,0,1)
  if(Math.abs(knots[1].p.clone().sub(knots[0].p).normalize().z)>.91)binormal.set(1,0,0)
  for(let i=0;i<knots.length;i++){
    const {p,r,tone}=knots[i],older=knots[Math.max(0,i-1)],newer=knots[Math.min(knots.length-1,i+1)]
    const d=newer.p.clone().sub(older.p).normalize()
    normal.crossVectors(binormal,d).normalize()
    binormal.crossVectors(d,normal)
    for(let j=0;j<columns;j++){
      const a=j*pi*2/n
      const v=p.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(binormal,r*Math.sin(a))
      points.push(v.x,v.y,v.z)
      const patina=mat.mark?.92+.08*Math.sin(3*a+i*.74):1
      colors.push(tone*patina,tone*patina,tone*patina)
      uv.push(j/n,i/(knots.length-1))
      if(i&&j<n){
        const u=i*columns+j,w=i*columns+(j+1)%columns
        indices.push(u-columns,w-columns,u,u,w-columns,w)
      }
    }
  }
  const last=(knots.length-1)*columns
  for(let j=1;j<n-1;j++)indices.push(last,last+j,last+j+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  if(columns>n){
    const normals=g.attributes.normal
    for(let i=0;i<=last;i+=columns){
      normal.fromBufferAttribute(normals,i).add(binormal.fromBufferAttribute(normals,i+n)).normalize()
      for(const j of [i,i+n])normals.setXYZ(j,normal.x,normal.y,normal.z)
    }
  }
  b.mesh(g,0,0,0,mat)
}
function axis(points:Node[],t:number){
  const u=Math.min(1,t)*(points.length-1),j=Math.min(points.length-2,Math.floor(u))
  return points[j].p.clone().lerp(points[j+1].p,u-j)
}

// A pair grows from the chord between adjacent nodes. Each leaflet rolls
// as it hangs, has a different reach and starts tangent to its attachment.
function fan(b:Kit,nodes:Node[],bearing:number,span:number,age:number,random:()=>number){
  const count=Math.round(13*span),g=new T.BufferGeometry()
  const points:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[]
  for(let i=0;i<count;i++)for(const hand of side){
    if(random()<.058*age)continue
    const t=.157+.81*(i+.62*random())/count
    const foot=axis(nodes,t)
    const angle=bearing+hand*(1.49-.82*t+.21*(random()-.5))
    const length=span*(.369+.276*random())*(.49+.51*Math.sin(t*pi))*(1-.23*t)
    const breadth=.014+.016*random()
    const curl=hand*(.51-random())*.793
    const drop=.391+.511*age+.221*random()
    const turn=hand*(.51-random())*.319
    const fade=random()<age*.137?.52:1,tone=.68+random()*.31
    // A wider shoulder sweeps up from the rachis. Beyond the fold,
    // weight draws the blade down and rolls it to a single tapered tip.
    for(let j=0;j<=4;j++){
      const u=j/4,roll=curl+hand*(u-.6)*.902+.22*Math.sin(i+pi*u),q=angle+turn*u
      const w=breadth*[.154,.824,1,.72,0][j]
      const reach=u*length*(1.-.277*u*u)
      const down=length*((.151-.041*age)*Math.sin(u*pi)-drop*u*u)
      const at=points.length/3
      for(const s of j===4?[0]:side){
        points.push(foot.x+Math.sin(q)*reach+s*Math.cos(q)*w*Math.cos(roll),
          foot.y+down+s*w*Math.sin(roll),foot.z+Math.cos(q)*reach-s*Math.sin(q)*w*Math.cos(roll))
        uv.push(.5+.5*s,u)
        const light=tone*(.87+hand*s*.129)*(j===0?.74:1)
        const dry=j===4?fade:j===3?.84+.16*fade:1
        colors.push(light,light*dry,light*dry*dry)
      }
      if(j)indices.push(at-2,at,at-1)
      if(j&&j<4)indices.push(at,at+1,at-1)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices)
  foliage(b,g,paint('vinyl',tints[Math.floor(random()*tints.length)],.52))
}

export function kentia(b:Kit){
  const random=rng(18899)
  for(const older of [true,false]){
    const length=older?2.178:1.791,r=older?.035:.025
    const curve=(t:number)=>new V((older?1:-1)*(.202+.128*t*t)-.077*Math.sin(t*pi),
      .709+t*length,.046+.083*t*t-.012*Math.sin(2*pi*t))
    const stalk:Node[]=[]
    // Leaf scars thicken around the short internodes below the crown.
    const bands=older?11:9
    for(let i=0;i<=bands;i++){
      const t=i/bands,radius=r*(1.2-.37*t)
      if(i)stalk.push({p:curve(t-.01),r:radius,tone:.93})
      stalk.push({p:curve(t),r:radius*1.078,tone:.448})
      if(i<bands)stalk.push({p:curve(t+.007),r:radius,tone:.786})
    }
    shaft(b,stalk,7,culm)
    const count=older?9:6
    for(let i=0;i<count;i++){
      // Swing the low outer frond clear of the adjacent palm trunk.
      const sweep=!older&&i===count-1 ? .446 : 0
      const age=i/count,angle=i*2.39996+(older?.72:2.1)+.13*random()+sweep
      const scale=(older?1.11:.825)*(.96+.119*random())
      const reach=scale*(.3+1.016*age**.52),lift=scale*(1.025-1.02*age+.186*random())
      const start=curve(1-.074*age)
      const knots:Node[]=[]
      const sections=older?7:6
      for(let j=0;j<=sections;j++){
        const t=j/sections,yaw=angle+.069*t
        const reachXZ=t*reach*(.79+.21*t)
        const p=start.clone().add(new V(Math.sin(yaw)*reachXZ,
          lift*t+scale*(.184+.286*age)*Math.sin(t*pi),Math.cos(yaw)*reachXZ))
        knots.push({p,r:.003+.013*(1-t),tone:.57+.31*t})
      }
      shaft(b,knots,5,rib)
      fan(b,knots,angle,scale,age,random)
    }
  }
}
