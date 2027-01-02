// The west and rear stair approaches, on the room side of the threshold.
// Neither intrudes into the adjoining tower or its navigation surfaces.
import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,fill,type,border,line,stain} from '../../../print'
import {api as a,paint,side,pi,small,screw,round,rng} from './shop'
import {rub,moved,glaze} from './occupation/wear'
import {lobbyCeiling,westBell,callJunction,returnPilot} from './lobby-services'

const zinc=small(paint('steel',0x9d998a,.47))
const nickel=small(a.nickel)
const ivory=small(paint('enamel',0xbdbba8,.58))
const stock=small(paint('enamel',0x69695e,.62))
const black=small(paint('rubber',0x37332b,.66))
const brass=small(paint('brass',0xa1865d,.38))
const dark=small(a.iron)

// The same public facility wayfinding as the stair labels. The two
// signs face people arriving from payments and from the filing side.
const way=graphic('west:poolroute',211,247,(g,w,h)=>{
  const cream='#dedcc1'
  fill(g,'#385651',0,0,w,h)
  border(g,cream,5,6,w-10,h-12,3)
  type(g,'03',w*.51,51,81,cream,w*.65)
  line(g,cream,6,26,102,64,102,64,123,105,123,105,144,145,144,145,165,183,165)
  line(g,cream,6,101,94,164,139,137,138,164,139,157,112)
  type(g,'POOL',w*.5,199,33,cream,w*.84)
  type(g,'DOWN ONE LEVEL',w*.5,224,15,cream,w*.87,'bold monospace')
  stain(g,w,h,.15)
})
const tag=graphic('rear:PBX',192,208,(g,w,h)=>{
  const paper='#d5c9a6',ink='#543628'
  fill(g,paper,0,0,w,h)
  border(g,ink,4,4,w-8,h-8,2)
  type(g,'EXCHANGE',96,28,21,ink,153)
  type(g,'06',96,65,42,'#6d372d',101)
  line(g,ink,1.3,12,92,180,92)
  type(g,'IF LINE IS OPEN',96,112,14,'#7d3027',165,'bold monospace')
  type(g,'USE STAIR D',96,140,19,ink,158)
  type(g,'NORTH WING',96,173,17,ink,158,'bold monospace')
  stain(g,w,h,.174)
})
const notice=graphic('west:baths',258,164,(g,w,h)=>{
  const paper='#d8cfb8',ink='#4e4c39'
  fill(g,paper,0,0,w,h)
  type(g,'MUNICIPAL BATHS',w/2,26,18,ink,w-19,'bold serif')
  line(g,ink,2,10,47,w-10,47)
  type(g,'RETURN TOWELS',w/2,78,23,'#693b2f',w-29)
  type(g,'AT POOL LEVEL',w/2,104,21,'#693b2f',w-29)
  type(g,'Thank you',w/2,138,21,ink,w-34,'italic serif')
  stain(g,w,h,.143)
})

// A 4.5 mm rubber back, 4 mm rib and a sloped edge instead of an extra
// step in the walk mesh. The A scraper drains across the path. E has
// a dry absorbent pile with longitudinal ribs. Wear follows two feet.
function scraper(b:Kit,west:boolean){
  const W=west?1.86:1.98,D=west?2.42:2.12,H=W*.5,L=D*.5
  const m=west?1.28:1.15,strip=.032,recess=.0045
  const along=west?W:D,across=west?D:W
  const a0=along*.5-strip,a1=across*.5-strip
  const N=west?65:58,M=16,rand=rng(west?16791:887)
  const position:number[]=[],rgb:number[]=[],index:number[]=[]
  for(let i=0;i<=N*4;i++){
    const r=i%4,v=(Math.floor(i/4)+[0,.196,.493,.82][r])*2*a1/N-a1
    const crest=[0,.0036,.0043,.0038][r],dust=.94-rand()*.112
    for(let j=0;j<=M;j++){
      const t=j*2*a0/M-a0,x=west?t:v,z=west?v:t
      const trail=Math.exp(-((Math.abs(x-.057*Math.sin(z*1.88))-.245)**2)/.034)
      const scuff=Math.exp(-((x+.126)**2+(z+.791)**2)/.098)
      const wax=Math.max(.206,.92-.381*trail-.379*scuff-.084*rand())
      const y=recess+.00064+crest*wax
      const loam=.86+.14*Math.min(1,Math.abs(z+L-.055)*2.7)
      // Dirt collects where the rubber still has deep grooves. Keep
      // the contrast proportional to relief so a worn scraper never
      // aliases into a striped block at single-sample resolution.
      const groove=west?.872+(crest/.0043-.67)*.146*wax:r?.956:.619
      const dim=dust*groove*(.966-.193*trail-.132*scuff-.144*rand()+.067*Math.sin(z*5.48+x*3))*loam
      position.push(x,y,z)
      rgb.push(dim,dim*(1-.071*trail),dim*(1-.144*trail))
      if(i&&j){
        const p=position.length/3-1
        if(west)index.push(p-M-2,p-1,p,p-M-2,p,p-M-1)
        else index.push(p-M-2,p,p-1,p-M-2,p-M-1,p)
      }
    }
  }
  const top=new T.BufferGeometry()
  top.setAttribute('position',new T.Float32BufferAttribute(position,3))
  top.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  top.setIndex(index);top.computeVertexNormals()
  top.userData.lightFace=2;top.userData.flatReceiver=true
  top.name=west?'west-ribs':'rear-pile'
  const mat=west?paint('rubber',0x67776b,.69):paint('carpet',0x777060,.76)
  b.box(0,.00225,m,W-.046,.0045,D-.046,black)
  b.mesh(top,0,0,m,{...mat,density:15,shadow:false})
  // Coextruded taper around all four sides. The rebated inside edge
  // traps the cut ends of the pile and carries a narrow brass inlay.
  const points:number[]=[],cells:number[]=[]
  for(const [i,[d,y]]of [[0,.0002],[.001,.001],[.017,.0086],[.029,.009],[.033,.0081],[.033,.0032]].entries()){
    for(const [j,[x,z]]of [[1,1],[-1,1],[-1,-1],[1,-1]].entries()){
      const n=i*4+j,next=i*4+(j+1)%4
      points.push(x*(H-d),y,z*(L-d))
      if(i)cells.push(n-4,n,next-4,n,next,next-4)
    }
  }
  const edge=new T.BufferGeometry()
  edge.setAttribute('position',new T.Float32BufferAttribute(points,3))
  edge.setIndex(cells);edge.computeVertexNormals()
  edge.userData.lightFace=2;edge.userData.flatReceiver=true
  b.mesh(edge,0,0,m,{...black,density:8})
  for(const s of side){
    b.box(s*(H-.021),.009,m,.006,.0016,D-.043,west?zinc:brass)
    b.box(0,.009,m+s*(L-.021),W-.05,.0016,.006,west?zinc:brass)
    for(const u of [-.916,-.455,.242,.914]){
      b.cyl((H-.074)*u,.01,m+s*(L-.023),.005,.0022,dark,8)
    }
  }
}

function opening(b:Kit,west:boolean){
  const wrap={...paint('enamel',0xa3a289,.55),density:16,shadow:false}
  const x=west?-1.616:-1.529,Y=west?1.485:1.548
  b.group(x,Y,.15,0,k=>{
    const W=west?.382:.309,H=west?.441:.332
    // A folded zinc lip pinches the enamel sheet on all four edges.
    // Leave the centre open behind the graphic so an oblique MSAA pass
    // cannot replace the entire legend with the metal backing.
    k.box(0,0,.002,W+.021,H+.022,.004,a.iron)
    for(const s of side){
      k.box(0,s*(H/2+.0034),.009,W+.014,.007,.011,zinc)
      k.box(s*(W/2+.0034),0,.009,.007,H-.0002,.011,zinc)
    }
    k.print(0,0,.0139,W,H,west?way:tag)
    for(const u of side)for(const v of side)screw(k,u*(W/2-.019),v*(H/2-.018),.0139,.0046)
    if(!west)k.print(-.022,.321,.0009,.229,.187,moved,0,glaze)
  })
  if(west)callJunction(b)
  // The wall and folded channel are owned by shell(). Fix only the
  // wall side of the plate, keeping a running reveal on the tower side.
  for(const s of side){
    const u=1.127*s
    b.box(u,.83,.182,.14,.147,.004,round(zinc,.0018))
    b.box(s*1.04,.83,.052,.002,.146,.256,zinc)
    for(const [y,h]of [[.146,.292],[.83,.147]]){
      for(const x of side)for(const t of side)screw(b,u+x*.049,y+t*(h/2-.017),.184,.0048)
      b.print(u,y,.1848,.119,h<.21?.052:.082,rub[+(s>0)],0,glaze)
    }
    b.box(s*1.04,.148,.047,.002,.28,.264,zinc)
    for(const [y,h] of [[.52,.469],[1.6515,1.495]]){
      b.box(s*1.0394,y,.001,.0012,h,.324,wrap)
    }
    for(const y of [.469,1.54,2.275])screw(b,u,y,.18,.0049,zinc)
    b.box(u,2.477,.181,.14,.138,.003,zinc)
    screw(b,u,2.48,.1825,.0052)
    for(const y of [2.651,2.81])screw(b,s*.422,y,.1693,.0043,a.iron)
    b.box(s*1.2028,1.282,.152,.007,2.316,.005,stock)
  }
  b.box(0,2.3994,.001,2.077,.0012,.324,wrap)
  b.box(0,2.429,.182,2.082,.006,.004,zinc)
  scraper(b,west)
}

function panel(k:Kit,north:boolean){
  const x=2.422
  for(const s of side){
    for(const t of side){
      // The original impact rail sits on the .098 m veneer face.
      k.group(0,0,t*.098,t>0?0:pi,v=>{
        for(const [bottom,top]of [[.186,.769],[.891,2.143]]){
          v.box(1.205*s,(bottom+top)/2,.0011,.005,top-bottom,.0022,stock)
          v.box(1.211*s,(bottom+top)/2,.0012,.003,top-bottom,.0024,ivory)
        }
        for(const n of [.33,1.52,2.227])screw(v,s*n,.832,.041,.00536,a.brass)
        v.box(s*2.381,.833,.03,.026,.099,.026,zinc)
        v.box(s*2.397,.828,.015,.015,.112,.031,dark)
        v.box(s*1.204,.19,.015,2.407,.008,.009,stock)
        for(const y of [.291,1.582,2.091])screw(v,s*2.401,y,.006,.0052)
        if(t>0){
          v.print(s*2.122,.817,.0419,.364,.061,rub[+(s>0)],0,glaze)
          if(north)for(const Y of [1.434,1.706])screw(v,s*.736,Y,.0193,.0051,a.brass)
        }
      })
    }
    k.group(s*x,0,0,s*pi/2,q=>{
      q.box(0,.34,.002,.186,.533,.004,zinc)
      for(const y of [.101,.567,1.934]){
        for(const j of side)screw(q,.062*j,y,y<.8?.004:0,.0063,a.iron)
      }
      q.print(.004,.244,.00475,.181,.095,rub[+(s>0)],0,glaze)
      q.box(0,.827,.003,.208,.127,.006,stock)
      q.box(0,.825,.007,.194,.087,.005,brass)
      q.box(0,.023,.003,.221,.046,.006,black)
    })
  }
  k.box(0,2.157,.104,4.767,.028,.012,ivory)
  k.box(0,2.175,.11,4.77,.01,.008,zinc)
  if(!north){
    k.box(-.514,1.563,.109,.502,.329,.022,stock)
    k.print(-.514,1.563,.121,.474,.3,notice)
    for(const s of side)for(const t of side)screw(k,-.514+.233*s,1.563+t*.146,.121,.0052)
    k.print(-.468,1.239,.099,.36,.193,moved,0,glaze)
  }
}

function waitingRail(b:Kit){
  b.group(-24.086,0,5.9,pi,k=>{
    k.box(0,.735,.018,4.045,.142,.036,a.walnut)
    k.box(0,.735,.038,4.066,.119,.013,round(a.oak,.005))
    for(const i of [-1.5,-.5,.5,1.5]){
      const x=.91*i+.059
      k.print(x,.757,.0453,.397,.063,rub[+(i>0)],0,glaze)
      for(const t of side)k.print(x+t*.221,.317,.0009,.11,.044,rub[+(i<0)],[0,0,t*.08],glaze)
      for(const t of side)screw(k,x+t*.382,.735,.0445,.007)
    }
    for(const s of side){
      k.box(2.024*s,.735,.027,.032,.15,.055,zinc)
      screw(k,s*2.024,.735,.0545,.0064)
    }
    k.print(.993,1.961,.001,.652,.741,moved,0,glaze)
  })
}

// Stationary service fittings and finishes are independent of the
// filing banks, notices and seats fitted by the furnishings stage.
export function approaches(b:Kit){
  westBell(b)
  for(const s of side)b.group(-24.9+s*.48,0,1.2+s*2.15,s>0?pi:0,k=>panel(k,s<0))
  waitingRail(b)
  b.group(-.12,0,9.067,0,returnPilot)
  b.group(-30.9,0,1.2,pi/2,k=>opening(k,true))
  b.group(0,0,15.6,pi,k=>opening(k,false))
  lobbyCeiling(b,true);lobbyCeiling(b,false)
}
