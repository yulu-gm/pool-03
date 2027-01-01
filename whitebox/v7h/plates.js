import * as T from 'three'
import {floors,rooms} from './model.js'
import {place,threshold,routes,routeTitles,datum} from './assembly.js'
import {createFigure} from './figure.js'
const V=T.Vector3
const $=id=>document.getElementById(id)
const tags=[...'ABCDEFHJKLMN']
const unit=t=>Number(t.toFixed(3))+' m'
export const direction=d=>{
 const p=threshold(d)
 const out=new V(...({E:[1,0,0],S:[0,0,1],N:[0,0,-1],W:[-1,0,0]})[d.s])
 return threshold({...d,x:d.x+out.x,z:d.z+out.z}).sub(p)
}
export const desc={
 A:'从西梯前室出门，沿外墙下降，在转角平台转向日光大厅。',
 B:'从 01 高台上沿出门，再上一跑，经北廊进入浸水档案室。高台门槛比池岸高 2.695 米。',
 C:'从东侧检修口连续折返四跑，避开池核，直接下到管道间。绕过标识墙，就能进入车库。',
 D:'从 C 的共用平台转身，复电后可上行至北楼设备回廊。两段楼梯在办公室的同一标高交接。',
 E:'两座朝南的门之间有两跑楼梯。接通北楼总机后打开，回办公室时能绕开东廊。',
 F:'南梯在东侧外墙之外折回，直接通往旅馆客房走廊。',
 H:'总台电梯从前门进入，到达月池后从背面出去。上下两扇门在井道的相反两侧。',
 J:'车库与商场首层同高，水平卸货连廊直接连到西门电话。',
 K:'从喷泉西侧登上双扶梯。在回桥可同时看见巨人、铜板和百货门。横穿回桥进入临空商廊，向东便是影院票厅。',
 L:'从东天井出门，沿外墙分两跑上楼。上层平台接到东梯前室，影楼和散场廊各有单独的门。',
 M:'电话背后的楼板开口通向商街西口。听见轮声后可退回这里，和百货 N 分处地下两端。',
 N:'两条停运扶梯穿过百货楼板，开口为 3.2 × 5.6 米。侧剖面切去近侧楼板和护栏，展开房间可查看完整洞口。',

}
// Distinct plates share a stair. The upper floor plan gets the exact belts
// and, for K, the actual mezzanine. No new stairs are added in assembly.
export function upperInsert(tag){
 const spec=routes[tag],r=rooms[spec.a.id]
 const src=floors[r.f].group.getObjectByName(r.id),group=new T.Group()
 const M=new T.Matrix4(),tint=new T.Color()
 for(const obj of src.children){
  if(!obj.isInstancedMesh)continue
  const indices=[]
  for(let i=0;i<obj.count;i++){
   obj.getMatrixAt(i,M)
   const [x,y,z]=M.elements.slice(12)
   const dx=x-r.x,dz=z-r.z
   const usable=tag==='N'?Math.abs(dx)<1.48&&dz<.15&&dz>-9.6&&y>.025:
    obj.userData.gallery||(Math.abs(dx+6.9)<1.91&&dz>=-6.95&&dz<=4.68&&y>.025)
   if(usable)indices.push(i)
  }
  if(!indices.length)continue
  const mesh=new T.InstancedMesh(obj.geometry,obj.material,indices.length)
  indices.forEach((i,j)=>{obj.getMatrixAt(i,M);mesh.setMatrixAt(j,M);obj.getColorAt(i,tint);mesh.setColorAt(j,tint)})
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 const [x,y,z]=datum[r.f];group.position.set(x,y,z)
 return group
}

// Cut the near side away along the opening, using the real stepped inserts.
function cutDeck(spec){
 const g=new T.Group(),isN=spec.tag==='N'
 const [x,y,z]=spec.path[0],cx=isN?x-.636:x+.777
 function block(x,y,z,w,h,d,color){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
   m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m)
 }
 function slab(x,y,z,w,d){
   block(x,y-.25,z,w,.5,d,0xe6e8e4)
   block(x,y-.55,z,w,.13,d,0x85969c)
   block(x,y-.69,z,w,.16,d,0xffffff)
 }
 slab(cx,y,z+(isN?.45:-.45),4.96,3.8)
 if(isN){
   const H=spec.path[2][1],lip=spec.path[2][2],tail=lip+5.6
   slab(cx-.5,H,lip-1.675,5.3,3.35)
   slab(cx-2.375,H,lip+2.8,1.55,5.6)
   slab(cx-.5,H,tail+1.22,5.3,2.44)
   for(let i=0;i<=4;i++)block(cx-1.63,H+.516,lip+i*1.4,.066,1.052,.066,0x85969c)
   for(let i=1;i<=3;i++)block(cx-1.63+i*3.26/3,H+.516,tail,.066,1.052,.066,0x85969c)
   for(const h of [.136,.617,1.045]){
     const c=h>.95?0x415457:0x85969c
     block(cx-1.63,H+h,lip+2.8,.065,.067,5.6,c)
     block(cx,H+h,tail,3.26,.067,.065,c)
   }
   block(cx-1.63,H-.16,lip+2.8,.08,.32,5.68,0xdb9269)
   block(cx,H-.16,tail,3.34,.32,.08,0xdb9269)
 }
 return g
}
function landing(spec,d){
 const group=new T.Group()
 if(d===spec.a&&['N','K'].includes(spec.tag))return cutDeck(spec)
 const u=direction(d)
 const p=threshold(d)
 group.position.copy(p)
 group.rotation.y=Math.atan2(u.x,u.z)
 const stone=new T.MeshStandardMaterial({color:0xe4e8e2}),steel=new T.MeshStandardMaterial({color:0x7b9191})
 const accent=new T.MeshStandardMaterial({color:d===spec.a?0x247460:0xc7672f})
 function block(x,y,z,w,h,l,c){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,l),c)
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh)
 }
 if(spec.tag==='N')return group
 if(spec.tag==='H'&&d===spec.a)return group
 block(0,-.177,-1.17,3.62,.354,2.34,stone)
 block(0,-.241,-2.35,3.62,.138,.045,accent)
 for(const s of [-1,1])block(s*(d.width*.5-.06),1.24,-.08,.14,2.48,.174,steel)
 block(0,2.47,-.08,d.width,.145,.174,accent)
 block(0,.005,-.24,d.width-.3,.014,.22,accent)
 return group
}
export function sectionTable(scene,structure){
 const cache={},body=createFigure()
 // Inspect the built C and D together, without adding a thirteenth link.
 const joined={tag:'CD',a:routes.C.b,b:routes.D.b,path:[
   ...routes.C.path.slice(1).reverse(),[-11.15,0,1.2],[-11.15,0,-1.9],...routes.D.path.slice(1)
 ]}
 const specOf=k=>k==='CD'?joined:routes[k]
 const ends=k=>k==='CD'?[joined.a,routes.C.a,joined.b]:[routes[k].a,routes[k].b]
 body.visible=false;scene.add(body)
 let current='',part=null,fraction=0,playing=false,prev=0,roomsOn=false
 let path=[],samples=[],length=0
 function leave(){
    if(current==='H')structure.cabin(current,path[0].y)
    part&&(part.visible=false)
    body.visible=false;playing=false;current=''
    for(const f of Object.values(floors))for(const group of f.group.children)
      if(group!==f.underlay)group.visible=true
 }
 function enter(id){
   leave()
   current=id;fraction=prev=0
   const spec=specOf(id)
   if(!cache[id]){
     const g=new T.Group()
     for(const d of [spec.a,spec.b])g.add(landing(spec,d))
     if(id==='CD')for(const k of ['C','D']){
       const door=landing(routes[k],routes[k].a)
       for(const slab of door.children.slice(0,2))slab.scale.x=3.1/3.62
       g.add(door)
     }
     if(id==='N'||id==='K')g.add(upperInsert(id))
     scene.add(g)
     cache[id]=g
   }
   part=cache[id]
   path=spec.path.map(a=>new V(...a));length=0
   samples=path.map((p,i)=>{if(i)length+=p.distanceTo(path[i-1]);return length})
 }
 function position(){
   const required=current==='H'?['front']:[]
   part.visible=!roomsOn
   for(const f of Object.values(floors)){
     const d=ends(current).find(d=>d.f===f.id)
     f.group.visible=!!d&&(roomsOn||required.includes(d.id))
     if(!f.group.visible)continue
     place(f,0);f.underlay.visible=false
     for(const g of f.group.children)if(g!==f.underlay)g.visible=g.name===d.id
   }

 }
 function sectionPoints(){
   const P=[...path]
   if(part.visible){
     const box=new T.Box3().setFromObject(part)
     if(!box.isEmpty())for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,box.max.z])for(const y of [box.min.y,box.max.y])P.push(new V(x,y,z))
   }
   for(const d of ends(current)){
    if(!floors[d.f].group.visible)continue
    const r=rooms[d.id]
    for(const x of [r.l,r.right])for(const z of [r.t,r.b])for(const y of [-.7,r.h])P.push(floors[r.f].group.localToWorld(new V(x,y,z)))
   }
   return P
 }
 function preview(t){
    if(!current)return false
    if(playing){
     fraction=Math.min(1,fraction+(prev?Math.min(160,t-prev):0)/11000)
     prev=t
     if(fraction>=1)playing=false
    }
    const d=length*fraction
    let j=1
    while(j<samples.length-1&&d>samples[j])j++
    const A=path[j-1],B=path[j],k=(d-samples[j-1])/(samples[j]-samples[j-1])
    body.position.lerpVectors(A,B,k)
    if(current==='H')structure.cabin(current,body.position.y)
    if(B.x!==A.x||B.z!==A.z)body.rotation.y=Math.atan2(B.x-A.x,B.z-A.z)
    body.visible=true
    if($('cross-time')){
      $('cross-time').value=fraction*1000
      $('cross-depth').textContent=(body.position.y>0?'+':'')+body.position.y.toFixed(2)+' m'
      $('cross-play').textContent=playing?'暂停':fraction>=1?'重新走一遍':fraction?'继续通过':'沿通路演示'
    }
    return playing
 }
 function marks(xyz,small,labels,line,point,mark){
   const {a,b}=specOf(current)
   const screen=p=>xyz(p.x,p.y+.13,p.z)
   const ps=path.map(screen)
   if(!labels)return ''
   let out=line(ps,'#197869',small?2.2:3.1,'5 4')
   for(const [i,d] of [[0,a],[ps.length-1,b]]){
     const p=ps[i],color=i===0?'#175a4e':'#a94d22'
     const q=ps[i===0?ps.length-1:0]
     const x=p[0]+(p[0]<q[0]?-1:1)*(small?17:39),y=p[1]+(p[1]<q[1]?-1:1)*(small?25:42)
     const tx=current==='K'&&!i?p[0]-(small?37:87):x
     out+=line([p,[tx,y]],color,1.3)+point(p,color,4)
     mark(tx,y,d.f+' '+rooms[d.id].title,'pin'+(i?' warm':''))
   }
   if(current==='CD'){
     const p=xyz(-11.15,.17,-.35),q=[p[0]-(small?58:102),p[1]+(small?9:22)]
     out+=line([p,q],'#175a4e',1.25)+point(p,'#175a4e',3.7)
     mark(...q,'L0 共用平台','pin')
   }
   out+=point(screen(body.position), '#e3782b',6)
   return out
 }
 function panel(){
   const spec=specOf(current),{a,b}=spec,up=threshold(b).y,down=path[0].y
   return `<div class="mono">${ends(current).map(d=>d.f).join('　→　')}</div><h2>${current==='CD'?'C + D　检修梯全段':current+'　'+routeTitles[current]}</h2>
    <div class="cross-grid">${tags.map(k=>`<button data-core="${k}" aria-pressed="${k===current}" title="${routeTitles[k]}">${k}</button>`).join('')}</div>
    ${['C','D','CD'].includes(current)?'<div class="controls"><button id="cross-chain">'+(current==='CD'?'单看 D 上行段':'上下段联看 · C + D')+'</button></div>':''}
    <p>${current==='CD'?'由车库沿 C 上行，在办公室东侧同一平台转向 D，折返后进入北楼。首次到达这里时，上行口由车库的录像回路控制。':desc[current]}</p><div class="core-data"><span>高差 <b>${unit(Math.abs(up-down))}</b></span><span>路径 <b>${length.toFixed(1)} m</b></span></div>
    <label class="slider">标高 <input type="range" id="cross-time" aria-label="沿通路移动" min="0" max="1000" step="1" value="${fraction*1000}"><output id="cross-depth"></output></label>
    <div class="transport"><button id="cross-play">沿通路演示</button><button id="cross-room">${roomsOn?'回到剖面':'显示两端房间'}</button></div>
    <div class="controls">${ends(current).map(d=>`<button data-level="${d.f}">${d.f} · ${rooms[d.id].title}</button>`).join('')}</div>
    <p class="method">橙衣人身高 1.75 米。拖动滑块可沿线检查标高。演示按路径长度等速移动。${current==='H'?'轿厢随标高移动。':''}</p>`
 }
 return {position,enter,leave,sectionPoints,preview,marks,panel,get id(){return current},
   get spec(){return specOf(current)},get roomsOn(){return roomsOn},
   toggle(){playing=!playing;prev=0;if(fraction>=1)fraction=0},seek(t){fraction=t;playing=false},rooms(){roomsOn=!roomsOn}}
}
