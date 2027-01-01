import { type Joinery, type V, k, random, TAU, plus, scale } from '../../../galleria/kit'
import { both, bronze, cable, rivet } from '../concourse/hardware'
import { carving, skin, oval, stitch } from './carving'
import { buttonPanel, contact, facingStrip, raisedSleeve } from './vestments'
import { buttons, nameplate } from './fasteners'

const ink=0x41514d, dark=0x2f3935, edge=0x9c8456

// Turn the two hubs and three tread lands as one section. Only the outer
// skin is needed, leaving room in the service mesh for the carved locks.
function wheel(g:Joinery,x:number,z:number){
  const profile=[
    [-.076,.019],[-.076,.076],[-.072,.092],[-.072,.122],[-.056,.131],
    [-.022,.131],[-.018,.127],[-.014,.131],[.014,.131],[.018,.127],
    [.022,.131],[.056,.131],[.072,.122],[.072,.092],[.076,.076],[.076,.019]
  ]
  const rings=profile.map(([dx,r])=>Array.from({length:18},(_,i):V=>{
    const a=TAU*(i+.5)/18
    return [x+dx,.132-r*Math.sin(a),z+r*Math.cos(a)]
  }))
  stitch(g,rings,0x292923,k.rubber,j=>{
    if(j<2||j>=13)return [0x777061,k.steel]
    if(j===4||j===7||j===10)return [0x3e382e,k.belt]
  })
}

export function cartFrame(g:Joinery) {
  // The wheelbase is taken from pressure.js. Folded kick plate, angle iron,
  // brakes, clevis forks and wheel nuts are visible at floor level.
  g.box(0,.286,0,1.045,.132,1.109,dark,k.enamel)
  g.box(0,.371,0,1.019,.052,1.077,0x5c4330,k.wood)
  for(const t of both) {
    g.place(0,.286,t*.551,t<0?Math.PI:0,()=>{
      g.box(0,0,0,1.059,.126,.036,0x3a4746,k.steel)
      for(const s of both){
        g.box(.476*s,0,.028,.079,.101,.015,bronze,k.brass)
        for(const h of [-.03,.03])rivet(g,s*.476,h,.036,.009)
        g.front(s*.315,-.034,.019,.198,.01,0x49443b,k.steel)
        g.front(s*.346,-.023,.019,.054,.004,0x816749,k.steel)
      }
    })
    for (const sign of both) {
      const x=t*.424,z=sign*.385
      wheel(g,x,z)
      for (const side of both){
        g.box(x+side*.081,.182,z,.013,.135,.087,0x776f5e,k.steel)
        g.rod([x+.075*side,.132,z],[x+.096*side,.132,z],.029,bronze,k.brass,6,.029,true)
      }
    }
  }
}

function grasp(g:Joinery,s:number,folded:boolean){
  const wood=0x987559, worn=0xb28a63
  // The dowel goes all the way through the fist. Each finger closes in
  // front of the stems. The thumb rests on the index and middle fingers.
  g.place(1.233*s,2.735,.421,0,()=>{
    skin(g,[[-.153,.059,.064,-.034,0,-.041*s],[-.095,.079,.078,-.019,0,-.019*s],
      [-.061,.103,.081,-.004],[-.026,.112,.077],[.042,.113,.083,.011],
      [.078,.098,.067,.014],[.097,.072,.044,.012],[.105,.003,.003,.011]],wood,k.wood,12)
    g.rod([-.048*s,-.155,.155],[.054*s,.127,.101],.021,0x645738,k.wood,9,.025,true,true)
    for(const t of [-.132,-.118,.106,.119]){
      const x=(t*.362+.008)*s,z=.125-t*.192
      g.rod([x,t,z],[x+s*.004,t+.01,z-.002],.029,0xa88559,k.cloth,8,.029,false,true)
    }
    for(let i=0;i<4;i++){
      const y=-.063+.042*i, x=s*(.008+.362*y), z=.125-.192*y
      const w=i===0?.0185:.021
      carving(g,[
        [.066*s,y-.004,.021,.028,w+.004],[.093*s,y,.05,.029,w+.004],
        [x+.076*s,y,z-.021,.024,w],[x+.064*s,y+.003,z+.023,.026,w+.001],
        [x+.053*s,y+.003,z+.035,.021,w-.002],[x+.024*s,y+.003,z+.053,.023,w],
        [x-.009*s,y+.007,z+.053,.022,w],[x-.029*s,y+.009,z+.042,.016,w-.002],
        [x-.04*s,y+.01,z+.027,.002,.002]
      ],i%2?worn:0xa17b5b,k.wood,[0,1,0])
      const u=x+s*.064
      g.rod([u,y+.003,z+.036],[u,y+.003,z+.053],.007,bronze,k.brass,7,.006,true)
    }
    carving(g,[
      [-s*.061,-.042,.019,.041,.039],[-s*.083,-.029,.065,.047,.042],
      [-s*.08,.009,.104,.042,.038],[-s*.059,.039,.142,.033,.033],
      [-s*.036,.046,.164,.027,.028],[-s*.011,.036,.184,.025,.024],
      [s*.006,.02,.187,.019,.018],[s*.015,.015,.183,.002,.002]
    ],worn,k.wood,[0,0,1])
  })
  flowers(g,s,folded)
}

function flowers(g:Joinery,side:number,folded:boolean){
  const tones=[0xb39062,0x974936,0xcab292,0xac7443,0x8e4939]
  const rng=random(355+side)
  for(let i=-2;i<=2;i++){
    const bent=side>0?i===1:i===-2
    const x=side*(1.29+i*.091+rng()*.037), y=bent?2.72:3.132-i*i*.035-rng()*.071-(folded?.047:0)
    // In the service pose the stems are tucked outboard of the mask.
    const z=.576+.045*i+(bent?.154:0)-(folded?.176:0)
    const stem:V[]=[[side*(1.28+i*.0065),2.848,.526],[side*(1.306+i*.029),2.923,.534],
      [x*.78+side*.269,bent?2.891:y-.08,z-.066],[x,y,z]]
    const curve:V[]=[]
    for(let j=0;j<=6;j++){
      const t=j/6,u=1-t
      curve.push(plus(plus(scale(stem[0],u*u*u),scale(stem[1],3*t*u*u)),
        plus(scale(stem[2],3*t*t*u),scale(stem[3],t*t*t))))
    }
    cable(g,curve,.006,0x5c593e,k.wood,5)
    g.place(x,y,z,i*.31+side*.14,()=>{
      for(let j=0;j<8;j++){
        if(rng()<(bent?.27:.07))continue
        const a=j*TAU/8+.19*rng()
        const p=(r:number,offset:number,depth:number):V=>[Math.cos(a+offset)*r,Math.sin(a+offset)*r,depth]
        const s=.052+.032*rng(),col=tones[i+2]
        const tip=p(s,.036,.016+rng()*.018),heart:V=[0,0,0]
        const left=p(s*.5,-.51,.018),right=p(s*.53,.45,.016)
        const lobe=p(s*.91,-.277,tip[2]+.012),curl=p(s*.87,.314,tip[2]+.008)
        g.panel(heart,left,lobe,tip,col,k.cloth)
        g.panel(tip,lobe,left,heart,col,k.cloth)
        g.panel(heart,tip,curl,right,rng()<.38?0x876042:col,k.cloth)
        g.panel(right,curl,tip,heart,col,k.cloth)
      }
      oval(g,[0,0,.012],.019,.019,.017,0x76572c,k.twill,6)
    })
    const a=curve[3],dx=(i%2?.074:-.06)*side
    const dy=rng()*.113-.062,leaf:V=[a[0]+dx,a[1]+dy,a[2]+.067]
    for(const u of both){
      const b:V=[a[0]+dx*.32-u*dy*.164,a[1]+dy*.32+u*dx*.164,a[2]+.019]
      const c:V=[a[0]+dx*.69-u*dy*.197,a[1]+dy*.69+u*dx*.197,a[2]+.042]
      g.panel(a,b,c,leaf,0x616140,k.cloth)
      g.panel(leaf,c,b,a,0x725d45,k.cloth)
    }
  }
}

// A broad hollow cast behind the raised locks keeps the beard solid even
// when the head turns. The ends are hand-set to break the lower contour.
function beard(g:Joinery){
  skin(g,[[2.136,.027,.022,.491],[2.219,.146,.055,.481,0,-.014],
    [2.323,.24,.075,.464,0,-.021],[2.49,.304,.085,.451,0,-.014],
    [2.626,.292,.099,.39,0,-.029],[2.755,.212,.086,.334,0,-.052],
    [2.844,.088,.04,.235,0,-.057]],0x243331,k.vinyl,20)
  const cuts=[
    [-.272,.057,-.042,2.227,0x344441],
    [-.201,.078,.041,2.167,0x2c3836],
    [-.114,.074,-.037,2.092,0x374541],
    [-.026,.098,.072,1.972,0x293633],
    [.067,.073,.034,2.052,0x374542],
    [.151,.081,-.016,2.151,0x293634],
    [.231,.066,.068,2.21,0x354441],
    [.291,.036,.031,2.261,0x273834],
  ]
  for(const [x,w,sweep,end,colour] of cuts){
    const z=.549-x*x*.85, curl=x<0?-1:1, bend=sweep*.56
    carving(g,[
      [x*.61-.044,2.838,z-.336,w*.42,.037],
      [x*.82-.047,2.72,z-.174,w*.85,.061],
      [x-.037,2.618,z-.076,w*.97,.053],
      [x-.03+bend,2.521,z-.026,w,.052],
      [x-.007+bend,2.429,z+.011,w*.89,.056],
      [x+.012,2.353+(end-2.23)*.37,z+.024,w*.82,.048],
      [x*.936-.018*curl,end+.087,z+.014,w*.55,.039],
      [x*.941-.021*curl+sweep*.25,end+.033,z+.005,w*.31,.024],
      [x*.951+sweep*.65,end,z+.013,.002,.002]
    ],colour)
  }
}

export function effigyCoat(g:Joinery,folded=false){
  const shellStart=g.q.pos.length
  const cloth=skin(g,[[.37,.439,.392],[.411,.499,.426,0,.021],[.52,.486,.392,0,.044],
    [.897,.461,.386,0,.039],[1.217,.443,.389,0,.036],[1.622,.432,.377,0,.027],
    [1.725,.435,.387,0,.019],[1.837,.453,.399,0,.013,.002,.026],
    [1.914,.461,.406,0,.022],[2.149,.5,.418,0,.02],
    [2.301,.542,.434,0,.031],[2.433,.603,.434,0,.023],[2.584,.536,.336,0,.016],
    [2.681,.309,.249],[2.7,.01,.013]],ink,k.twill,48,11)
  contact(g,shellStart,'cloth')
  skin(g,[[.397,.504,.437,0,.022],[.428,.505,.438,0,.024]],edge,k.garment,48,11)
  // The access seam and shoulder yoke follow the actual pleats of the
  // back. Take their depth from the cloth so the edging stays sewn down.
  g.place(0,0,0,Math.PI,()=>{
    const seam=cloth.slice(1,-1).map(row=>{
      const [,y,z]=row[24]
      return [[-.027,y,-z-.012],[-.013,y,-z+.013],[.012,y,-z+.014],[.027,y,-z-.012]] as V[]
    })
    for(let i=1;i<seam.length;i++)for(let j=0;j<3;j++){
      const a=seam[i-1],b=seam[i]
      g.panel(a[j],a[j+1],b[j+1],b[j],j===1?0x334441:ink,k.twill)
    }
    for(const index of [3,7]){
      const [,y,z]=seam[index][1]
      g.box(0,y,z,.106,.037,.018,0x303c37,k.vinyl)
      for(const s of both)rivet(g,.038*s,y,z+.01,.008,bronze)
    }
  })
  const yoke:V[]=[]
  for(let j=-8;j<=8;j++){
    const u=Math.abs(j)/8, a=cloth[10][24+j],b=cloth[11][24+j]
    const p=plus(scale(a,1-u),scale(b,u))
    yoke.push([p[0]*1.012,p[1],p[2]-.007])
  }
  cable(g,yoke,.008,0x35433d,k.twill,5)
  buttons(g,folded)
  for(const s of both) {
    const lapelStart=g.q.pos.length
    buttonPanel(g,s,folded)
    facingStrip(g,s)
    contact(g,lapelStart,'facing')
    const sleeve=()=>raisedSleeve(g,s,folded,()=>grasp(g,s,folded))
    if(folded)g.place(s*.55,0,0,-s*.91,()=>g.place(-s*.55,0,0,0,sleeve))
    else sleeve()
  }
  nameplate(g,folded)
  const beardStart=g.q.pos.length
  beard(g)
  contact(g,beardStart,'beard')
}
