import {fitShelters} from './shelters.js'
import {haunt} from './haunting.js'
import {pressure} from './pressure.js'
import {incident} from './incident.js'
import * as T from 'three'
import {data,revisions,gates} from './revision.js'
import {mall} from './mall.js'
import {upstairs} from './upstairs.js'
import {decorate} from './rooms.js'
import {deepPool} from './deepPool.js'
const V=T.Vector3
export const colors={white:0xf6f6f2,chalk:0xffffff,stone:0xc4cdca,steel:0x85969c,dark:0x415457,glass:0xa6c4cb,water:0x65bbbf,brass:0xe3b865,orange:0xe16a34,deep:0x176456,red:0xc9472a,ink:0x314549,rim:0x9ea9a8}
const settings={
 'L0':[6,6,3.15,0xedbf5c,'黄墙办公室'],
 'P−1':[8.8,7.2,4.3,0x51aeb2,'池核'],
 'B−2':[8.6,7,3.4,0x7f9e9c,'停车与录像'],
 'N+1':[5.7,6.5,3.3,0x9da66a,'北楼与交换层'],
 'H+2':[7,7,3.7,0xbb9e92,'旅馆与中庭'],
 '00':[6,5.5,3.6,0x829eb5,'月池'],
 'M1':[7,7,4.8,0xdb9269,'潮汐广场 · 首层'],
 'M2':[7,7,3.9,0xcd855a,'潮汐广场 · 二层'],
 'M−1':[7,7,3.6,0xb48765,'潮汐广场 · 地下']
}
export const floors={},rooms={},links=[],features={},motions=[];
const geoBox=new T.BoxGeometry(1,1,1), cylGeo=new Map(), geoSphere=new T.SphereGeometry(1,16,10);
const clay=new T.MeshStandardMaterial({roughness:.88});
const up=new V(0,1,0)
const shapes=(part,accent,originX=0,originZ=0)=>{
 const batches=new Map()
 function obj(geom,x,y,z,w,h,d,col,rot){
   if(!(w>0&&h>0&&d>0))return
   const quat=typeof rot==='number'?new T.Quaternion().setFromAxisAngle(up,rot):(rot||new T.Quaternion());
   const mat=new T.Matrix4().compose(new V(originX+x,y,originZ+z),quat,new V(w,h,d))
   // The promenade belongs to the M2 slab. Keep the inclined belts
   // with M1 when the two floor plates are pulled apart for inspection.
   const head=part.name==='foam'&&y>=5.03&&!(Math.abs(x+6.9)<1.73&&z<4.62&&z>-6.95)
   let batch=batches.get(geom)
   if(!batch)batches.set(geom,batch=[[],[]])
   const items=batch[head?1:0]
   const c=col==='accent'?accent:colors[col]??col??colors.white;
   items.push([mat,new T.Color(c)])
 }
 function box(x,y,z,w,h,d,c='white',r=0){obj(geoBox,x,y,z,w,h,d,c,r)}
 function cyl(x,y,z,r,h,c='white',seg=20,rot){
   if(!cylGeo.has(seg))cylGeo.set(seg,new T.CylinderGeometry(1,1,1,seg))
   obj(cylGeo.get(seg),x,y,z,r,h,r,c,rot)
 }
 function rod(x,y,z,u,v,t,r,c='steel'){
   const dir=new V(u-x,v-y,t-z),len=dir.length();
   cyl((u+x)/2,(v+y)/2,(t+z)/2,r,len,c,10,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 function finish(){
   for(const [shape,sets] of batches)for(const [idx,items] of sets.entries()){
     if(!items.length)continue
     const inst=new T.InstancedMesh(shape,clay,items.length)
     if(idx===1)inst.userData.gallery=true
     for(let i=0;i<items.length;i++){inst.setMatrixAt(i,items[i][0]);inst.setColorAt(i,items[i][1])}
     inst.castShadow=inst.receiveShadow=true;part.add(inst)
   }
 }
 function animate(code,draw,update){
   const g=new T.Group();part.add(g);g.position.set(originX,0,originZ)
   const b=shapes(g,accent);draw(b);b.finish()
   const fn=p=>update(g,p);fn(0);motions.push({code,fn});return g
 }
 function pin(k,x,y,z){features[k]=new V(x+originX,y,z+originZ)}
 return {box,cyl,rod,ball:(x,y,z,r,c)=>obj(geoSphere,x,y,z,r,r,r,c),finish,animate,pin}
}
for(const raw of data.levels){
 const id=raw.code,[sx,sz,h,color,name]=settings[id]
 const w=raw.origin[0]*2*sx,d=raw.origin[1]*2*sz
 const group=new T.Group();group.name=id
 const floor=floors[id]={id,w,d,h,color,name,group,list:[],doors:[],wall:new T.Group()}
 group.add(floor.wall)
 for(const [key,title,left,top,ww,dd,height=h] of raw.rooms){
   const x=(left+ww/2)*sx-w/2,z=(top+dd/2)*sz-d/2
   const r=rooms[key]={id:key,title,x,z,w:ww*sx,d:dd*sz,h:height,f:id,l:left*sx-w/2,t:top*sz-d/2,right:(left+ww)*sx-w/2,b:(top+dd)*sz-d/2,doors:[]}
   floor.list.push(r)
 }
 const xs=floor.list.flatMap(r=>[r.l,r.right]),zs=floor.list.flatMap(r=>[r.t,r.b])
 floor.w=Math.max(...xs)-Math.min(...xs);floor.d=Math.max(...zs)-Math.min(...zs)
 floor.cx=Math.min(...xs)+floor.w/2;floor.cz=Math.min(...zs)+floor.d/2
}
const near=(a,b)=>Math.abs(a-b)<.01
function doorway(a,b,p){
 const r=rooms[a],o=rooms[b];
 if(a==='ghost'&&b==='hall')return [14,r.b,'S']
 if(a==='hall'&&b==='ghost')return [14,r.t,'N']
 if(p)return [p==='W'?r.l:p==='E'?r.right:r.x,p==='N'?r.t:p==='S'?r.b:r.z,p]
 if(near(r.l,o.right)||near(r.right,o.l))return [near(r.l,o.right)?r.l:r.right,(Math.max(r.t,o.t)+Math.min(r.b,o.b))*.5,near(r.l,o.right)?'W':'E']
 return [(Math.max(r.l,o.l)+Math.min(r.right,o.right))*.5,near(r.t,o.b)?r.t:r.b,near(r.t,o.b)?'N':'S']
}
for (const [a,b,tag,p,q] of data.edges){
 const custom=gates[a+b]
 const width=(tag==='N'?3.2:custom?.[2])||({welllane:4.4,bayramp:5.4,baypipe:3.2,copywet:3.35,frontclock:3.1,foamstore:4.3,storeeast:4.4,phonefoam:3.8,sunwell:3.1})[a+b]||2.4
 function side(id,o,pin){
   const [ux,uz,s]=doorway(id,o,pin),r=rooms[id],f=floors[r.f]
   const [x,z]=custom||[ux,uz]
   const d={id,o,x,z,s,tag,width,f:r.f,key:a+b,h:f.h}
   r.doors.push(d);f.doors.push(d);return d
 }
 const first=side(a,b,p),last=side(b,a,q)
 if(tag==='K')last.x=-19.25
 if(tag==='L')last.x=19.25
 if(tag==='D'){first.z=-1.9;last.x=17.75}
 if(tag==='M')Object.assign(first,{x:-38.35,z:1.30,internal:true,s:'E'})
 if(tag)links.push({tag,a:first,b:last})
}
const gallery=rooms.foam.doors.find(d=>d.tag==='K')
Object.assign(gallery,{x:rooms.foam.x-4.4,z:rooms.foam.t,s:'N',up:5.8})
const high=rooms.deck.doors.find(d=>d.tag==='B')
high.up=2.695
high.x=10.4
rooms.wet.doors.find(d=>d.tag==='B').x=-21.3
const topN=rooms.store.doors.find(d=>d.tag==='N')
Object.assign(topN,{x:rooms.store.x,z:.35-6.25,internal:true})
function wallBuild(f){
 const b=shapes(f.wall,f.color)
 const made=[],opening=[];
 for(const r of f.list)for(const dir of ['N','S','E','W']){
    const across=dir==='N'||dir==='S'
    const u0=across?r.l:r.t,u1=across?r.right:r.b,v=({N:r.t,S:r.b,W:r.l,E:r.right})[dir]
    const opposite=({N:'S',S:'N',W:'E',E:'W'})[dir]
    const cuts=[u0,u1],boundary=other=>({N:other.t,S:other.b,W:other.l,E:other.right})[opposite]
    const neighbors=f.list.filter(o=>o!==r&&near(v,boundary(o)))
    for(const o of neighbors)for(const p of across?[o.l,o.right]:[o.t,o.b])if(p>u0&&p<u1)cuts.push(p)
    const portals=r.doors.filter(d=>d.s===dir&&!d.internal&&!(r.id==='foam'&&d.tag==='K')).map(d=>({...d,u:across?d.x:d.z}))
    for(const d of portals){cuts.push(d.u-d.width/2,d.u+d.width/2)}
    cuts.sort((a,b)=>a-b)
    const block=(u,y,offset,w,h,t,c)=>across?b.box(u,y,v+offset,w,h,t,c):b.box(v+offset,y,u,t,h,w,c)
    for(let i=1;i<cuts.length;i++){
      const l=cuts[i-1],rr=cuts[i],m=(l+rr)/2,len=rr-l
      if(len<.01)continue
      const internal=neighbors.some(o=>m>(across?o.l:o.t)&&m<(across?o.right:o.b))
      if(internal&&(dir==='N'||dir==='W'))continue;
      const gate=portals.find(d=>Math.abs(d.u-m)<d.width/2)
      if(gate){
        if(gate.key==='foamstore'||gate.key==='ghosthall'||gate.key==='welllane'||(gate.tag==='N'&&r.id==='escalator'))continue
        const base=gate.up||0,tall=gate.tag?2.48:2.37
        if(base>0)block(m,base/2-.02,0,len,base-.04,.21,'white')
        if(!['baypipe','bayramp','copywet','frontclock'].includes(gate.key)){
          for(const s of [-1,1])block(m+s*(len/2-.08),base+tall/2,0,.16,tall,.36,gate.tag?'accent':'stone')
          block(m,base+tall,0,len,.16,.35,gate.tag?'accent':'stone')
        }
        if(gate.tag&&gate.tag!=='H'){
          block(m,base+.025,0,len,.05,1.05,'accent')
          for(let j=0;j<3;j++)block(m,base+.056,(dir==='W'||dir==='N'?-1:1)*(.08+j*.17),len-.2,.026,.044,'white')
        }
        continue
      }
      let height=internal?Math.max(r.h,...neighbors.filter(o=>m>(across?o.l:o.t)&&m<(across?o.right:o.b)).map(o=>o.h)):r.h;
      const thickness=internal?.20:.30
      if(!internal&&(dir==='E'||dir==='S'))height*=.67
      block(m,height/2,0,len,height,thickness,'white')
      block(m,height-.024,0,len,.065,thickness+.015,'chalk')
      block(m,.118,0,len,.236,thickness+.055,'stone')
      const norm=dir==='S'||dir==='E'?1:-1
      if(!internal)block(m,.21,norm*(thickness/2+.009),len,.093,.042,'accent')
      if(!internal&&len>7){
        const n=Math.floor(len/4)
        for(let j=0;j<=n;j++)block(l+(len-.26)*j/n+.13,height*.5,0,.25,height+.02,thickness+.14,'white')
      }
    }
 }
 b.finish()
}
function slab(r,b){
 if(['well','lane','abyss'].includes(r.id))return;
 if(r.id==='store'||r.id==='phone'){
   // The west stair and central escalators both pass through the floor.
   const [l,u,n,s]=r.id==='store'?[-1.6,1.6,-10.65,-5.05]:[-4.05,3.80,-5.75,-3.55]
   const W=r.w*.5,Z=r.d*.5
   for(const [x0,x1,z0,z1] of [[-W,l,-Z,Z],[u,W,-Z,Z],[l,u,-Z,n],[l,u,s,Z]]){
     const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0
     b.box(x,-.25,z,w,.5,d,0xe6e8e4)
     b.box(x,-.55,z,w,.13,d,'steel')
     b.box(x,-.69,z,w,.16,d,'white')
   }
   return
 }
 b.box(0,-.25,0,r.w,.5,r.d,0xecece6)
 b.box(0,-.55,0,r.w-.04,.13,r.d-.04,'steel')
 b.box(0,-.69,0,r.w-.12,.16,r.d-.12,'white')
 const t=r.f==='L0'?0xe7ddbb:r.f==='P−1'?0xdce8e5:0xe6e8e4
 b.box(0,-.027,0,r.w-.22,.062,r.d-.22,t)
 for(const s of [-1,1]){
   b.box(0,.013,s*(r.d*.5-.235),r.w-.24,.018,.25,0xd1d5cd)
   b.box(s*(r.w*.5-.235),.014,0,.25,.018,r.d-.4,0xd1d5cd)
 }
}
export function construct(scene){
 for(const f of Object.values(floors)){
   scene.add(f.group);wallBuild(f)
   for(const r of f.list){
     const body=new T.Group();body.name=r.id;f.group.add(body)
     const b=shapes(body,f.color,r.x,r.z)
     slab(r,b)
     const custom=revisions[f.id]?.decorate(r,b)
     if(!custom){
     if(r.id==='abyss')deepPool(body,r)
     else if(f.id.startsWith('M'))mall(r,b)
     else if((['H+2','N+1'].includes(r.f))&&r.id!=='back')upstairs(r,b)
     else if(r.id==='ghost')incident(r,b)
     else decorate(r,b)
     }
     if(r.id==="front")decorate(r,b)
     if(r.id==="foam")pressure(r,b)
     if(['foam','store','hall','ghost'].includes(r.id))haunt(r,b)
     fitShelters(r,b)
     b.finish()
   }
 }
}
export function motion(k,t){for(const m of motions)if(m.code===k)m.fn(t)}

// Use the actual parts and pivots on the section table as well as in the floor.
export function specimen(h){
 const g=new T.Group(),b=shapes(g,0x93b4a6)
 const local={...h,id:h.id,x:0,z:0,a:0}
 fitShelters({id:h.room,f:rooms[h.room].f},b,[local])
 b.box(0,-.174,0,5.32,.20,4.82,0x728a89)
 b.box(0,-.057,0,5.38,.112,4.88,0xecece4)
 for(let i=-5;i<=5;i++){
   b.box(i*.5,.001,0,.008,.003,4.86,0xcdd7d2)
   if(Math.abs(i)<5)b.box(0,.002,i*.5,5.35,.003,.008,0xcdd7d2)
 }
 b.finish()
 return g
}
