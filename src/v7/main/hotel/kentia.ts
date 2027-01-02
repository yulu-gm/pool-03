import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {paint,pi,rng,side} from '../craft/shop'

const V=T.Vector3
const culm=paint('vinyl',0x858254,.72)
const rib=paint('vinyl',0x7d872f,.68)
const tints=[0x335328,0x55733b,0x4e7624,0x3e6024,0x455d29,0x5c7630]

// Each node stores a point on the actual support. The cut reflects the
// available clearance under the foliage and in front of the casements.
type Node={p:T.Vector3,r:number,tone:number}
function shaft(b:Kit,knots:Node[],n:number,mat:Surface){
  const points:number[]=[],colors:number[]=[],indices:number[]=[],uv:number[]=[]
  const normal=new V(),binormal=new V(0,0,1)
  if(Math.abs(knots[1].p.clone().sub(knots[0].p).normalize().z)>.91)binormal.set(1,0,0)
  for(let i=0;i<knots.length;i++){
    const {p,r,tone}=knots[i],older=knots[Math.max(0,i-1)],newer=knots[Math.min(knots.length-1,i+1)]
    const d=newer.p.clone().sub(older.p).normalize()
    normal.crossVectors(binormal,d).normalize()
    binormal.crossVectors(d,normal)
    for(let j=0;j<n;j++){
      const a=j*pi*2/n
      const v=p.clone().addScaledVector(normal,r*Math.cos(a)).addScaledVector(binormal,r*Math.sin(a))
      points.push(v.x,v.y,v.z)
      colors.push(tone,tone,tone)
      uv.push(j/n,i/(knots.length-1))
      if(i){
        const u=i*n+j,w=i*n+(j+1)%n
        indices.push(u-n,w-n,u,u,w-n,w)
      }
    }
  }
  const last=(knots.length-1)*n
  for(let j=1;j<n-1;j++)indices.push(last,last+j,last+j+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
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
    const breadth=.011+.013*random()
    const curl=hand*(.51-random())*.793
    const drop=.42+.377*age+.207*random()
    const turn=hand*(.51-random())*.319
    const fade=random()<age*.137?.52:1,tone=.68+random()*.31
    for(let j=0;j<=3;j++){
      const u=j/3,roll=curl+hand*(u-.6)*.542,q=angle+turn*u
      const w=breadth*(j===0?.172:j===3?.054:1.)
      const reach=u*length*(1.-.274*u*u)
      const down=length*(.134*Math.sin(u*pi)-drop*u*u)
      const at=points.length/3
      for(const s of side){
        points.push(foot.x+Math.sin(q)*reach+s*Math.cos(q)*w*Math.cos(roll),
          foot.y+down+s*w*Math.sin(roll),foot.z+Math.cos(q)*reach-s*Math.sin(q)*w*Math.cos(roll))
        uv.push(.5+.5*s,u)
        const light=tone*(.91+hand*s*.09)
        colors.push(light,light*(j===3?fade:1),light*(j===3?fade:1))
      }
      if(j)indices.push(at-2,at-1,at,at,at-1,at+1)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const leaf=paint('vinyl',tints[Math.floor(random()*tints.length)],.59)
  b.mesh(g,0,0,0,leaf)
  // Shared shadow silhouette, separately oriented receiving faces.
  const bottom=g.clone(),ix=bottom.index!.array
  for(let j=0;j<ix.length;j+=3)[ix[j],ix[j+1]]=[ix[j+1],ix[j]]
  bottom.computeVertexNormals()
  b.mesh(bottom,0,0,0,{...leaf,rough:.78,shadow:false})
}

export function kentia(b:Kit){
  const random=rng(18899)
  for(const older of [true,false]){
    const length=older?2.178:1.791,r=older?.035:.025
    const curve=(t:number)=>new V((older?1:-1)*(.202+.128*t*t)-.077*Math.sin(t*pi),
      .709+t*length,.046+.083*t*t-.012*Math.sin(2*pi*t))
    const stalk:Node[]=[]
    // Leaf scars thicken around the short internodes below the crown.
    for(let i=0;i<=14;i++){
      const t=i/14,radius=r*(1.18-.39*t)
      if(i)stalk.push({p:curve(t-.01),r:radius,tone:.93})
      stalk.push({p:curve(t),r:radius*1.078,tone:.448})
      if(i<14)stalk.push({p:curve(t+.007),r:radius,tone:.786})
    }
    shaft(b,stalk,7,culm)
    const count=older?9:6
    for(let i=0;i<count;i++){
      const age=i/count,angle=i*2.39996+(older?.72:2.1)+.13*random()
      const scale=(older?1.11:.825)*(.96+.119*random())
      const reach=scale*(.3+1.016*age**.52),lift=scale*(1.025-1.02*age+.186*random())
      const start=curve(1-.074*age)
      const knots:Node[]=[]
      for(let j=0;j<=7;j++){
        const t=j/7,yaw=angle+.069*t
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
