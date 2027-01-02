import * as T from 'three'
import type { Kit } from '../../shared/kit'
import { graphic, fill, type, line, circle, stain, border } from '../../../print'
import { api as a, pi, up, out, side, along, screw, barrel, paint, small, label, round, skin, rng } from './shop'
import { keyDrawer } from './controls'
import { glaze, rub, touch } from './occupation/wear'

const stub=graphic('L0:ticket-056',154,76,(g,w,h)=>{
  fill(g,'#e0a54f',0,0,w,h)
  border(g,'#653b22',5,4,w-10,h-8,1.5)
  type(g,'WAITING ROOM',77,19,15,'#512e21',121,'bold monospace')
  type(g,'No. 056',77,46,33,'#872812',126,'bold serif')
  for(let i=0;i<27;i++)line(g,'#513224aa',1.2,3+i*5.7,h-1,4+i*5.7,h-1)
  stain(g,w,h,.11)
})

// A half-fed queue stub curls away from the die. Keep enough room under
// the paper for the independent C-key cassette to clear its full throw.
const slip=(()=>{
  const g=new T.PlaneGeometry(.123,.061,12,6)
  const p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){
    const t=1-uv.getY(i),x=uv.getX(i)
    p.setY(i,.097-.025*t+.007*t*t+.005*t**3*Math.cos(6*x-1))
    p.setZ(i,.007+.058*t-(t===1?.0014*(i%2):0))
  }
  g.computeVertexNormals()
  const verso=g.clone(),ix=verso.index!
  for(let i=0;i<ix.count;i+=3){
    const j=ix.getX(i)
    ix.setX(i,ix.getX(i+1));ix.setX(i+1,j)
  }
  verso.computeVertexNormals()
  return {g,verso}
})()

function machine(k:Kit){
  k.block(0,.08,-.18,.41,.307,.337,'ticket-box')
  k.box(0,-.068,-.18,.41,.008,.337,a.rim)
  for(const s of side)k.box(s*.193,.001,-.18,.025,.13,.337,a.red)
  k.box(0,.001,-.332,.362,.13,.025,a.red)
  k.box(0,.13,-.18,.41,.13,.337,round(a.red,.006))
  const lid=paint('enamel',0x8f2718,.31)
  k.box(0,.196,-.18,.406,.004,.334,a.ink)
  skin(k,[0,.197,-.18],[
    [.41,.337,.01,0],[.41,.337,.01,.015],[.401,.328,.015,.024],[.38,.307,.016,.03]
  ],lid)
  for(const s of side){
    k.cyl(s*.116,.21,-.345,.011,.102,small(a.iron),8,along)
    k.box(s*.116,.194,-.337,.113,.031,.014,small(a.iron))
    for(const y of [.082,.184])screw(k,s*.181,y,-.011,.0046)
  }
  k.group(-.205,.136,-.146,-pi/2,q=>{
    q.cyl(0,0,.002,.044,.005,small(a.iron),16,out)
    q.cyl(0,0,.01,.036,.013,small(a.blacktop),16,out)
    q.cyl(0,0,.02,.021,.007,small(a.steel),12,out)
    screw(q,0,0,.024,.005,a.brass)
    for(let i=0;i<12;i++){
      const t=i*pi/6
      q.box(.035*Math.cos(t),.035*Math.sin(t),.011,.004,.004,.012,small(a.ink),[0,0,t])
    }
  })
  k.box(0,.157,-.009,.302,.058,.006,a.brass)
  k.print(0,.157,-.0054,.296,.052,label('TICKETS','','#efe5c3','#702a1c',190,40))
  k.box(0,.098,-.006,.177,.026,.013,a.ink)
  for(const s of side)k.box(0,.098+s*.011,.002,.176,.007,.019,small(a.steel))
  k.cyl(0,.091,.003,.005,.135,small(a.iron),10,along)
  k.mesh(slip.g,0,0,0,{...a.paper,color:0xffffff,mark:stub})
  k.mesh(slip.verso,0,0,0,small(a.manila))
  k.print(-.093,.2277,-.114,.149,.052,rub[1],up,glaze)
  k.cyl(.149,.229,-.059,.018,.005,small(a.steel),13)
  k.cyl(.149,.232,-.059,.012,.003,small(a.brass),12)
  k.box(.149,.234,-.059,.016,.001,.003,small(a.ink),-.4)
  keyDrawer(k,false)
}

const mesh=graphic('L0:talk-through',86,86,(g,w)=>{
  for(let j=-9;j<=9;j++)for(let i=-9;i<=9;i++){
    const x=i+(j%2)*.5
    if(x*x+j*j>78)continue
    circle(g,'#d2d1ba',w/2+x*4.6,w/2+j*4.6+.81,1.73)
    circle(g,'#292823',w/2+x*4.6,w/2+j*4.6,1.52)
  }
})

// Exterior facing +Z. The closed shutter runs behind the laminated
// security pane. The lower glass channel ends above the deal tray.
function windowFace(k:Kit,reverse:boolean){
  k.box(0,.113,.69,5.9,.226,.1,a.iron)
  k.box(0,.652,.66,5.82,.862,.09,a.walnut)
  k.box(0,2.171,.66,5.82,.271,.09,a.walnut)
  for(const s of side)k.box(s*2.687,1.557,.66,.446,.988,.09,a.walnut)
  k.box(0,1.59,.68,4.932,.95,.052,a.rim)
  k.box(0,1.12,.99,5.49,.096,.62,{...round(a.formica,.009),contact:51})
  k.block(0,1.12,.99,5.49,.096,.62,'payment-shelf')
  k.box(0,2.067,.795,5.044,.061,.21,a.iron)
  k.box(0,2.033,.858,4.95,.017,.036,a.rim)
  for(let i=0;i<5;i++){
    const x=(i-2)*1.223
    k.box(x,1.599,.798,.061,.862,.191,a.iron)
    k.box(x,1.599,.896,.022,.861,.007,a.steel)
    for(const t of side)screw(k,x,1.599+t*.361,.9,.006)
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.223,number=i+(reverse?1:5)
    for(let j=0;j<8;j++)k.box(x,1.225+j*.105,.744,1.171,.102,.075,a.stone)
    k.box(x,1.201,.783,1.166,.054,.029,a.iron)
    k.box(x,1.214,.802,.314,.022,.037,a.steel)
    // 11 mm glazing, 126.5 mm clear pass opening and a punched voice grille.
    k.box(x,1.684,.859,1.168,.688,.011,a.glass)
    k.box(x,1.329,.859,1.172,.033,.039,a.iron)
    k.box(x,1.347,.859,1.162,.007,.019,small(a.rim))
    k.cyl(x,1.615,.867,.069,.019,a.steel,20,out)
    k.cyl(x,1.615,.878,.056,.005,a.iron,18,out)
    k.print(x,1.615,.881,.097,.097,mesh)
    for(const s of side)screw(k,x+s*.061,1.615,.8765,.004)
    k.print(x,1.907,.867,.392,.109,label('CLOSED','','#8c3e2e','#e2d4b8',169,47),[0,0,.011*Math.sin(number*5)])
    k.box(x-.489,1.935,.866,.095,.119,.007,a.iron)
    k.print(x-.489,1.935,.8702,.086,.11,label(String(number),'','#e2dabd','#30372f',45,57))
    k.box(x,1.177,1.008,.39,.018,.29,round(a.steel,.004))
    for(const s of side)k.box(x+s*.191,1.189,1.008,.009,.009,.285,small(a.nickel))
  }
  k.box(0,2.193,.795,2.17,.183,.18,a.walnut)
  k.print(0,2.193,.886,2.145,.162,label('P A Y M E N T S','','#233e36','#dac8a2',396,43))
  for(const s of side)k.box(0,2.193+s*.086,.886,2.16,.007,.009,small(a.brass))
}

const guide=(east:boolean)=>graphic('L0:ticket-guide'+east,354,88,(g,w,h)=>{
  fill(g,'#d8cfaa',0,0,w,h)
  border(g,'#2e4941',4,4,w-8,h-8,2.5)
  type(g,'TAKE A NUMBER',w/2+(east?-31:31),45,31,'#263931',246)
  if(!east){g.translate(w,0);g.scale(-1,1)}
  g.fillStyle='#943320'
  g.beginPath()
  for(const [x,y] of [[277,37],[307,37],[307,24],[335,44],[307,64],[307,51],[277,51]])g.lineTo(x,y)
  g.closePath();g.fill();stain(g,w,h,.125)
})

function serviceEnd(k:Kit,east:boolean){
  if(east){
    // Door jambs land on the side returns, outside the stainless reveal.
    // A clear joint and stop surround the inward opening staff leaf.
    for(const s of side){
      k.box(s*.563,.113,-.01,.158,.226,.1,a.iron)
      k.box(s*.561,1.257,-.045,.118,2.082,.09,a.walnut)
      k.box(s*.475,1.051,-.033,.061,2.102,.129,a.iron)
      k.box(s*.445,1.03,-.008,.012,2.051,.026,a.rim)
    }
    k.box(0,2.202,-.044,1.007,.209,.089,a.walnut)
    k.box(0,2.075,-.033,.903,.062,.129,a.iron)
    k.box(0,.011,-.014,.879,.022,.138,a.steel)
    k.box(0,1.032,-.047,.87,2.012,.05,a.sage)
    k.box(0,.169,-.019,.827,.228,.008,a.steel)
    for(const s of side)for(const j of side)screw(k,s*.379,.169+j*.088,-.015)
    for(const y of [.247,1.093,1.843])barrel(k,-.439,y,-.019,.112,.008)
    k.box(.358,1.028,-.018,.093,.265,.013,a.brass)
    k.cyl(.358,.997,.003,.032,.035,a.brass,16,out)
    k.ball(.358,.997,.034,.043,a.brass,14)
    k.cyl(.358,1.112,-.011,.016,.007,a.iron,14,out)
    k.box(.358,1.112,-.006,.003,.016,.003,small(a.ink))
    k.print(.217,1.012,-.021,.169,.241,touch,0,glaze)
    k.print(.135,.179,-.014,.353,.104,rub[1],0,glaze)
    k.print(0,1.458,-.021,.362,.08,label('STAFF ONLY','','#2d3c35','#d6c79f',153,34))
  }else{
    k.box(0,.113,-.01,1.277,.226,.1,a.iron)
    k.box(0,1.257,-.045,1.238,2.082,.09,a.walnut)
    k.box(0,.671,.003,.82,.39,.014,a.iron)
    k.box(0,.671,.014,.789,.356,.008,a.rim)
    for(let i=0;i<13;i++)k.box(0,.508+i*.027,.025,.779,.018,.041,small(a.steel),[-.41,0,0])
    for(const s of side)for(const j of side)screw(k,s*.402,.671+j*.164,.01)
  }
  const z=east?-.022:0
  k.box(0,1.766,z+.005,.734,.19,.01,round(a.iron,.003))
  k.print(0,1.766,z+.011,.721,.179,guide(east))
  for(const s of side)for(const t of side)screw(k,s*.355,1.766+t*.084,z+.011)
}

// Both sides share the original counter axes and cue. The island is
// hollow with a real service entry, high return and protected rear vent.
export function booth(b:Kit){
  b.group(-25.2,0,10.67,0,k=>{
    k.box(0,.009,0,5.716,.018,1.232,a.rim)
    k.box(0,2.38,0,6.026,.169,1.56,a.iron)
    k.block(0,1.234,0,6.021,2.468,1.571,'ticket-booth')
    for(const s of side){
      k.group(0,0,0,s===1?0:pi,q=>windowFace(q,s<0))
      k.group(s*2.91,0,0,s*pi/2,q=>serviceEnd(q,s>0))
      for(const j of side)k.box(s*2.899,1.261,j*.685,.029,2.077,.056,a.iron)
    }
  })
  b.group(-24,1.24,9.39,pi,machine)
}

const stripe=graphic('L0:wait-stripe',178,38,(g,w,h)=>{
  const r=rng(318)
  for(let i=0;i<120;i++){
    const x=w*r(),y=i<80?(i%2?1:h-1):r()*h
    line(g,i%4?'#51362674':'#f6dc999c',.5+3*r(),x,y,x+7*r(),y+r())
  }
})
export function queue(b:Kit){
  for(let i=0;i<4;i++){
    const x=-26.82+i*1.21,z=14.58
    b.cyl(x,.487,z,.032,.949,a.steel,10)
    b.cyl(x,.016,z,.197,.032,a.rim,14)
    b.cyl(x,.047,z,.183,.036,a.iron,14)
    b.cyl(x,.068,z,.059,.019,a.steel,12)
    b.cyl(x,.93,z,.054,.115,a.iron,12)
    b.cyl(x,.989,z,.049,.006,a.steel,12)
    if(i<3){
      for(const s of side)b.box(x+.605+s*.543,.911,z,.031,.077,.034,small(a.ink))
      b.box(x+.605,.909,z,1.073,.052,.005,paint('fabric',0x882919))
    }
    const u=-27.62+i*1.54
    b.box(u,.002,7.96,.69,.004,.087,paint('vinyl',0xb1874d))
    b.print(u+.109*Math.cos(i*3),.0046,7.96,.461,.086,stripe,up,glaze)
  }
  b.block(-25.005,.498,14.58,3.752,.996,.118,'queue')
}
