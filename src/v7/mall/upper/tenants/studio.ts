import { k, cos, sin, PI, TAU, type V } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { type Fit, line, sides, counter, brass, black, belt, steel, grey, bronze, walnut } from '../../shops/millwork.ts'
import { turned } from '../barrel.ts'
import { mains, outlet } from '../../shops/outlets.ts'
import { frame, marquee, print, round, sheet, till } from './fixtures.ts'
import { gownParts, silk } from './couture.ts'
import { placed } from '../assembly.ts'
import { alterations } from './wardrobe.ts'
import { rounded } from '../../concourse/hardware.ts'

const stageX=24.478, stageZ=4.253
const mount=0x48443f, linen=0x9e8981

function* curtain(f:Fit) {
  const {g}=f
  const height=3.244
  f.solid('cloth',24.39,6.489,5.656,.394,3.36)
  for(const t of sides)f.solid('tie',24.39+t*2.48,6.194,.694,.204,2.4)
  function* panels(){
    g.rod([-2.917,height,0],[2.917,height,0],.034,brass,k.brass,10,.034,true,true)
    g.box(0,3.336,.064,5.669,.042,.392,walnut,k.wood)
    g.box(0,3.351,.259,5.69,.061,.054,bronze,k.brass)
    for(const x of [-2.731,-.916,.916,2.731]) {
      g.box(x,3.286,-.186,.064,.076,.421,bronze,k.steel)
      g.rod([x,3.116,-.4],[x,3.297,-.129],.014,brass,k.brass,7)
    }
    for(const s of sides) {
      g.box(2.715*s,height,-.391,.132,.248,.034,bronze,k.brass)
      g.rod([2.715*s,height,-.392],[2.715*s,height,.012],.025,brass,k.brass,8)
      g.rod([2.715*s,height-.099,-.375],[2.715*s,height,-.12],.017,bronze,k.brass,7)
    }
    // Uneven gathers along the heading tape. Each sixth sample is
    // pinned to a hook. Surplus cloth falls in wider, softer folds.
    const heading=(n:number)=>(n-14)*5.58/28+
      sin(PI*n/28)*(.032*sin(1.19*n+.52)+.014*sin(2.16*n)+.021*sin(.57*n))
    for (let i=0;i<29;i++) {
      const x=heading(i)
      g.box(x,3.177,0,.033,.168,.018,0x9a7160,k.twill)
      g.rod([x,3.245,.041],[x,3.245,-.041],.012,brass,k.brass,8,.012,true)
    }
    // Each pair of pinches opens into one heavy roll. Some of the
    // tighter returns survive almost to the floor after drawing the set.
    const levels=[0,.028,.036,.09,.203,.35,.504,.65,.774,.867,.928,.969,1]
    const at=(i:number,j:number):V=>{
      const n=i/6,t=levels[j],drop=1-t
      const open=1-t**5,free=sin(PI*n/28)
      const lean=.076*sin(.77*n+1.12*t)+.032*cos(1.28*n-1.14*t)+.029*drop**6*cos(.92*n)
      const x=heading(n)*(1-open)+open*((n-14)*5.58/28+free*lean)
      const a=PI*n+open*(.44*sin(1.54*n+.87*t)+.34*cos(.83*n-2.1*t))
      const crease=.023+.018*cos(1.35*n-1.32*t)+.009*sin(.66*n+2*t)
      const roll=(.080+.016*cos(.82*n)+.011*sin(1.6*n-1.24*t))*sin(a)
      const bow=.018*sin(.68*n+1.62*t)+.013*cos(1.71*n-1.81*t)
      const pinch=(1-open)*(.052+.038*open)*sin(TAU*n)
      const z=pinch+open*(roll+crease*sin(2*a+.72+.8*sin(n+1.9*t))+bow)
      const hem=.012+.006*cos(1.24*n)+.004*sin(a)
      return [x,3.106*t+hem*drop-.017*(1-open)*sin(PI*n)**2,z]
    }
    yield
    silk(g,168,12,at,linen)
    silk(g,168,1,(i,j)=>{
      // Stitch the facing along two complete rows of the linen.
      const q=at(i,j+1)
      q[2]+=.003
      return q
    },0x9a796e)
    yield
    // Three swags, drawn down by their own weight between the pickups.
    // The lower rolls follow the scallop and close up at the corners.
    silk(g,144,7,(i,j)=>{
      const t=i/144,u=1-j/7,a=t*TAU
      const span=i<46?i/46:i<98?(i-46)/52:(i-98)/46
      const slack=4*span*(1-span)
      const sag=slack*(.217+.031*cos(3*a+.74)+.033*sin(a))
      const pinch=sin(a*25+.81*sin(4*a)+.6*u*sin(a*8))
      const roll=sin(2.16*TAU*u+.52*sin(3*a+.9)*u)
      const z=.239+.042*slack*roll+.028*(1-.76*slack)*(1-(1-u)**4)*pinch
      return [-2.809+5.618*t,3.34-u*(.318+sag+.005*pinch),z]
    },0x75393d)
    for(const s of sides) {
      const waist=.394+s*.009
      // Anchor three existing rows at the braid and let the wings
      // fall free beneath it. The upper edge tucks behind the valance.
      const row=(j:number)=>j<6?(waist-.018)*j/6:
        j<=8?waist+(j-7)*.018:1-(1-waist-.018)*(17-j)/9
      const path=(i:number,j:number):V=>{
        const t=row(j),u=s>0?1-i/35:i/35
        const high=t>waist,d=Math.max(0,Math.abs(t-waist)-.018)/((high?1-waist:waist)-.018)
        const loose=1-Math.exp(-10*d*d)
        const fan=1-(1-d)**(high?2.16-.3*s:3.1+.49*s)
        const w=.207+fan*(high ? .98+.061*s : .38-.04*s)
        const a=TAU*(4.1*u+.11*sin(u*9+1.9*s)+.13*d*cos(u*12-2*t))
        const pleat=.8*cos(a)+.2*cos(2*a+.63*s)
        const inset=.055*(1-loose)+u*w+.022*loose*sin(PI*u)*cos(9*u+s)
        // As the braid draws forward, keep the inner return close to
        // the linen. Let the tie bridge the furrows with one round face.
        const tuck=Math.min(1,Math.max(0,(t-.63)/.16,(inset-.43)/.18))
        const tied=.266+.037*sin(PI*u)+.002*pleat
        const z=tied+(.219+.075*pleat-tied)*loose-(.075+.032*pleat)*tuck
        const hem=.012+.008*cos(18*u+s)+.012*u*u
        return [s*(2.795-inset),3.322*t+hem*(1-t)+s*.037*(u-.5)*(1-loose),z]
      }
      silk(g,35,17,path,0x804346,false,k.garment,true)
      silk(g,35,2,(i,j)=>{
        const p=path(i,6+j)
        p[2]+=.006
        return p
      },brass,false,k.twill)
      const p=path(16,7)
      line(g,[p,[p[0],p[1],p[2]+.052],[p[0]-.047*s,.996,p[2]+.055]],.011,brass,k.twill)
      g.lathe(p[0]-.047*s,p[2]+.055,[[.817,.04],[.883,.026],[.948,.011],[.979,.024],[.998,.011]],brass,k.twill,9)
    }
  }
  yield* placed(panels(),draw=>g.place(24.39,0,6.495,PI,draw))
}

function* pod(f:Fit,s:Survey) {
  const {g}=f
  const dais=(draw:()=>void)=>g.place(stageX,0,stageZ,PI,draw)
  dais(()=>{
    round(f,s,'dais',0,0,1.471,.294)
    round(f,s,'gown',0,0,.31,1.931,.294)
    g.lathe(0,0,[[0,1.389],[.043,1.389],[.045,1.466],[.188,1.466],[.195,1.468],[.2,1.468],[.207,1.471],[.222,1.466],[.222,.0001]],0xa68a66,k.wood,60)
    g.lathe(0,0,[[.166,1.47],[.192,1.47],[.193,1.469]],brass,k.brass,60)
    // The turned surface is lit per vertex. Sample across the hem and
    // the longer train so their shadow ends before the edge of the dais.
    const top=[1.358,1.22,1.13,1.04,.96,.89,.83,.77,.71,.65,.59,.48,.235,0]
    g.lathe(0,0,[[.222,1.369],[.276,1.376],[.291,1.363],...top.map(r=>[.294,r])],0x9c7067,k.cloth,60)
    // The floor stand bolts through the pile. Let the low folds of the
    // petticoat brush it without clipping the upholstery.
    g.rod([0,.294,0],[0,.318,0],.235,mount,k.steel,16,.219,true)
    g.rod([0,.318,0],[0,1.32,0],.02,brass,k.brass,8)
  })
  yield
  yield* placed(gownParts(g),draw=>dais(()=>g.place(0,.289,0,0,draw)))
}

function stand(f:Fit,id:string,h:number,r:number) {
  const {g}=f
  f.solid(id,0,0,.106,.106,h)
  g.rod([0,h*.75,0],[0,h+.112,0],.027,steel,k.stainless,10)
  g.rod([0,.481,0],[0,h*.75,0],.038,black,k.enamel,10)
  for(const y of [.555,h*.748,h]) {
    g.rod([0,y-.02,0],[0,y+.021,0],.046,mount,k.steel,9,.046,true)
    g.rod([0,y,.041],[0,y,.085],.009,steel,k.steel,6)
    g.rod([0,y,.076],[0,y,.095],.023,belt,k.rubber,10,.023,true)
  }
  for(let j=0;j<3;j++)g.place(0,0,0,PI*.5+j*TAU/3,()=>{
    const v=h*.819
    for(let u=0;u<3;u++){
      const at=(a:number):V=>[0,.027+(v-.027)*a,r*(1-a)]
      const p=at(u/3),q=at((u+1)/3)
      g.rod(p,q,.014+u*.004,belt,k.enamel,8)
      g.rod(p,at((u+.091)/3),.019+u*.004,u?steel:black,u?k.steel:k.rubber,8)
      // Narrow AABBs keep the slots behind the splayed legs walkable.
      f.solid(id+'-brace',0,(p[2]+q[2])*.5,.046,r/3+.025,q[1]+.018,p[1]-.016)
    }
    g.rod([0,0,r],[0,.037,r],.027,black,k.rubber,8,.024,true)
    g.rod([0,.555,0],[0,.027+(v-.027)*.44,r*.56],.009,steel,k.steel,6)
    g.box(0,v,.042,.057,.101,.043,mount,k.enamel)
  })
  g.rod([0,h*.819-.026,0],[0,h*.819+.027,0],.054,mount,k.steel,12,.054,true)
}

function softbox(f:Fit,side:number) {
  const {g}=f
  const x=stageX+side*2.18,z=2.189
  g.place(x,0,z,-side*.625,()=>{
    stand(f,'stand',1.542,.424)
    f.solid('flash-head',0,-.094,.734,.797,2.604,1.619)
    // Eight fabric panels are held away from the tube by the same
    // metal ferrule, leaving an octagonal rim on the white silk.
    const rim:V[]=[[-.302,-.461,.148],[.302,-.461,.148],[.358,-.411,.148],[.358,.411,.148],[.302,.461,.148],[-.302,.461,.148],[-.358,.411,.148],[-.358,-.411,.148]]
    g.place(0,2.112,0,0,()=>{
      const heel=([x,y]:V):V=>[x*.23,y*.19,-.218]
      const lip=([x,y]:V):V=>[x,y,.294]
      const lining=([x,y,z]:V):V=>[x*.993,y*.993,z]
      const tint=side>0?0xffecd7:0xcbdfff
      for(let i=0;i<8;i++){
        const p=rim[i],q=rim[(i+1)%8]
        g.panel(heel(p),heel(q),q,p,black,k.cloth)
        g.panel(p,q,[0,0,.142],[0,0,.142],tint,k.bulb,undefined,undefined,side>0?1.74:1.02)
        // A turned black skirt flags light off the side walls. Both
        // faces remain visible when walking behind the modelling lamp.
        g.panel(p,q,lip(q),lip(p),black,k.cloth)
        g.panel(lining(q),lining(p),lining(lip(p)),lining(lip(q)),belt,k.cloth)
        g.rod(lip(p),lip(q),.009,belt,k.rubber,6)
        g.rod(p,q,.005,grey,k.cloth,6)
        g.rod(heel(p),p,.004,grey,k.cloth,5)
      }
      g.rod([0,0,-.217],[0,0,-.401],.118,belt,k.rubber,14,.108,true)
      g.box(0,0,-.422,.183,.159,.077,grey,k.enamel)
      g.place(0,0,-.461,PI,()=>{
        print(g,'flash',0,.03,.002,.142,.046,156,52)
        for(const t of sides)g.rod([t*.057,-.033,0],[t*.057,-.033,.024],.021,black,k.rubber,9,.021,true)
        g.front(0,-.034,.002,.035,.016,side>0?0xcee400:0xba4422,k.bulb)
      })
      g.lamp(0,-.052,.257,tint,side>0?2.49:1.19,.289,0)
    })
    g.rod([0,1.622,0],[0,1.622,-.291],.016,black,k.steel)
    g.rod([0,1.622,-.291],[0,2.088,-.291],.026,belt,k.enamel)
    g.rod([0,2.055,-.461],[0,2.055,-.491],.012,black,k.rubber,9,.007,true)
    g.rod([0,.781,0],[0,.798,0],.047,black,k.rubber,12,.047,true,true)
    g.box(.016,.79,-.045,.021,.017,.013,black,k.rubber)
  })
  const X=side>0?27.55:21.25
  const flex=(u:number,y:number,v:number):V=>[x+cos(.625)*u-side*sin(.625)*v,y,z+side*sin(.625)*u+cos(.625)*v]
  // Hang the lead below the yoke, catch it against the mast and let the
  // remainder lie on the carpet up to the plug's right-angle relief.
  const path:V[]=[flex(0,2.055,-.491),flex(0,2.055,-.537),flex(0,2.004,-.564),
    flex(0,1.698,-.556),flex(.004,1.456,-.517),flex(.015,1.25,-.418),flex(.019,1.081,-.247),
    flex(.016,.985,-.043),flex(.016,.794,-.043),flex(.016,.428,-.043),flex(.016,.091,-.052),
    flex(.013,.004,-.124),flex(0,.004,-.242),[x+side*.321,.004,1.719],[x+side*.537,.004,1.727],
    [X-.15*side,.004,1.998],[X-.032*side,.004,2.25]]
  g.place(X,.341,2.25,-PI*.5*side,()=>{
    const [end]=outlet(g,0,0,0)
    path.push(g.here(...end))
  })
  mains(g,path)
}

function objective(g:Fit['g']) {
  // Recessed front element, retaining ring and focus collar, concentric
  // with the bellows. The glass is a 162 mm spherical cap. Its normals
  // follow the curvature so a softbox sweeps across it when walking by.
  const label=g.card('t2:objective',256,256)
  const radius=.061, curves=.162, n=32
  turned(g,n,[
    [.188,.091],[.201,.091,grey,k.steel],[.201,.084,grey,k.steel],
    [.232,.084,black,k.enamel],[.232,.086,steel,k.steel],
    [.241,.086,steel,k.steel],[.242,.081,grey,k.steel],
    [.264,.081,belt,k.enamel],[.266,.086,black,k.enamel],
    [.284,.086,black,k.enamel],[.286,.084,grey,k.steel],
    [.286,.064,0xffffff,k.print],[.282,.062,black,k.enamel],
    [.274,.062,black,k.rubber],[.274,radius,grey,k.steel]
  ],label)
  const at=(r:number,a:number)=>{
    const x=cos(a)*r,y=sin(a)*r,z=Math.sqrt(curves*curves-r*r)
    const p:V=[x,y,.274+z-Math.sqrt(curves*curves-radius*radius)]
    const normal:V=[x/curves,y/curves,z/curves]
    // Negative U identifies a coated element, in units of clear radius.
    return {p,normal,uv:[-2+x/radius,y/radius]}
  }
  for(let j=0;j<n;j++) {
    const a=j*TAU/n,b=(j+1)*TAU/n
    for(let i=4;i>0;i--){
      const r=radius*i/4,u=radius*(i-1)/4
      const ring=[at(r,a),at(r,b),at(u,b),at(u,a)]
      g.panel(ring[0].p,ring[1].p,ring[2].p,ring[3].p,0x294042,k.mirror,
        ring.map(v=>v.normal),ring.flatMap(v=>v.uv))
    }
  }
  for(let j=0;j<32;j++){
    const a=j*TAU/32,x=.084*sin(a),y=.084*cos(a)
    g.rod([x,y,.206],[x,y,.227],.0024,belt,k.rubber,4)
  }
}

function camera(f:Fit){
  const {g}=f
  g.place(stageX,0,-.213,0,()=>{
    stand(f,'tripod',1.194,.529)
    g.rod([0,1.196,0],[0,1.285,0],.058,black,k.rubber,24,.058,true,true)
    rounded(g,0,1.286,0,.184,.039,.181,.017,mount,k.enamel,.003)
    f.solid('camera',0,.071,.421,.447,1.64,1.28)
    g.place(0,1.443,0,0,()=>{
      rounded(g,0,-.009,-.031,.331,.266,.188,.014,black,k.rubber,.005)
      rounded(g,0,0,-.123,.347,.259,.074,.012,mount,k.enamel,.004)
      rounded(g,0,.124,-.122,.348,.008,.075,.009,grey,k.steel,.0015)
      g.box(0,-.008,.073,.312,.209,.061,mount,k.enamel)
      for (const s of sides) {
        g.box(s*.164,.001,-.051,.021,.252,.173,belt,k.rubber)
        g.place(0,.052,-.066,PI*.5*s,()=>turned(g,24,[
          [.168,.048],[.209,.048,belt,k.rubber],[.212,.045,mount,k.enamel],
          [.212,.025,mount,k.enamel],[.215,.023,steel,k.steel],[.215,0,steel,k.steel]
        ]))
        g.place(0,-.057,-.078,PI*.5*s,()=>turned(g,14,[
          [.161,.019],[.191,.018,steel,k.steel],[.191,0,steel,k.steel]
        ]))
        g.wall(.2155*s,.052,-.066,.027,.0026,PI*.5*s,black,k.rubber)
        for(let j=0;j<24;j++){
          const a=TAU*j/24,y=.052+.048*sin(a),z=-.066+.048*cos(a)
          g.rod([s*.18,y,z],[s*.206,y,z],.0014,j%6?black:grey,k.enamel,4)
        }
      }
      // Bellows, machined lens rings, retaining screws and blue-coated
      // meniscus in front of a stopped-down aperture.
      for(let j=0;j<8;j++)g.box(0,0,.111+j*.009,.212-(j%2)*.019,.199-(j%2)*.018,.009,black,k.rubber,15)
      g.box(0,0,.18,.224,.216,.017,grey,k.steel)
      for(const u of sides)for(const v of sides)
        g.rod([u*.094,v*.088,.189],[u*.094,v*.088,.193],.006,steel,k.steel,6,.006,true)
      objective(g)
      g.place(0,0,-.161,PI,()=>{
        g.box(0,-.011,0,.216,.185,.021,black,k.rubber)
        g.box(0,.017,.014,.154,.098,.014,grey,k.steel)
        print(g,'film',0,.017,.022,.138,.085,132,82)
        print(g,'back',0,-.078,.012,.164,.029,166,30)
        for(const s of sides)g.box(.15*s,0,.017,.021,.171,.032,steel,k.steel)
        g.box(0,.133,-.082,.181,.072,.201,belt,k.enamel)
        g.box(0,.175,-.063,.188,.014,.177,black,k.rubber)
        g.place(0,.116,0,0,()=>turned(g,24,[
          [.006,.052],[.053,.061,black,k.rubber],[.059,.058,belt,k.rubber],
          [.059,.041,belt,k.rubber],[.061,.037,0x183a45,k.mirror],[.061,0,0x183a45,k.mirror]
        ]))
        for(const s of sides)for(const t of sides){
          const x=s*.094,y=-.012+t*.079
          g.rod([x,y,.01],[x,y,.013],.0048,steel,k.steel,8,.005,true)
          g.front(x,y,.0134,.006,.001,black,k.rubber)
        }
      })
      line(g,[[-.088,-.14,0],[-.188,-.201,-.163],[-.198,-.222,-.295]],.012,steel,k.steel)
      g.rod([-.198,-.222,-.295],[-.216,-.254,-.418],.024,black,k.rubber,26,.036,true,true)
      g.rod([-.216,-.254,-.418],[-.217,-.256,-.426],.036,belt,k.rubber,26,.031,true,true)
      g.rod([-.217,-.256,-.426],[-.217,-.257,-.43],.031,black,k.rubber,26,.021,true,true)
      // Locking shutter release on the body, flexible sheath and the
      // plunger clipped into the pan head just under the camera.
      g.place(0,-.041,.022,PI*.5,()=>turned(g,10,[
        [.17,.013],[.187,.013,brass,k.brass],[.188,.008,steel,k.steel],
        [.198,.006,belt,k.rubber],[.198,.0036,belt,k.rubber]
      ]))
      mains(g,[[.197,-.041,.022],[.239,-.044,.081],[.247,-.23,.124],
        [.222,-.459,.053],[.163,-.49,-.012],[.087,-.298,-.035],[.045,-.252,.012]])
    })
  })
}

function proofs(f:Fit){
  const {g}=f
  counter(f,24.017,-5.805,3.519,.909,.96,0x826044,brass,0xc6ad8f)
  till(f,22.82,.96,-5.804)
  g.place(24.934,.96,-5.937,0,()=>{
    f.solid('viewer',0,0,1.134,.46,.253)
    g.box(0,.038,0,1.106,.076,.421,belt,k.rubber,15)
    g.box(0,.128,0,1.14,.133,.441,0xbaad96,k.enamel)
    g.box(0,.201,0,1.127,.028,.443,grey,k.steel)
    g.box(0,.22,0,1.119,.016,.429,steel,k.stainless)
    g.flat(-.535,.535,-.194,.194,.229,0xffefc5,k.bulb,false,1.48)
    for(let j=0;j<4;j++) {
      const x=(j-1.5)*.246
      g.place(x,0,0,(j===3?.082:-.018),()=>{
        g.box(0,.232,0,.218,.004,.302,belt,k.rubber,15)
        sheet(g,'proof'+j,0,.235,0,.214,.298,142,198,.91)
      })
    }
    for(let j=0;j<12;j++)g.front(-.442+j*.026,.122,.222,.011,.059,belt,k.rubber)
    print(g,'viewer',.311,.129,.222,.192,.044,160,38)
    g.box(.475,.126,.224,.042,.069,.017,belt,k.rubber)
    g.front(.475,.112,.233,.023,.024,0xff4820,k.bulb)
    g.lamp(0,.32,0,0xffefd5,.077,.171,0)
  })
  for(let j=0;j<3;j++){
    g.place(23.625-.008*j,.96+.061*j,-5.7,.21-.078*j,()=>{
      g.box(0,.031,0,.418,.059,.355,0xb4a687,k.cloth)
      g.box(0,.058,0,.427,.006,.362,j===2?0x5d4746:0x6f5946,k.vinyl)
      g.box(-.202,.031,0,.033,.062,.359,bronze,k.vinyl)
      sheet(g,'album',0,.062,0,.286,.164,220,126)
    })
  }
  for(let j=0;j<3;j++)g.place(24.272+(j-1)*1.255,1.969,-6.9,0,()=>{
    frame(g,'portrait'+j,.841,1.194,232,328,walnut)
    g.box(0,.758,.021,.122,.119,.043,brass,k.brass,61)
    g.rod([0,.758,.032],[0,.749,.264],.012,brass,k.brass,7)
    g.box(0,.738,.263,.39,.059,.075,bronze,k.brass)
    g.flat(-.168,.168,.239,.284,.707,0xffedca,k.bulb,true,1.34)
    g.lamp(0,.701,.262,0xffdbb9,.069,.083,1)
  })
}

export function* studio(f:Fit,s:Survey) {
  const {g}=f
  g.place(21.05,2.926,4.95,-PI/2,()=>marquee(g,'studio',2.615,.697,516,136,0x5f3940))
  yield* curtain(f)
  yield
  yield* pod(f,s)
  yield
  for(const side of sides){softbox(f,side);yield}
  camera(f)
  yield
  proofs(f)
  yield
  alterations(f)
  yield
}
