import * as T from 'three'
// Stamp the footprints of static components on a single soft mask per slab.
export function contacts(f){
 const k=12,can=document.createElement('canvas'),mask=document.createElement('canvas')
 can.width=mask.width=Math.ceil(f.w*k);can.height=mask.height=Math.ceil(f.d*k)
 const c=can.getContext('2d'),m=mask.getContext('2d')
 m.setTransform(k,0,0,k,(f.w/2-f.cx)*k,(f.d/2-f.cz)*k)
 m.fillStyle='#fff'
 const M=new T.Matrix4(),center=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
 for(const group of f.group.children)for(const obj of group.children){
  if(!obj.isInstancedMesh)continue
  for(let i=0;i<obj.count;i++){
   obj.getMatrixAt(i,M)
   M.decompose(center,q,s)
   if(center.y<.1||center.y-s.y/2>1.02||center.y-s.y/2<-.39)continue
   if(s.y<.095&&center.y<.27)continue
   const a=obj.geometry.type==='BoxGeometry'?1:2
   m.save();m.translate(center.x,center.z);m.rotate(-Math.atan2(-M.elements[2],M.elements[0]))
   m.globalAlpha=Math.max(.14,1-Math.max(center.y-s.y*.5-.15,0)*.89)
   m.fillRect(-s.x*a/2-.06,-s.z*a/2-.06,s.x*a+.12,s.z*a+.12)
   m.restore()
  }
 }
 c.beginPath()
 for(const r of f.list)if(!['well','lane','abyss'].includes(r.id))c.rect((r.l+f.w/2-f.cx)*k,(r.t+f.d/2-f.cz)*k,r.w*k,r.d*k)
 c.clip()
 for(const [b,a] of [[.83,.32],[.26,.42],[.115,.29]]){
  c.filter='blur('+k*b+'px)';c.globalAlpha=a;c.drawImage(mask,0,0)
 }
 if(f.id==='M1')c.clearRect((60.45-47+f.w/2-f.cx)*k-1,(1.55-6.25+f.d/2-f.cz)*k-1,3.2*k+2,5.6*k+2)
 if(f.id==='M1')c.clearRect((-38.35+f.w/2-f.cx)*k-1,(.2+f.d/2-f.cz)*k-1,7.85*k+2,2.2*k+2)
 const map=new T.CanvasTexture(can)
 const plane=new T.Mesh(new T.PlaneGeometry(f.w,f.d),new T.MeshBasicMaterial({map,depthWrite:false,transparent:true,color:0x202b30,opacity:.81}))
 plane.rotation.x=-Math.PI/2;plane.position.set(f.cx,.026,f.cz);f.group.add(plane)
}
