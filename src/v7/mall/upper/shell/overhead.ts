import { type Joinery, type V, k, random, dot, plus, scale, sub, unit } from '../../../../galleria/kit.ts'
import type { Room } from '../../plan.ts'
import { brass, bronze, dark, field, ivory, sides, steel } from '../../shell/fabric.ts'
import { pipes } from '../../shell/ceiling.ts'
import { access, accessPanel, sprinkler } from './maintenance.ts'

const service = new Set(['pantry','kitchen','filmStore'])
type Bank = [xs:number[], zs:number[], color:number, watts:number]

// All lay-in boxes are centred on the same 1200 x 600 grid used by the
// ceiling shader. The kitchen leaves three bays for the extraction ducts.
const troffers: Record<string, Bank[]> = {
  promenade: [[[-25.2,-21.6,-18,-14.4,-10.8,-7.2,-3.6,0,3.6,7.2,10.8,15.6,19.2],[5.4],0xffefd4,2.36]],
  eastLink: [[[19.2],[-5.4,-1.8,1.8],0xe0f1e5,2.72]],
  food: [[[-25.2,-21.6,-18],[-1.8,1.8],0xf2efcf,2.89],[[-26.4,-15.6],[-4.8],0xffe3bc,1.61]],
  bride: [[[22.8,26.4],[-4.8,0,4.8],0xffe8d0,1.76]],
  // The surface-mounted emergency batten sits over the wet side of
  // the sink, clear of the hood, lighting the aisle below the prep rail.
  kitchen: [[[-22.8],[-13.2],0xd5f1e3,2.15],[[-19.2],[-14.1],0xd5f1e3,2.15],
    [[-15.6],[-13.2],0xd5f1e3,2.15],[[-21.6,-16.8],[-9],0xfde6bc,1.91]],
  pantry: [[[-25.2],[-13.2,-9],0xe4f3db,2.08]],
  filmStore: [[[10.8,13.2,15.6],[-22.2,-15.6],0xd9ece0,1.83]],
}
const returns: Record<string, [number,number][]> = {
  promenade:[[-24,4.2],[-14.4,4.2],[-6,4.2],[2.4,4.2],[9.6,4.2],[18,4.2]],
  eastLink:[[19.2,-3.6],[19.2,.6]],
  food:[[-24,-3.6],[-18,-3.6],[-18,.6]],
  bride:[[24,-3],[24,2.4]],
  kitchen:[[-18,-10.8],[-19.2,-8.4]],
  diner:[[-24,-24],[-15.6,-24],[-21.6,-16.2],[-10.8,-16.2]],
  pantry:[[-25.2,-11.4]],
  filmStore:[[13.2,-19.2]],
  boxOffice:[[-12,-4.8],[6,-4.8],[-10.8,2.4],[-4.8,2.4],[2.4,2.4],[7.2,2.4]],
  lightTrap:[[-12,-13.2]],
  filmExit:[[15.6,-10.2],[12,-8.4],[14.4,-1.8],[10.8,1.8]],
}
const fire: Record<string, [number[],number[]]> = {
  promenade:[[-22.8,-19.2,-15.6,-12,-8.4,-4.8,-1.2,2.4,6,12,16.8],[5.4]],
  eastLink:[[19.2],[-4.2,0]],
  food:[[-24,-19.2,-15.6],[-.6,1.8]],
  bride:[[24],[-6,-1.8,1.8,5.4]],
  kitchen:[[-21.6,-16.8],[-12,-8.4]],
  diner:[[-25.2,-20.4,-15.6,-10.8],[-22.8,-18.6]],
  pantry:[[-25.2],[-12,-7.8]],
  filmStore:[[10.8,14.4],[-22.8,-19.2,-16.8]],
  boxOffice:[[-12,-7.2,-2.4,2.4,6],[-6,.6]],
  lightTrap:[[-12],[-12,-8.4]],
  filmExit:[[10.8,14.4],[-12.6,-9.6,-5.4,-.6]],
}

function lens(g: Joinery,x:number,h:number,z:number,color:number,watts:number,strip:boolean,battery:boolean) {
  const w = strip ? .101 : .287
  const depth=strip ? .172 : .054
  g.place(x,h-depth,z,0,()=>{
    if (strip) {
      for (const s of sides) {
        g.box(.444*s,.146,0,.081,.052,.138,steel,k.steel,47)
        g.box(.444*s,.11,0,.036,.036,.085,0x747368,k.steel,15)
      }
    }
    const side=strip?.107:depth
    g.box(0,side/2,0,1.177,side,w*2,strip ? 0x928e80 : 0xbcb8aa,k.enamel,47)
    g.box(0,-.003,0,1.135,.011,w*2-.038,dark,k.steel,47)
    const span=w-.039
    const on=battery ? k.backup : k.bulb
    for(const a of sides) {
      g.box(0,-.01,a*(w-.029),1.153,.011,.017,0xa5a497,k.enamel,35)
      g.box(.558*a,-.01,0,.015,.011,span*2,0x8b897d,k.enamel,44)
      g.box(.539*a,-.013,-w+.022,.021,.012,.041,steel,k.steel,47)
    }
    if (!strip) g.box(0,-.014,0,1.11,.014,.012,ivory,k.enamel,35)
    if (!watts) g.flat(-.55,.55,-span,span,-.01,0x8a897c,k.enamel,true)
    else {
      g.flat(-.55,.55,-span,span,-.01,color,on,true,strip?2.31:2.01)
      g.lamp(0,-.023,0,color,watts,.546,battery?-3:strip?-2:-1)
    }
    if (battery) {
      g.box(.401,-.007,w-.011,.054,.012,.017,dark,k.steel,47)
      g.flat(.395,.403,w-.015,w-.007,-.014,0xaecc73,k.backup,true)
    }
  })
}

// Sheet-metal supply cones and angled extract blades sit below a black
// return plenum. The handle and catches point down into the room.
function grille(g:Joinery,x:number,h:number,z:number,supply:boolean,paint:number) {
  g.place(x,h,z,0,()=>{
    g.box(0,-.019,0,1.184,.038,.574,paint,k.enamel,47)
    g.flat(-.556,.556,-.25,.25,-.04,0x282722,k.steel,true)
    if(supply) {
      // Two recessed steel carriers tie the nested cones and central
      // diffuser to the plenum. The dark sides sit above the lower lips.
      for(const t of sides)g.box(t*.217,-.047,0,.012,.022,.475,dark,k.steel,47)
      for(let i=0;i<4;i++){
        const a=.53-.057*i,b=.223-.057*i
        for(const t of sides){
          g.box(0,-.056-.006*i,t*b,2*a,.04,.019,paint,k.enamel,35)
          g.box(t*(a-.0095),-.056-.006*i,0,.019,.04,b*2-.019,paint,k.enamel,44)
        }
      }
      g.box(0,-.078,0,.603,.058,.048,paint,k.enamel,47)
    }else{
      for(let j=0;j<12;j++){
        const u=-.235+j*.04
        g.panel([-.551,-.041,u-.013],[.551,-.041,u-.013],[.551,-.086,u+.017],
          [-.551,-.086,u+.017],paint,k.enamel)
        g.flat(-.551,.551,u+.011,u+.019,-.086,paint,k.enamel,true)
      }
      for (const t of sides) g.box(.312*t,-.067,0,.013,.053,.512,steel,k.steel,44)
    }
    for(const t of sides)for(const side of sides)
      g.flat(.565*t-.005,.565*t+.005,side*.253-.005,side*.253+.005,-.039,dark,k.steel,true)
  })
}

function downlight(g:Joinery,x:number,h:number,z:number,power:number,circuit=false,wide=false) {
  const color = circuit ? 0xffc694 : 0xffdeb6
  g.lathe(x,z,[[h-.028,.121],[h-.028,.156],[h-.004,.163],[h,.162]],bronze,k.brass,12)
  g.lathe(x,z,[[h-.009,.091],[h-.028,.121]],0x37312b,k.steel,12)
  g.rod([x,h-.014,z],[x,h-.011,z],.091,color,circuit?k.backup:k.bulb,12,.092,true)
  g.lamp(x,h-.037,z,color,power,.084,circuit ? 3 : wide ? 1 : 2)
}

// Copper shoes clamp each frosted half-round to a steel backing plate.
// The lamp is outside the substrate, offset towards the diffusing glass.
function sconce(g:Joinery,x:number,z:number,yaw:number) {
  g.place(x,2.68,z,yaw,()=>{
    g.box(0,0,.017,.262,.676,.036,0x5a372b,k.wood,61)
    g.box(0,0,.041,.239,.628,.024,brass,k.brass,61)
    g.place(0,0,.048,-Math.PI/2,()=>{
      g.lathe(0,0,[[-.231,.093],[.231,.093]],0xffcb89,k.bulb,8,Math.PI)
    })
    for (const t of sides) {
      g.rod([0,.231*t,.048],[0,.264*t,.048],.103,bronze,k.brass,12,.109,true)
      g.rod([0,.204*t,.048],[0,.217*t,.048],.095,0x463928,k.steel,12)
      g.front(0,.292*t,.055,.016,.016,dark,k.steel)
    }
    g.lamp(0,0,.151,0xffb46d,.196,.168,0)
  })
}

function canopy(g:Joinery) {
  // Octagonal plaster soffit with a routed brass edge and two short runs
  // of concealed strip light. Each ring shares its mitres with the next.
  g.place(-2.825,3.9,-3.61,0,()=>{
    const loop=(inset:number,y:number):V[]=>{
      const a=5.05-inset,b=1.72-inset, bevel=.622-inset*.586
      return [[-a+bevel,y,b],[a-bevel,y,b],[a,y,b-bevel],[a,y,-b+bevel],
        [a-bevel,y,-b],[-a+bevel,y,-b],[-a,y,-b+bevel],[-a,y,b-bevel]]
    }
    // The chart baker spans the first two edges as a parallelogram. A
    // mitre cannot share that mapping without sampling outside its cut.
    const down:V=[0,-1,0]
    const mitre=(a:V,b:V,c:V,col:number,kind:number)=>
      g.panel(a,b,c,c,col,kind,[down,down,down,down])
    const band=(a:V[],b:V[],col:number,kind:number)=>{
      for(let i=0;i<8;i++) {
        const j=(i+1)%8
        if(a[i][1]!==b[i][1]) {
          g.panel(a[i],a[j],b[j],b[i],col,kind)
          continue
        }
        const edge=unit(sub(b[j],b[i]))
        const foot=(v:V)=>plus(b[i],scale(edge,dot(sub(v,b[i]),edge)))
        const p=foot(a[i]),q=foot(a[j])
        g.panel(a[i],a[j],q,p,col,kind)
        mitre(a[i],p,b[i],col,kind)
        mitre(a[j],b[j],q,col,kind)
      }
    }
    const rose=0x844b3e
    band(loop(0,-.069),loop(0,0),rose,k.laminate)
    band(loop(.062,-.069),loop(0,-.069),brass,k.brass)
    band(loop(.062,-.14),loop(.062,-.069),0x624037,k.wood)
    band(loop(.176,-.14),loop(.062,-.14),0xffe0af,k.bulb)
    band(loop(.176,-.19),loop(.176,-.14),brass,k.brass)
    band(loop(.465,-.19),loop(.176,-.19),0xb38e62,k.enamel)
    band(loop(.465,-.065),loop(.465,-.19),rose,k.enamel)
    band(loop(.683,-.065),loop(.465,-.065),0x856149,k.wood)
    // Keep the field and both returns on orthogonal charts. Only four
    // short corner pieces use per-vertex irradiance.
    const inner=loop(.683,-.065),plaster=0xae9779
    const [u,y,b]=inner[1],[a,,v]=inner[2]
    g.detail(9,()=>{
      g.flat(-u,u,-b,b,y,plaster,k.render,true)
      for(const t of sides) {
        g.flat(t<0?-a:u,t<0?-u:a,-v,v,y,plaster,k.render,true)
        for(const s of sides){
          const p:V=[t*u,y,s*v],q:V=[t*a,y,s*v],r:V=[t*u,y,s*b]
          if(t===s)mitre(p,q,r,plaster,k.render)
          else mitre(p,r,q,plaster,k.render)
        }
      }
    })
    for(const t of sides) {
      for(const offset of [-3.3,-1.1,1.1,3.3]) {
        g.lamp(offset,-.166,1.601*t,0xffe0bd,.405,1.092,-2)
      }
      for(const offset of [-3.3,-1.1,1.1,3.3])
        downlight(g,offset,-.19,t*1.395,t<0?1.22:1.03)
    }
  })
}

function theatre(g:Joinery, room:Room) {
  const {h,id}=room
  if(id==='boxOffice'){
    canopy(g)
    for (const x of [-12,-8.4,-4.8,0,3.6,7.2]) downlight(g,x,h,1.2,2.29,x===-8.4,true)
    for (const x of [-12,-9.6,3.6,7.2]) downlight(g,x,h,-3.6,2.33,x===3.6,true)
  }
  if(id==='filmExit'){
    for (const x of [10.8,15.6]) for (const z of [-11.4,-6.6,-3.6,1.2])
      downlight(g,x,h,z,1.84,(x<13 && z===-11.4) || (x>13 && z===1.2),true)
    for(const z of [-11.35,-6.3,-3.65,2.05]) sconce(g,17.25,z,-Math.PI/2)
  }
  if(id==='lightTrap'){
    downlight(g,-13.2,h,-7.8,1.04,true)
    downlight(g,-10.8,h,-11.4,.82)
    // A low-wattage wide lamp just forward of the usher's counter keeps
    // the ticket notice legible while the turn to the screen stays dark.
    downlight(g,-13.2,h,-10.2,.395,false,true)
    sconce(g,-12.35,-14.90,0)
  }
  if(id==='diner'){
    for(const x of [-25.2,-20.4,-16.8,-12]) downlight(g,x,h,-18,2.76,x===-16.8,true)
    for(const x of [-22.8,-18,-14.4]) downlight(g,x,h,-21,1.29)
  }
  if(id==='promenade') for (const x of [-7.2,-3.6,0]) downlight(g,x,h,6.6,.61)
}

export function lights(g:Joinery, r:Room) {
  const stock=service.has(r.id), house=r.id==='boxOffice'||r.id==='filmExit'||r.id==='lightTrap'
  const color=house?0xb5a28d:stock?0xb0ad9e:0xc7c5b3
  const panel=(l:number,b:number,t:number,u:number)=>
    field(g,l,b,t,u,r.h,color,stock ? k.cement : k.ceiling,8,true)
  if(r.id==='promenade'){
    const {x,z}=access
    panel(r.l,x-.6,r.t,r.b)
    panel(x+.6,r.right,r.t,r.b)
    panel(x-.6,x+.6,r.t,z-.3)
    panel(x-.6,x+.6,z+.3,r.b)
    g.detail(6,()=>accessPanel(g,r.h))
  }else panel(r.l,r.right,r.t,r.b)
  const rng=random(7729+r.id.length)
  g.detail(5,()=>{
    if(stock) {
      // Keep the pipe pair outside the envelope of the three hood ducts.
      const north=r.id==='filmStore'
      g.place(r.x,0,r.z,north?0:Math.PI/2,
        ()=>pipes(g,north?r.w:r.d,r.h,-(north?r.d:r.w)/2+.541))
    } else {
      for(let x=Math.ceil((r.l-.41)/2.4)*2.4+.6;x<r.right-.15;x+=2.4) {
        const tee=(a:number,b:number)=>g.box(x,r.h-.009,(a+b)*.5,.021,.018,b-a,0xa7a290,k.enamel,44)
        // Break around the third pendant rose above the banquettes.
        if(r.id==='diner'&&Math.abs(x+16.2)<.01) {
          tee(r.t+.12,-22.278)
          tee(-22.022,r.b-.12)
        }else tee(r.t+.12,r.b-.12)
      }
    }
    let count=0
    for(const [xs,zs,temp,flux] of troffers[r.id]??[]) for(const x of xs) for(const z of zs) {
      const emergency=count%6===1
      const dead=r.id==='promenade' && x===7.2
      const aged=rng()>.84 && !emergency
      const watts=dead?0:flux*(.815+.288*rng())
      // The rear bank in the portrait bay is switched off for sittings.
      // Leave the two diffuser trays fitted above the curtain.
      const off=r.id==='bride'&&z===4.8
      lens(g,x,r.h,z,aged ? 0xffdfb0 : temp,off?0:watts,stock||emergency,emergency)
      count++
    }
    for(const [index,[x,z]] of returns[r.id].entries())
      grille(g,x,r.h,z,index%2===0 && !stock,house?0x948778:0xaea997)
    const [xs,zs]=fire[r.id]
    for(const x of xs) for (const z of zs) sprinkler(g,x,r.h,z,stock)
    theatre(g,r)
  })
}
