import { k, PI, TAU, type V, type Joinery, sin, cos, unit } from '../../../../galleria/kit.ts'
import { cable } from '../../concourse/hardware.ts'
import { smoothPanels } from '../../shops/department.ts'
import { type Fit, sides, brass, black, buff, belt, chalk, steel, grey, sea } from '../../shops/millwork.ts'
import { stud } from './dining-booth.ts'
import { print } from './fixtures.ts'

const inox=0xb2b1a9, wine=0x813128, bronzeCoat=0x8b6241, coldMetal=0x949586

// One drawn sheet from the wall of the pan over its rolled lip. The
// removable cover bears on the horizontal return all the way around.
function hotelPan(g:Joinery,open:boolean) {
  const x=.142,z=.204
  const section=[
    [.042,.121,grey],[.042,.15,grey],[.046,.154,steel],[.046,.159,inox],
    [.043,.162,inox],[.039,.162,steel],
    ...(open?[[.032,.152,grey],[.032,.131,grey]]:
      [[.038,.164,0x514a41],[.038,.167,steel],[.032,.174,inox],[.018,.193,steel],[.011,.195,inox]])
  ]
  const corners=[[x,z],[x,-z],[-x,-z],[-x,z]]
  const ring=(r:number,y:number)=>corners.flatMap(([u,v],i)=>
    Array.from({length:5},(_,j):V=>{
      const a=(i+j/4)*PI/2
      return [u+r*sin(a),y,v+r*cos(a)]
    }))
  let edge=ring(section[0][0],section[0][1])
  for(const [r,y,colour] of section.slice(1)){
    const next=ring(r,y)
    for(let i=0;i<edge.length;i++){
      const j=(i+1)%edge.length
      g.panel(edge[i],edge[j],next[j],next[i],colour,k.stainless)
    }
    edge=next
  }
  const [r,y]=section[section.length-1],colour=open?0x625d55:0xa3a098
  g.flat(-x,x,-z-r,z+r,y,colour,k.stainless)
  for(const s of sides)g.flat(s*x-r*(s<0?1:0),s*x+r*(s>0?1:0),-z,z,y,colour,k.stainless)
  corners.forEach(([u,v],i)=>{
    for(const j of [i*5,i*5+2])g.panel([u,y,v],edge[j],edge[j+1],edge[j+2],colour,k.stainless)
  })
  if(open){
    g.place(.008,y,.003,.345,()=>{
      for(const s of sides){
        cable(g,[[0,.024,-.163],[s*.022,.018,-.062],[s*.031,.019,.057],[s*.045,.007,.15]],
          .006,steel,k.stainless,6)
        g.rod([s*.032,.019,.067],[s*.04,.01,.126],.009,grey,k.steel,7,.015)
        g.box(.043*s,.004,.151,.029,.008,.062,inox,k.stainless,31)
        for(const i of [-1,0,1])g.flat(.043*s+i*.007-.0015,.043*s+i*.007+.0015,.136,.171,.0087,grey,k.steel)
      }
      g.lathe(0,-.163,[[0,.013],[.032,.013],[.033,.017],[.038,.017],[.04,0]],brass,k.brass,12)
      g.flat(-.008,.008,-.165,-.161,.0406,belt,k.steel)
    })
  }else{
    cable(g,[[-.061,y,0],[-.054,.22,0],[-.042,.23,0],[.042,.23,0],[.054,.22,0],[.061,y,0]],
      .006,inox,k.stainless,7)
    g.rod([-.043,.23,0],[.043,.23,0],.01,black,k.rubber,8,.01,true)
    for(const s of sides)g.box(s*.061,y+.002,0,.035,.005,.028,steel,k.stainless,31)
  }
}

// The attendant serves from the open back. One of the four hotel pans
// was taken out to wash. Its recess still holds the hinged serving tongs.
export function warmer(f:Fit){
  const {g}=f
  f.solid('heat-well',.615,.021,1.719,.655,1.082,.96)
  f.solid('case',.615,.021,1.719,.655,1.496,1.082,true)
  f.solid('case-hood',.615,.021,1.719,.655,1.602,1.496)
  g.place(.615,.96,.021,0,()=>{
    g.box(0,.061,0,1.719,.122,.655,steel,k.stainless)
    // The switch plate occupies a cut-out in the enamel fascia. No light
    // sample behind the plate can bleed into the exposed strips above it.
    g.box(0,.584,0,1.714,.096,.654,wine,k.enamel,46)
    g.detail(120,()=>{
      g.front(-.83,.582,.327,.054,.092,wine,k.enamel)
      g.front(-.63,.544,.327,.346,.016,wine,k.enamel)
      g.front(-.63,.623,.327,.346,.01,wine,k.enamel)
      g.front(-.63,.585,.335,.346,.066,belt,k.rubber)
    })
    // The right strip carries the vent slots. Keep the irradiance sample
    // offset beyond their 1 mm face relief.
    g.detail(52,()=>g.front(.2,.582,.327,1.314,.092,wine,k.enamel))
    g.box(0,.635,0,1.721,.014,.661,brass,k.brass)
    for(const s of sides){
      for(const v of sides)g.box(s*.831,.323,v*.306,.044,.483,.031,steel,k.stainless)
      g.wall(s*.829,.329,0,.609,.456,s*PI/2,0xbbc3be,k.glass)
      g.box(.809*s,.515,0,.032,.055,.559,grey,k.steel)
      g.box(0,.531,.254*s,1.62,.021,.058,bronzeCoat,k.brass)
      g.rod([-.815,.494,s*.138],[.815,.494,s*.138],.015,0xffd295,k.bulb,8)
    }
    g.panel([-.822,.101,.312],[.822,.101,.312],[.822,.557,.312],[-.822,.557,.312],
      0xb1cbc8,k.glass,undefined,[-1,0,-2,0,-2,1,-1,1])
    g.lamp(0,.467,.034,0xffcc8d,.231,.733,-2)
    for(let j=0;j<4;j++){
      const u=(j-1.5)*.397
      g.place(u,0,0,0,()=>hotelPan(g,j===2))
      print(g,'price'+(j%2),u,.064,.329,.189,.062,116,38)
    }
    g.box(-.63,.585,.331,.346,.066,.008,belt,k.rubber,60)
    for(const i of [-1,0,1]){
      const x=-.63+.098*i,y=.584
      // Chrome ferrule, insulating washer and coloured pilot lens.
      stud(g,x,y,.334,.34,.024,.021,steel,k.stainless,20)
      stud(g,x,y,.34,.343,.019,.018,black,k.rubber,20)
      stud(g,x,y,.343,.349,.016,.013,i?0x922713:0xff9638,i?k.resin:k.bulb,20)
      if(i)g.front(x-.004,y+.007,.3496,.009,.002,0xff9662,k.resin)
    }
    for(let i=0;i<22;i++)g.front(.126+i*.029,.584,.328,.011,.05,black,k.enamel)
  })
  // Countertop order rail and the staff copy of a paper ticket.
  for(const t of sides)g.box(-.412,.98,t*.194,.048,.04,.031,steel,k.stainless)
  g.rod([-.412,1.0,-.194],[-.412,1.0,.194],.013,steel,k.stainless,8)
  print(g,'price2',-1.063,.928,.456,.137,.044,116,38)
}

// The ice is banked against the wall of the tin. The last few strokes
// leave asymmetric grooves and a rolled ridge next to the scoop path.
function iceCream(g:Joinery,mint:boolean) {
  const angle=mint?.59:-.28
  const height=(x:number,z:number)=>{
    const a=(x*cos(angle)+z*sin(angle))/.144,b=(z*cos(angle)-x*sin(angle))/.144
    const groove=a+.21*b*b-.1*sin(3*b)
    const ripple=.005*sin(11*a+5*b)+.003*cos(9*b-3*a)
    return Math.min(.226,Math.max(.187,.21+ripple+.01*(a*a+b*b)
      -.021*Math.exp(-22*(groove+.24)**2-1.6*b*b)
      +.012*Math.exp(-53*(groove-.056)**2-1.7*b*b)
      -.016*Math.exp(-42*(groove-.46)**2-3*(b+.2)**2)))
  }
  const vertex=(x:number,z:number)=>{
    const p:V=[x,height(x,z),z],n=unit([height(x-.002,z)-height(x+.002,z),.004,
      height(x,z-.002)-height(x,z+.002)])
    return {p,n}
  }
  const n=24,centre=vertex(0,0),draw=smoothPanels(g,mint?0x9ac998:0xd79176,k.resin)
  let row=Array.from({length:n},()=>centre)
  for(let i=1;i<=7;i++){
    const r=.151*i/7
    const next=Array.from({length:n},(_,j)=>vertex(r*sin(TAU*j/n),r*cos(TAU*j/n)))
    for(let j=0;j<n;j++){
      const u=(j+1)%n,a=next[j],b=next[u],c=row[u],d=row[j]
      draw(a.p,b.p,c.p,d.p,[a.n,b.n,c.n,d.n])
    }
    row=next
  }
}

function iceTin(g:Joinery,j:number){
  if(j===1||j===2){
    g.lathe(0,0,[[.182,.163],[.224,.161],[.233,.158],[.235,.151],[.219,.146],[.187,.144]],steel,k.stainless,32)
    iceCream(g,j===1)
  }else{
    g.lathe(0,0,[[.182,.163],[.224,.161]],steel,k.stainless,32)
    g.lathe(0,0,[[.222,.164],[.233,.165],[.245,.161],[.251,.148],[.252,.123],[.248,.112],[.249,0]],0xc1cbc4,k.enamel,32)
    g.lathe(0,0,[[.222,.165],[.226,.166]],grey,k.steel,32)
    g.lathe(0,0,[[.248,.031],[.254,.029],[.26,.019],[.28,.03],[.29,.029],[.295,.019],[.295,0]],sea,k.resin,14)
    g.lathe(0,0,[[.2949,.007],[.296,0]],steel,k.stainless,10)
  }
}

// Curved laminated sneeze guard. The rear slot is open for scooping.
// Each cylindrical insert has a recessed well, rolled rim and removable lid.
export function freezer(f:Fit){
  const {g}=f
  f.solid('cold-well',-.588,.018,1.84,.715,1.142,.96)
  f.solid('cold-guard',-.588,.018,1.84,.715,1.532,1.142,true)
  g.place(-.588,.96,.018,0,()=>{
    g.box(0,.091,0,1.84,.182,.715,0xa9bcb0,k.enamel)
    g.box(0,.162,.352,1.838,.025,.028,steel,k.stainless)
    g.box(0,.021,.352,1.838,.028,.028,sea,k.enamel)
    g.box(0,.042,.355,1.838,.007,.012,brass,k.brass)
    // Rolled glass, R340, tangent to the upright apron and flat top.
    // Measure the UV along the sheet so the wipe marks keep their scale.
    const profile=[[.173,.341]],normals:V[]=[[0,0,1]]
    for(let i=0;i<=12;i++){
      const a=PI*i/24
      profile.push([.22+.34*sin(a),.001+.34*cos(a)])
      normals.push([0,sin(a),cos(a)])
    }
    profile.push([.56,-.214])
    normals.push([0,1,0])
    const length=[0]
    for(let j=1;j<profile.length;j++){
      const [y,z]=profile[j-1],[v,w]=profile[j]
      length.push(length[j-1]+Math.hypot(v-y,w-z))
    }
    const total=length[length.length-1]
    for(let j=1;j<profile.length;++j) {
      const [y,z]=profile[j-1],[v,w]=profile[j],a=normals[j-1],b=normals[j]
      const r0=length[j-1]/total,r1=length[j]/total
      g.panel([-.9,y,z],[.9,y,z],[.9,v,w],[-.9,v,w],0x8eafc5,k.glass,[a,a,b,b],
        [-3,r0,-4,r0,-4,r1,-3,r1])
    }
    for(const s of sides) {
      // One continuous roll-formed rail per side. Return around the lamp
      // housing into the deck so both ends seat inside the plinth.
      const rail=profile.slice(0,-1).map(([y,z]):V=>[s*.901,y,z])
      for(let j=0;j<=3;j++){
        const a=PI*j/6
        rail.push([s*.901,.526+.034*cos(a),-.18-.034*sin(a)])
      }
      rail.push([s*.901,.173,-.214])
      cable(g,rail,.0145,inox,k.stainless,7)
      for(let j=1;j<profile.length;j++){
        const x=s*.898,edge=(i:number):V=>[x,profile[i][0],profile[i][1]]
        const a=edge(s<0?j-1:j),b=edge(s<0?j:j-1)
        g.panel([x,.182,-.214],a,b,b,0xa4c1c7,k.glass)
        g.glass.ix.length-=3
      }
    }
    // The light bar seats on the inner shoulders of the tube. Keep the
    // small contact shadow at each end local to its mounting point.
    g.detail(54,()=>g.box(0,.544,-.188,1.782,.048,.109,sea,k.enamel))
    g.flat(-.867,.867,-.23,-.156,.519,0xe4faff,k.bulb,true,1.74)
    g.lamp(0,.503,-.183,0xd6faff,.185,.789,-2)
    for(let j=0;j<5;j++)g.place((j-2)*.345,0,-.014,0,()=>iceTin(g,j))
    for(const j of [-1,0,1])print(g,'price'+(4+j),j*.574,.099,.359,.193,.063,116,38)
  })
  // The sleeve dispenser and the scoop rinse pot sit beside the till.
  f.solid('sleeve',.512,.093,.222,.399,1.588,.96)
  g.place(.512,.96,.1,0,()=>{
    g.box(0,.032,0,.218,.064,.38,steel,k.stainless)
    for(const s of sides){
      const z=.092*s, h=s>0?.412:.574
      g.lathe(0,z,[[.064,.076],[.247,.074],[.251,.082],[.267,.082],[.268,.062]],sea,k.enamel,14)
      g.lathe(0,z,[[.259,.052],[h,.052],[h+.008,.045],[h+.009,0]],chalk,k.resin,12)
      for(let j=0;j<(s>0?6:13);j++)g.lathe(0,z,[[.269+.022*j,.054],[.274+.022*j,.054]],buff,k.resin,12)
    }
  })
  g.lathe(.806,-.184,[[.96,.068],[1.096,.068],[1.101,.063],[1.094,.059],[.969,.057]],inox,k.stainless,12)
  g.rod([.81,.975,-.201],[.777,1.21,-.166],.009,steel,k.stainless,8)
  g.rod([.792,1.106,-.18],[.777,1.21,-.166],.018,sea,k.rubber,8,.019,true)
  // Side-by-side undercounter compressor intake and washable filter frame.
  g.box(-.627,.388,.442,1.636,.383,.03,0x55706b,k.enamel)
  g.box(-.627,.388,.456,1.56,.318,.012,0x232927,k.steel)
  for(let j=0;j<8;j++)g.box(-.627,.246+.04*j,.463,1.537,.021,.023,steel,k.stainless,29)
  for(const s of sides)g.box(-.627+s*.505,.388,.471,.019,.304,.015,sea,k.enamel)
}

function syrup(g:Joinery,j:number){
  const colour=j<0?wine:j?0xbd9152:0x735444
  g.lathe(0,0,[[0,.063],[.012,.074],[.253,.074],[.274,.065],[.297,.029],[.323,.028]],colour,k.resin,14)
  // A paper band wrapping only the front half of the bottle.
  g.place(0,0,0,-1.11,()=>{
    g.lathe(0,0,[[.048,.075],[.219,.075]],buff,k.cloth,8,2.22)
    for(const y of [.059,.2])g.lathe(0,0,[[y,.076],[y+.009,.076]],colour,k.enamel,8,2.22)
  })
  g.place(0,0,0,-.72,()=>g.lathe(0,0,[[.119,.0765],[.171,.0765]],colour,k.enamel,6,1.44))
  for(const y of [.083,.097])g.front(0,y,.077,.044,.004,grey,k.paint)
  g.lathe(0,0,[[.314,.036],[.338,.036],[.343,.029],[.343,.012]],chalk,k.resin,12)
  const y=.372+.01*j
  g.rod([0,.342,0],[0,y,0],.0115,steel,k.stainless,8)
  g.box(0,y,-.003,.056,.02,.081,belt,k.resin)
  cable(g,[[0,y,.022],[0,y,.098],[0,y-.011,.116],[0,y-.036,.116]],.009,steel,k.stainless,7)
}

export function workShelf(f:Fit,ice:boolean){
  const {g}=f
  const colour=ice?sea:wine,light=ice?0xd6f4f1:0xffdeb2
  // Timber-backed enamel backsplash stops the drain board at the tile line.
  g.box(0,1.542,-.271,3.156,1.296,.029,ice?0x809594:0x998974,k.enamel,61)
  for(let i=-7;i<=7;++i)g.front(i*.201,1.542,-.255,.005,1.285,grey,k.steel)
  for(const y of [1.034,1.251,1.467,1.683])g.front(0,y,-.254,3.152,.004,grey,k.steel)
  for(const i of [-1,0,1]){
    const x=i*1.368
    g.box(x,1.796,-.242,.025,.337,.032,steel,k.stainless)
    g.rod([x,1.656,-.243],[x,1.866,-.014],.012,steel,k.stainless,6)
  }
  f.solid('work-shelf',0,-.116,3.06,.281,1.901,1.845)
  g.box(0,1.863,-.116,3.06,.035,.281,coldMetal,k.stainless)
  g.box(0,1.889,.022,3.064,.024,.03,colour,k.enamel)
  g.flat(-.814,.814,-.146,-.002,1.843,light,k.bulb,true,1.47)
  g.lamp(0,1.819,-.072,light,.409,.8,-2)
  if(ice){
    for(const j of [-1,0,1])g.place(-.802+j*.264,.894,-.076,.34-j*.22,()=>syrup(g,j))
  }else{
    for(const [i,x] of [.872,1.205].entries()){
      for(let j=0;j<5+i;j++){
        g.box(x,.912+j*.036,.003,.279,.036,.412,j%2?buff:0x92694a,k.cloth,31)
      }
    }
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.648,h=.18+.016*(j%2)
    if((j===2)===ice)continue
    g.box(x,1.881+h/2,-.123,.553,h,.226,j===1?buff:colour,k.enamel)
    g.box(x,1.875+h,-.123,.567,.019,.241,steel,k.stainless)
    g.front(x,1.889+h/2,-.008,.118,.044,chalk,k.cloth)
  }
}
