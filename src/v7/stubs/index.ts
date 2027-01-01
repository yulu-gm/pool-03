import * as T from 'three'
import source from './rooms.json' with {type:'json'}
import type { Area, Factory, Pose, Services } from '../shared/contract'
import { rect, obstacle, type Block, type Support } from '../shared/space'
import { crossing } from '../shared/seams'
import { riftTo } from '../shared/world'
import { warmDraws } from '../shared/warm'

// A deliberately small substitute for the other developer's building.
// No real light, global environment or gameplay event is installed here.
function standIn(ctx:Services,floor:'B−2'|'L0'):Area {
  const office=floor==='L0',rooms=source.filter(r=>r.floor===floor)
  const root=new T.Group(), blocks:Block[]=[],supports:Support[]=[]
  root.name='stub:'+floor
  const titles=Object.fromEntries(rooms.map(r=>[r.id,r.title+' · 接口白模']))
  const pos:number[]=[],rgb:number[]=[],box=new T.BoxGeometry()
  const a=box.attributes.position,n=box.attributes.normal,c=new T.Color()
  function block(x:number,y:number,z:number,w:number,h:number,d:number,col:number,solid=false,energy=1){
    if(solid)blocks.push(obstacle('stub',x,z,w,d,y+h/2,y-h/2))
    c.setHex(col)
    for(const i of box.index!.array){
      pos.push(x+a.getX(i)*w,y+a.getY(i)*h,z+a.getZ(i)*d)
      const light=energy*(office?.54:.205)*(.52+.096*n.getX(i)+.279*n.getY(i)+.041*n.getZ(i))
      rgb.push(c.r*light,c.g*light,c.b*light)
    }
  }
  const trim=0x565748,plaster=office?0xb9a768:0x9f9e90,ceiling=0xbab9ad
  for(const r of rooms) {
    const {x,z,w,d,h,l,t,right,b,id}=r
    supports.push({id,y:0,...rect(x,z,w,d)})
    block(x,-.059,z,w,.118,d,office?0x746550:0x858780)
    block(x,h+.062,z,w,.124,d,ceiling)
    for(const a of [t,b])block(x,h/2,a,w,h,.18,plaster,true)
    block(l,h/2,z,.18,h,d,plaster,true)
    if(office)block(right,h/2,z,.18,h,d,plaster,true)
    else {
      const size=(d-2.4)/2
      for(const s of [-1,1]){
        block(right-.09,h/2,z+s*(1.2+size/2),.18,h,size,plaster,true)
        block(right-.155,1.48,z+s*1.15,.31,2.96,.1,trim,true)
      }
      block(right-.09,(h+2.96)/2,z,.18,h-2.96,2.4,plaster,true)
      if(!ctx.save.flags.power)block(right-.08,1.47,z,.075,2.94,2.22,trim,true)
      for(let i=0;i<28;i++)block(l+.228,.052+i*.107,z,.116,.091,6.8,0x606b69)
      for(const s of [-1,1]) {
        block(l+.229,1.521,z+s*3.47,.249,3.042,.155,0x354443)
        for(let i=0;i<6;i++)block(l+.355,.21+i*.251,z+s*3.47,.018,.118,.159,0xc49442)
      }
      block(l+.219,3.098,z,.3,.17,7.1,0x374749)
      for(const s of [-1,1])block(x,.003,z+s*1.31,w-.412,.006,.105,0xaf8d44)
    }
    const count=Math.ceil(w/3.65)
    for(let j=0;j<count;j++) {
      const u=l+(j+.5)*w/count
      block(u,h-.037,z,1.34,.074,.371,trim)
      block(u,h-.079,z,1.255,.014,.332,office?0xffebae:0xd5e5df,false,6)
    }
    for(const s of [-1,1]){
      block(x,.106,z+s*(d*.5-.11),w-.21,.21,.047,trim)
      block(x,1.16,z+s*(d*.5-.099),w-.21,.083,.021,trim)
    }
    if(id==='ghost'){
      block(right-.131,1.21,z,.094,2.426,1.46,trim,true)
      block(right-.183,1.18,z,.026,2.36,1.37,0x716e54,true)
      block(right-.209,1.088,z,.073,.069,1.09,0xc3b697)
      block(right-.201,2.567,z,.075,.233,.62,0x7aa078,false,3.7)
      block(right-.199,.007,z,.06,.014,1.27,0xffe6a3,false,4)
      for(const s of [-1,1])block(x-.36,.526,z+1.92*s,4.7,1.052,1.2,0x847966,true)
    }
    if(id==='desk'){
      block(x,.592,z-2.16,6,1.18,1.12,0x897857,true)
      block(x,1.199,z-2.16,6.12,.037,1.29,0xb2a691,true)
      block(x+1.89,1.45,z-2.16,.45,.472,.48,ceiling)
      block(x+1.89,1.47,z-1.915,.372,.29,.022,trim)
      block(x,1.25,z-1.91,.334,.075,.294,trim)
      block(x,1.309,z-1.926,.364,.08,.119,0x302f2b)
    }
  }
  box.dispose()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const roomMesh=new T.Mesh(geometry,material)
  root.add(roomMesh)
  let knocks=-1
  const room=(p:Pose)=>office?p.x>0?'ghost':'desk':'ramp'
  return {root,floor,blocks,supports,room,titles,boundary:crossing,
    // J remains visible even from the far shutter of this 25.8 m ramp.
    sightline:id=>id==='J'&&!!ctx.save.flags.power,
    arrive:()=>({floor,x:-12.3,y:0,z:1.2,pitch:-.078,yaw:0}),
    entered(via){
      if(via==='redial'){
        knocks=0
        ctx.message('041。两声敲击从登记台后面响起。',4)
      }
    },
    action(p){
      if(office&&riftTo('dispatch',floor,room(p),ctx.save.flags)&&
          Math.hypot(p.x-19.3,p.z+6.9)<2.14&&Math.sin(p.yaw)<-.47){
        return {label:'推开夜班背门',run(){
          ctx.emit({sound:'locker',at:[19.3,1,-6.9]})
          ctx.rift('dispatch')
        }}
      }
      if(room(p)==='desk'&&Math.hypot(p.x+12.3,p.z+.69)<2.24)
        return {label:'查看登记簿',run:()=>ctx.message('访客登记处。主楼接入测试到此结束。')}
    },
    ambient:p=>({room:room(p),height:rooms.find(r=>r.id===room(p))?.h,hum:office?.58:.91,
      outside:0,reverb:office?.21:.75,surface:office?'carpet':'concrete'}),
    update(f){
      if(knocks<0||!f.active)return
      const old=knocks
      knocks+=f.dt
      for(const t of [.44,.69])if(knocks>=t&&old<t)ctx.emit({sound:'knock',at:[-11.92,.93,-1.35]})
      if(knocks>.72)knocks=-1
    },
    restore:()=>warmDraws(ctx,[roomMesh]),
    dispose(){root.clear();geometry.dispose();material.dispose()}
  }
}

async function testRoom(ctx:Services,id:'L0'|'B−2') {
  const area=standIn(ctx,id)
  await area.restore?.()
  return area
}
export const garage:Factory=ctx=>testRoom(ctx,'B−2')
export const office:Factory=ctx=>testRoom(ctx,'L0')
