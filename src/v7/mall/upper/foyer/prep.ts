import { type Joinery, type V, k } from '../../../../galleria/kit.ts'
import { both, rounded, alloy, ink, coal, bone, cable } from '../../concourse/hardware.ts'
import { patina, ruby } from './furnish.ts'

// A sheet pan has a drawn corner, drafted wall, and a rolled rim. Adjacent
// pans rest on the turns of the rim, leaving an air gap between the bases.
function pans(g:Joinery) {
  const cx=.289,cz=.215
  function loop(r:number,y:number) {
    const ring:V[]=[]
    for(let i=0;i<4;i++)for(let j=0;j<=4;j++){
      const a=(i+j/4)*Math.PI/2
      ring.push([(i<2?cx:-cx)+Math.sin(a)*r,y,(i===0||i===3?cz:-cz)+Math.cos(a)*r])
    }
    return ring
  }
  const profile=[[.022,0],[.029,.003],[.041,.031],[.046,.031],[.05,.034],
    [.05,.041],[.047,.044],[.041,.044],[.038,.041],[.036,.034],[.024,.008],[.02,.005]]
  for(let layer=0;layer<4;layer++)g.place(.72,1.1+.013*layer,.086,0,()=>{
    const col=[0x979485,0x9e9e92,0x929185,0xa4a192][layer]
    const rings=profile.map(([r,y])=>loop(r,y))
    for(let i=0;i<20;i++){
      const j=(i+1)%20
      // Only the top pan exposes its well.
      for(let t=1;t<(layer===3?rings.length:9);t++){
        const a=rings[t-1],b=rings[t]
        g.panel(a[i],a[j],b[j],b[i],t===3?0x726e60:col,k.stainless)
      }
      if(layer===3 && i%5!==4){
        const o:V=[i<10?cx:-cx,.005,i<5||i>=15?cz:-cz],edge=rings.at(-1)!
        g.panel(o,edge[i],edge[j],edge[j],col,k.stainless)
        g.q.ix.length-=3
      }
    }
    if(layer!==3)return
    g.flat(-cx,cx,-cz-.02,cz+.02,.005,col,k.stainless)
    for(const t of both)g.flat(t*cx+Math.min(0,t*.02),t*cx+Math.max(0,t*.02),-cz,cz,.005,col,k.stainless)
  })
}

// Continuous steel from the ground edge through the tang. The slots are
// openings in the blade, with the wood visible through each of them.
function turner(g:Joinery){
  const bright=0xbebfb3
  g.panel([-.063,.0026,.178],[.063,.0026,.178],[.063,.0026,.164],[-.063,.0026,.164],bright,k.stainless)
  g.panel([-.059,.0005,.185],[.059,.0005,.185],[.063,.0026,.178],[-.063,.0026,.178],0xd7d7cd,k.stainless)
  g.box(0,.0013,.038,.126,.0026,.028,bright,k.stainless,29)
  for(let i=0;i<6;i++) {
    const x=-.063+.022*i
    g.box(x+.008,.0013,.108,.016,.0026,.112,bright,k.stainless,28)
  }
  for(const [x,y,z,u,h,w] of [[.063,.0026,.024,.036,.004,.006],
      [.036,.004,.006,.012,.004,-.001],[.012,.004,-.001,.012,.018,-.063]]){
    g.panel([-x,y,z],[x,y,z],[u,h,w],[-u,h,w],bright,k.stainless)
    g.panel([x,y-.0026,z],[u,h-.0026,w],[u,h,w],[x,y,z],alloy,k.steel)
    g.panel([-x,y,z],[-u,h,w],[-u,h-.0026,w],[-x,y-.0026,z],alloy,k.steel)
  }
  rounded(g,0,.0168,-.14,.033,.003,.174,.012,alloy,k.steel,.0007)
  for(const y of [.0077,.026])rounded(g,0,y,-.14,.039,.0154,.175,.016,patina,k.resin,.0046)
  for(const z of [-.08,-.138,-.196]){
    g.rod([0,.033,z],[0,.0347,z],.0056,bright,k.stainless,12,.005,true)
  }
}

// A twice-folded bar towel. Warp the woven selvedge with the cloth so
// neither the white threads nor the open hem float above a folded edge.
function towel(g:Joinery){
  const seams=[-.089,-.085,-.081,-.079,-.075,-.067,-.064,-.052,-.035,-.017,.003,.02,.04,.06,.08,.086,.089]
  for(let layer=0;layer<3;layer++){
    const h=layer*.012
    const point=(i:number,j:number):V=>{
      const z=j*.025-.15
      const x=seams[i]-.0036*layer+.002*Math.sin(24*z+layer)
      const rise=.002*Math.sin(x*98+1.3*layer+z*13)+.001*Math.sin(z*57+x*71)
      const trim=(i===0||i===seams.length-1 ? .003:0)+(j===0||j===12 ? .004:0)
      return [x,h+.012+rise-trim,z+.006*layer+.004*Math.sin(48*x+layer)]
    }
    const flip=(p:V):V=>[p[0],layer?p[1]-.013:0,p[2]]
    const col=[0x77322c,0x923933,0xa8473a][layer]
    for(let i=0;i<seams.length-1;i++)for(let j=0;j<12;j++){
      const a=point(i,j+1),b=point(i+1,j+1),c=point(i+1,j),d=point(i,j)
      const dye=i===2||i===5?0xe5be89:col
      if(layer===2||i===0||i===seams.length-2||j===0||j===11)g.panel(a,b,c,d,dye,k.twill)
      if(!j)g.panel(flip(c),flip(d),d,c,dye,k.twill)
      if(j===11)g.panel(flip(a),flip(b),b,a,dye,k.twill)
      if(!i)g.panel(flip(d),flip(a),a,d,col,k.twill)
      if(i===seams.length-2)g.panel(flip(b),flip(c),c,b,col,k.twill)
    }
    // The long folded edge doubles back on itself.
    if(layer<2) {
      const points=Array.from({length:13},(_,j)=>point(layer===0?seams.length-1:0,j))
      cable(g,points,.0064,col,k.twill,8)
    }
  }
}

// Countertop electric griddle under the western filter. The supply runs
// up the fixed leg from a floor box, clear of the crawl through the middle.
function griddle(g:Joinery) {
  g.place(-.762,1.1,-.02,Math.PI/2,()=>{
    for(const t of both)for(const s of both)
      g.rod([t*.384,0,s*.256],[t*.384,.032,s*.256],.026,coal,k.rubber,8)
    rounded(g,0,.094,0,.898,.124,.682,.021,0x918e83,k.stainless,.005)
    g.box(0,.142,0,.904,.014,.687,0x5e5a51,k.enamel)
    g.box(0,.163,-.016,.888,.026,.641,0x5d554a,k.steel,47)
    g.detail(29,()=>g.panel([-.444,.176,.3045],[.444,.176,.3045],[.444,.176,-.3365],
      [-.444,.176,-.3365],0x695f53,k.steel,undefined,[-1,0,-2,0,-2,1,-1,1]))
    g.box(0,.237,-.333,.897,.146,.016,alloy,k.stainless)
    g.box(0,.311,-.335,.903,.012,.026,alloy,k.stainless)
    for(const t of both){
      const x=t*.44
      g.box(x,.2,-.007,.014,.083,.651,alloy,k.stainless)
      g.rod([x,.243,-.334],[x,.243,.326],.009,alloy,k.stainless,9,.009,true)
      // Two independently switched thermostats, capped lamps and stops.
      const u=t*.22
      g.rod([u,.091,.34],[u,.091,.348],.047,ink,k.rubber,24,.048,true)
      g.rod([u,.091,.348],[u,.091,.379],.031,coal,k.rubber,18,.029,true)
      g.box(u,.107,.38,.005,.027,.003,bone,k.paint)
      g.rod([u-.069,.093,.341],[u-.069,.093,.348],.01,ruby,k.vitreous,10,.009,true)
      for(let j=-3;j<=3;++j)g.front(u+.041*Math.sin(.5*j),.092+.041*Math.cos(.5*j),.3488,.0029,.004,bone,k.paint)
      for(let j=0;j<8;++j)g.wall(x+t*.01,.084,-.196+j*.036,.012,.059,t*Math.PI/2,ink,k.steel)
    }
    g.box(0,.167,.32075,.867,.018,.0325,ink,k.steel)
    g.box(0,.167,.339,.904,.023,.009,alloy,k.stainless)
    g.box(0,.083,.346,.17,.064,.015,0x645e53,k.steel)
    g.box(0,.088,.362,.107,.013,.019,coal,k.rubber)
  })
  // Inside the trestle, just clear of the rear levelling foot.
  g.box(-1.178,.071,-.415,.127,.142,.158,0x64605a,k.enamel,31)
  cable(g,[[-1.116,.072,-.445],[-1.081,.093,-.466],[-1.097,.216,-.514],
    [-1.106,.933,-.521],[-1.107,1.014,-.52]],.012,coal,k.rubber,8)
  for(const y of [.265,.731])g.box(-1.106,y,-.518,.045,.014,.039,alloy,k.steel)
  // Ribbed strain relief at the deck, flexible lead into the rear gland.
  g.lathe(-1.12,-.521,[[1.10,.029],[1.105,.029],[1.108,.026],[1.109,.016],
    [1.114,.016],[1.117,.013],[1.123,.012],[1.123,.009]],coal,k.rubber,16)
  cable(g,[[-1.12,1.119,-.521],[-1.12,1.142,-.521],[-1.12,1.16,-.512],
    [-1.124,1.176,-.489],[-1.133,1.184,-.457],[-1.148,1.185,-.389],
    [-1.149,1.184,-.351],[-1.144,1.183,-.327],[-1.132,1.183,-.312],
    [-1.118,1.183,-.308]],.009,coal,k.rubber,10)
  g.rod([-1.119,1.183,-.308],[-1.101,1.183,-.308],.016,ink,k.rubber,14,.021,true)
}

export function prep(g:Joinery) {
  griddle(g)
  pans(g)
  g.detail(67,()=>rounded(g,.018,1.117,-.045,.599,.034,.72,.021,0xb2936a,k.wood,.003))
  g.place(-.06,1.134,-.051,Math.PI-.48,()=>turner(g))
  g.place(.189,1.134,-.109,-.15,()=>towel(g))
}
