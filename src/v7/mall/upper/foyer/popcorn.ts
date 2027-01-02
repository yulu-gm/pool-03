import { type Joinery,k,random,TAU,type V,unit } from '../../../../galleria/kit.ts'
import { alloy,bone,bronze,ivory } from '../../concourse/hardware.ts'

const rust=0x883831

function carton(g:Joinery) {
  // Open taper-folded bag. Print on the outside of all four folded
  // panels, pale kraft liner and a rolled top edge.
  g.box(0,.004,0,.091,.008,.077,0x865634,k.paint)
  for(let side=0;side<4;side++)g.place(0,0,0,TAU*side/4,()=>{
    const x=side%2?.039:.046,z=side%2?.046:.039
    const edge=.198+(side%2?.003:0)
    const t=(k:number,i:number):V=>[k*(x+i*.012),i*edge,z+i*.012]
    for(let i=0;i<7;i++){
      const a=i*2/7-1,b=a+2/7
      g.panel(t(a,0),t(b,0),t(b,1),t(a,1),i%2?rust:ivory,k.paint)
    }
    g.panel(t(-1,1),t(1,1),t(1,0),t(-1,0),0xd0ac75,k.paint)
    g.rod(t(-1,1),t(1,1),.0022,bone,k.paint,6)
  })
}

// Small irregular hulls keep the popped kernels legible at counter range.
// Vary each flake and turn it around its own axis. Bits of hull which have
// separated settle on the base of the kettle, below the puffed endosperm.
export function* popcornParts(g:Joinery) {
  const r=random(3271)
  const light=[0xe8c386,0xffedc5,0xf7dba4,0xfff5d9,0xffe8b8,0xffeed3]
  function flake(x:number,z:number,y:number,size:number,lobes:number) {
    const turn=r()*TAU
    for(let i=0;i<lobes;i++){
      const a=turn+i*2.399
      const tint=light[Math.floor(r()*light.length)]
      const b=i===0?size:size*(.48+r()*.39)
      const u=i===0?0:Math.cos(a)*size*.77,v=i===0?0:Math.sin(a)*size*.64
      const bottom=y+(i?size*(.29+r()*.32):0)
      const top:V=[x+u+.25*b,bottom+b*(1.37+r()*.48),z+v-.18*b]
      const n=5
      const ring=Array.from({length:n},(_,j)=>{
        const t=a+j*TAU/n
        const q=b*(.74+r()*.48)
        const dx=Math.cos(t),dz=Math.sin(t)
        const normal=unit([dx,.53,dz])
        const upper:V=[x+u+dx*q,bottom+b*(.69+r()*.44),z+v+dz*q]
        const lower:V=[x+u+.55*dx*q,bottom,z+v+.55*dz*q]
        return {normal,upper,lower}
      })
      for(let j=0;j<n;j++){
        const A=ring[j],B=ring[(j+1)%n]
        const up:V=[0,1,0]
        g.panel(A.lower,A.upper,B.upper,B.lower,j===0&&!i?0xb5793a:tint,k.paint)
        g.panel(A.upper,top,B.upper,B.upper,tint,k.paint,[A.normal,up,B.normal,B.normal])
      }
    }
  }
  for(let i=0;i<3;i++){
    const x=-.608+i*.15
    g.place(x,.129,.091,(r()-.5)*.22,()=>carton(g))
    if(i===1)continue
    for(let j=0;j<5;j++)for(let p=0;p<4;p++) {
      const height=.315+Math.min(j,4-j)*.009+.012*r()+.003*Math.sin(p*1.08)
      flake(x+(j-2)*.022,.091+(p-1.5)*.023,height,.011+.0054*r(),2+(p%2))
    }
  }
  yield
  // The scoop has swept the middle of the tray. Stack the larger pieces
  // against its rear lip and leave a trail of chaff towards the door.
  const used:number[][]=[]
  for(let layer=0;layer<3;layer++){
    const across=15-layer*3,depth=5-layer
    for(let row=0;row<depth;row++)for(let j=0;j<across;j++) {
      const x=.383+(j-across*.5)*.032+(r()-.5)*.009+.013*(row%2)
      const z=-.218+(row+layer*.5)*.032+(r()-.5)*.011
      if(row===depth-1 && r()>.58)continue
      const size=.014+r()*.004
      const y=.129+layer*.022
      if(layer===0)used.push([x,z,size])
      flake(x,z,y,size,2+Number(r()>.68))
    }
    yield
  }
  for(let i=0;i<198;i++) {
    const x=1.412*(r()-.5),z=.515*(r()-.5)
    if(x<-.21 && x>-.705 && Math.abs(z-.092)<.079)continue
    if(x>-.27 && x<.32 && z>-.148 && r()>.37)continue
    const b=.004+.011*r()
    if(used.some(([u,v,s])=>Math.hypot(x-u,z-v)<(b+s)*1.31))continue
    used.push([x,z,b])
    if(i%4===2) {
      g.rod([x,.129,z],[x,.136,z],.004,0xb27230,k.wood,5,.003,true)
    } else flake(x,z,.129,b,2+Number(r()>.55))
    if(used.length>=168)break
  }
  yield
  // Heat-resistant crank hub, lid clasp and perforated lift handle.
  g.rod([0,.56,0],[0,.61,0],.026,alloy,k.stainless,10,.029,true)
  g.rod([0,.609,0],[0,.625,0],.053,bronze,k.brass,12,.051,true)
  g.rod([0,.625,0],[0,.807,0],.013,alloy,k.stainless,8)
  g.rod([.24,.541,.149],[.301,.525,.181],.022,bronze,k.brass,8)
  for(const sign of [-1,1])g.box(.225*sign,.556,.119,.035,.055,.019,alloy,k.steel)
}
