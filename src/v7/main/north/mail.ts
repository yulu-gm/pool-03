import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, line, type, stain } from '../../../print'
import { api as a, side, rng, out, up, pi, paint, small, screw } from '../craft/shop'
import { graphite, pine, blue } from './ceiling'
import { rub, oxide } from './wear'

// Two wall-mounted banks of fifty sorting bins. The routing strips slide
// into channels along the lip. Stop letters run downwards, A–E before F–J.
// The prefixes identify staff routes. The undelivered 041 stays on the cart.
const shelfWidth=4.87,pitch=.4786
const stock=paint('enamel',0x939787,.49)
const inside=paint('enamel',0x777d6b,.62)
const strip=paint('enamel',0xbcbca7,.46)
const band=small(paint('paper',0x9e7044,.72))
const dark=small(a.rim)
const departments=['POOL','PARKS','PLANT','FRONT','FOOD','HOUSE','STAFF','HEALTH','RISK','OFFICE']
function rail(row:number){
  return graphic('N-sort-rail-'+row,1060,13,(g,w,h)=>{
    const r=rng(3891+row*3581)
    const sector='ABCDEFGHIJ'[row]
    fill(g,'#564f44',0,0,w,h)
    for(let i=0;i<10;i++){
      const x=106*i+53
      // A pasted amendment or the stained backing left by a missing card.
      const tone=r(),missing=tone<.084
      g.save();g.translate(x,h/2);g.rotate((r()-.5)*.039)
      fill(g,missing?'#796754':tone<.19?'#d7d2c6':tone<.47?'#b9ab89':'#d1c3a6',-33,-5.85,66,11.7)
      if(!missing){
        const ink=tone<.19?'#6d3425':'#44372b'
        type(g,sector+(i+1),-22,0,9.7,ink,17,'bold monospace')
        line(g,ink,.71,-12,-5,-12,5)
        type(g,departments[row],10,0,8.2,ink,36,'bold monospace')
      }else line(g,'#3e3428',1.2,-12,0,18,1)
      g.restore()
    }
    stain(g,w,h,.14)
  })
}
const gum=graphic('N-interoffice-fold',116,83,(g,w,h)=>{
  fill(g,'#c2a474',0,0,w,h)
  line(g,'#7b634a',1,0,8,w*.43,44,w*.57,44,w,8)
  line(g,'#ead2a0',1,0,6,w*.43,42,w*.57,42,w,6)
  for(const s of side)line(g,'#7b634a',1,w/2+s*24,32,w/2+s*53,h)
  fill(g,'#a47c4e',w/2-4,32,8,23)
  stain(g,w,h,.135)
})

// Departmental plans are rolled lengthwise in fibre tubes. The recessed
// plugs face the operator. Keep both feet of the end cradles on the shelf.
function rolls(k:Kit,paired:boolean){
  for(const s of paired?side:[-1]){
    const x=.075*s,r=s<0?.057:.052
    k.cyl(x,r,0,r,.346,s<0?a.manila:a.paper,24,out)
    k.cyl(x,r,.174,r-.002,.007,graphite,24,out)
    k.cyl(x,r,.178,r-.005,.006,a.abs,24,out)
    k.cyl(x,r,.182,r-.013,.003,a.stone,22,out)
    k.cyl(x,r,.184,r-.015,.003,a.abs,22,out)
    for(const v of side)k.cyl(x,r,.117*v,r+.0019,.019,band,24,out)
    for(const u of side)k.box(x+u*(r-.004),.012,-.003,.018,.024,.243,inside)
  }
}

function packet(k:Kit,seed:number){
  const r=rng(611+seed*3547),kind=r()
  if(kind<.118){rolls(k,kind<.069);return}
  if(kind<.312){
    const h=.096+.067*r(),w=.228+.131*r(),c=kind>.247?a.paper:a.manila
    k.box(0,h/2,0,w,h,.289,c)
    k.box(0,h-.016,0,w+.008,.038,.299,c)
    const x=(r()-.5)*.065
    k.box(x,h+.0046,0,.027,.002,.302,band)
    for(const s of side)k.box(x,h/2,.15*s,.027,h+.006,.002,band)
    return
  }
  // Fan out the pieces on top. A tied set shares one binding and no
  // protruding loose envelope. Both formats fit the deepest return.
  const tied=kind<.58,count=2+Math.floor(6*r()),h=count*.009
  const w=.287+.046*r(),d=.206+.03*r()
  let x=0,z=0
  for(let j=0;j<count;j++){
    x=tied?0:.026*(r()-.5)
    z=tied?0:.031*(r()-.5)
    const c=([a.paper,a.manila,a.paper,a.carbon,a.manila])[Math.floor(5*r())]
    k.box(x,(j+.5)*.009,z,w,.009,d,c,tied?0:.121*(r()-.5))
  }
  if(tied){
    for(const s of side){
      k.box(-.021,h/2,d/2*s,.008,h+.001,.002,band)
      k.box(w/2*s,h/2,.029,.002,h+.001,.008,band)
    }
    k.box(-.021,h+.001,0,.008,.002,d+.001,band)
    k.box(0,h+.0018,.029,w+.001,.002,.008,band)
  }else if(kind>.728){
    k.box(x,h+.002,z,.269,.004,.186,a.manila)
    k.print(x,h+.0046,z,.269,.186,gum,up)
  }
}

export function mailBank(b:Kit,s:number){
  b.group(s*2.75,0,-7.3,0,k=>{
    // Retain the V7 swept envelope, including the old kick space. Fix
    // the bank back to the masonry behind the 100 mm service void.
    k.block(0,1.123,.03,shelfWidth+.064,2.246,.584,'pigeonholes')
    for(const y of [.184,2.064])k.box(0,y,-.298,4.774,.087,.108,a.iron)
    k.box(0,.318,-.018,4.855,.636,.454,graphite)
    k.box(0,.081,.216,4.856,.137,.02,a.iron)
    for(let i=-2;i<=2;i++){
      const x=i*pitch*2
      k.box(x,.379,.218,.946,.481,.031,i===1&&s<0?a.stone:stock)
      k.box(x,.528,.234,.174,.042,.003,dark)
      k.box(x,.546,.249,.186,.019,.031,strip)
      for(const u of side)k.box(x+u*.085,.53,.248,.01,.032,.027,strip)
      if(i===s)rub(k,x-.032,.481,.235,.176,.057)
    }
    k.box(0,1.401,-.218,4.833,1.53,.061,inside)
    k.box(0,2.209,0,4.927,.074,.555,strip)
    for(const t of side){
      k.box(t*2.417,1.389,.015,.037,1.563,.532,stock)
      k.box(t*2.416,.311,.236,.032,.622,.112,stock)
      k.box(t*2.419,1.111,.29,.045,2.222,.016,strip)
      for(const y of [.238,1.111,2.054])screw(k,t*2.419,y,.298,.0058)
    }
    for(let i=0;i<=10;i++)k.box((i-5)*pitch,1.4,.033,.021,1.513,.44,stock)
    const rand=rng(s<0?31709:12511)
    for(let j=0;j<=5;j++){
      const y=.651+.298*j
      k.box(0,y,.028,4.803,.031,.438,strip)
      k.box(0,y,.259,4.811,.051,.024,graphite)
      for(const u of side)k.box(0,y+.024*u,.274,4.8,.008,.01,small(a.iron))
      if(j===5)continue
      const id=(s<0?0:5)+4-j
      k.print(0,y,.2718,pitch*10,.041,rail(id))
      for(let i=0;i<10;i++){
        if(rand()<(j===4?.639:.406))continue
        const x=(i-4.5)*pitch+.049*(rand()-.5)
        k.group(x,y+.0155,.019+.024*rand(),(rand()-.5)*.133,q=>packet(q,10*id+i))
      }
    }
    oxide(k,s*1.223,.629,.281,.285,.019,s<0?1:2)
  })
}


// Trays are loaded from the far side of the counter. The bottom level is
// open below the upper pan. A shorter lip lets an operator slide a file in.
function inOut(k:Kit,id:number){
  const steel=id%3===0?blue:pine
  for(const s of side)for(const t of side)
    k.box(s*.261,.082,t*.184,.015,.164,.014,a.iron)
  for(let j=0;j<2;j++){
    const h=.009+j*.127
    k.box(0,h-.004,0,.544,.008,.401,steel)
    for(const s of side)k.box(s*.269,h+.018,0,.006,.036,.401,steel)
    k.box(0,h+.021,-.196,.531,.042,.009,steel)
    for(const s of side)k.box(s*.168,h+.013,.196,.193,.026,.008,steel)
    if((j*3+id)%5===0)continue
    k.group(.019*Math.sin(6*id+j),h,.005,.061*Math.sin(id+j),b=>{
      const count=2+(id+2*j)%4
      for(let i=0;i<count;i++)b.box(.002*(i%2),.005+i*.01,0,.37,.01,.288,
        (i+id)%3===0?a.manila:a.paper,j*.013*i)
      if((id+j)%3)b.print(.011,count*.01+.0008,-.011,.287,.209,gum,up)
      else b.box(-.013,count*.01+.003,.028,.249,.006,.154,a.carbon,.16)
    })
  }
  rub(k,-.217,.15,.201,.074,.018)
}

const paperboard=[0xc3a77a,0xc8b89c,0xad8c63,0xb89b75].map(c=>paint('paper',c,.824))
const seam=small(paint('paper',0x7a593c,.81))
// Die-cut both rounded ends of the handhold in a continuous front face.
// A single receiving chart keeps the sun from breaking at the cut line.
function makeFace(){
  const w=.503,h=.3975,depth=.0445
  const v:number[]=[],ix:number[]=[],uv:number[]=[],shade:number[]=[]
  function point(x:number,y:number,z:number,c=1){
    const i=v.length/3
    v.push(x,y,z);uv.push(.5+x/w,y/h);shade.push(c,c,c)
    return i
  }
  // This is a vertex-lit surface. Sample the broad front on a regular
  // grid to carry the blind shadows over the curved ends of the slot.
  const arc=Array.from({length:9},(_,i)=>{
    const t=(i-4)*pi/8
    return [.052+.022*Math.cos(t),.285+.022*Math.sin(t)]
  })
  const outer=[.089,.1215,.154,.1865,.219,.2515]
  const first=9,last=first+arc.length-1
  const rows=[...Array.from({length:first},(_,i)=>[.052,i*.263/first]),...arc,
    [.052,.337],[.052,.367],[.052,h]]
  let previous:number[]=[]
  for(const [i,[r,y]]of rows.entries()){
    const x=[...outer.map(q=>-q).reverse(),-r,0,r,...outer]
    const row=x.map(q=>i>first&&i<last&&q===0?-1:point(q,y,depth))
    if(i)for(let j=1;j<x.length;j++){
      if(i>first&&i<=last&&(x[j-1]===0||x[j]===0))continue
      ix.push(previous[j-1],previous[j],row[j-1],previous[j],row[j],row[j-1])
    }
    previous=row
  }
  function edge(path:number[][],inside=false){
    for(let i=0;i<path.length;i++){
      const [x,y]=path[i],[u,v]=path[(i+1)%path.length]
      const a=point(x,y,depth,inside?.57:1),b=point(x,y,0,inside?.095:.88)
      const c=point(u,v,depth,inside?.57:1),d=point(u,v,0,inside?.095:.88)
      ix.push(a,b,c,c,b,d)
    }
  }
  edge([[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]])
  edge([...arc.map(([x,y])=>[-x,y]),...arc.reverse()],true)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setIndex(ix);g.computeVertexNormals()
  g.userData.lightFace=4
  g.userData.dispatch=true
  return g
}
const dispatchFace=makeFace()
function caseBin(k:Kit,id:number){
  const board=paperboard[id%4],open=id===2||id===5||id===7
  k.box(0,.199,-.021,.503,.398,.397,board)
  k.box(0,.285,.178,.176,.062,.001,dark)
  k.mesh(dispatchFace,0,0,.1775,{...board,density:35})
  if(open){
    for(const s of side)k.box(s*.248,.414,0,.008,.049,.444,board)
    for(const s of side)k.box(0,.415,s*.218,.501,.05,.008,board)
    for(let j=0;j<5;j++){
      const x=(j-2)*.079
      k.box(x,.41,.014,.068,.034,.384,j%2?a.manila:a.carbon,.006*j)
      k.box(x,.428,-.123,.062,.003,.048,a.paper)
    }
  }else{
    k.box(0,.42,0,.519,.046,.454,{...board,density:20})
    k.box(0,.444,0,.003,.001,.451,seam)
    for(const s of side){
      k.box(s*.191,.444,0,.026,.002,.458,band)
      k.box(s*.191,.422,.228,.026,.044,.002,band)
      k.box(s*.191,.399,.2255,.026,.002,.007,band)
      k.box(s*.191,.307,.223,.026,.183,.002,band)
    }
  }
  for(const u of side)k.box(u*.244,.13,.223,.005,.26,.002,band)
  if(id%2===0)rub(k,.052,.071,.223,.235,.078)
  // Folded laps continue up the two short sides.
  for(const s of side)k.box(s*.252,.189,-.175,.003,.377,.004,seam)
}

export function dispatch(b:Kit,s:number,t:number,u:number){
  const id=(s>0?4:0)+(t>0?2:0)+(u>0?1:0)
  b.group(u*.58,.76,-.33,pi,k=>inOut(k,id))
  b.group(u*1.2,.76,-.27,pi,k=>caseBin(k,id))
  b.block(u*1.2,.985,-.271,.534,.45,.478,'mail-box')
  // Impact strip folds under the counter, just shy of the metal leg.
  b.box(.785*u,.732,.638,1.566,.029,.009,a.walnut)
  b.box(.785*u,.711,.633,1.566,.009,.019,a.trim)
  b.box(1.568*u,.732,0,.009,.029,1.272,a.walnut)
  b.box(.785*u,.732,-.638,1.566,.029,.009,a.walnut)
  if(s*t===u)rub(b,.747*u,.735,.643,.471,.022)
}
