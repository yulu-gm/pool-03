import {coastalPrint} from './prints'
import {door} from './joinery'
import type { Kit } from '../../shared/kit'
import {damask,carpet} from './wallcovering'
import { side, pi, paint, skin, label, small, screw, round, api as a } from '../craft/shop'
import { bronze, dark, walnut, cherry, brocade, sconce, tableLamp, pendant } from './lamps'
import { cart } from './furnish'
import { handTowel } from './textiles'
const white=paint('fabric',0xe4dbca,.86)
const blanket=paint('fabric',0xbeb197,.85)
const linen=paint('plaster',0xe4dbbc,.83)
const shadow=paint('wood',0x35201c,.53)
// All dimensions are taken on a finished wall face. The return into the
// jamb is separate from the last stile of the wainscot.
export function panel(b:Kit,w:number){
  if(w<.064)return
  const n=Math.max(1,Math.round(w/.775)),step=w/n
  b.box(0,.389,.012,w,.778,.024,walnut)
  b.box(0,.069,.043,w,.138,.043,dark)
  b.box(0,.139,.037,w,.019,.024,cherry)
  b.box(0,.802,.034,w,.071,.061,dark)
  b.box(0,.841,.027,w,.019,.047,cherry)
  b.box(0,.803,.067,w,.009,.008,bronze)
  if(w>.228)for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*step
    b.box(x,.453,.026,step-.077,.542,.01,shadow)
    b.box(x,.454,.032,step-.102,.517,.012,cherry)
    b.box(x,.454,.04,step-.157,.459,.009,walnut)
  }
}
const returnPaint=paint('enamel',0xae9d80,.52)
const recess=paint('paint',0x443932,.8)
function frieze(k:Kit,w:number,n:number){
  // The plenum facing now sits flush above the plaster, so the upper
  // half of the cornice fixes into solid backing as well as the lower.
  k.box(0,2.746,.027,w,.090,.054,dark)
  k.box(0,2.794,.038,w,.019,.076,round(cherry,.005))
  k.box(0,2.674,.018,w,.054,.036,walnut)
  k.box(0,2.658,.037,w,.009,.006,bronze)
  // Mitred wood crest at the real slab, interrupted at the two
  // branch corridors. The lower cornice still caps the 2.74 m suites.
  const stain={...dark,density:5}
  k.box(0,3.638,.019,w,.124,.038,stain)
  k.box(0,3.651,.053,w,.042,.03,round(stain,.0045))
  k.box(0,3.686,.061,w,.028,.072,round({...cherry,density:5},.0045))
  k.box(0,3.601,.042,w,.012,.008,small(bronze))
  if(![501,504,505,508].includes(n))return
  k.group(.85,3.153,0,0,q=>{
    q.box(0,0,.011,.968,.191,.022,round(returnPaint,.003))
    q.box(0,0,.023,.923,.147,.004,recess)
    for(let j=-2;j<=2;j++)q.box(0,j*.026,.036,.918,.007,.029,returnPaint,[.593,0,0])
    for(const s of side){
      q.box(s*.169,0,.044,.012,.143,.015,returnPaint)
      for(const t of side)screw(q,.474*s,.074*t,.023,.004,a.iron)
    }
  })
}
function sprinklers(k:Kit){
  for(const x of [-7.159,-2.571,2.019,6.61]){
    const z=1.893
    k.cyl(x,3.693,z,.06,.014,a.ash,17)
    k.cyl(x,3.686,z,.043,.01,a.nickel,16)
    k.cyl(x,3.67,z,.021,.034,a.steel,9)
    k.cyl(x,3.633,z,.0058,.041,small(a.red),8)
    for(const s of side)k.rod(x+s*.018,3.66,z,x+s*.006,3.611,z,.0046,a.brass,7)
    k.cyl(x,3.607,z,.022,.007,a.brass,14)
  }
  for(const x of [-3.174,4.773]){
    k.cyl(x,3.692,.792,.089,.016,returnPaint,22)
    k.cyl(x,3.678,.792,.072,.018,recess,20)
    k.cyl(x,3.661,.792,.069,.022,a.key,22)
    k.cyl(x,3.649,.792,.061,.013,a.shell,18)
    k.cyl(x+.041,3.641,.792,.004,.004,a.red,8)
    for(let j=0;j<10;j++){
      const t=j*pi/5
      k.box(x+.071*Math.sin(t),3.678,.792+.071*Math.cos(t),.023,.018,.006,small(a.key),t)
    }
  }
}
function header(k:Kit,text:string){
  k.box(0,2.739,.021,1.354,.242,.042,round(walnut,.004))
  k.print(0,2.739,.043,1.31,.203,label(text,'','#20352f','#e1dbb8',325,50))
  for(const s of side)screw(k,s*.66,2.739,.044,.006,bronze)
}
// Keep all eight doors closed as in V7H. Even the small cells have their
// returns, a substantial party wall and a furnished bed alcove.
function cell(b:Kit,x:number,z:number,w:number,d:number,s:number,end:boolean,n:number){
  const front=z-s*d/2,X=x-w*.24,wall=s===1?pi:0,H=2.74
  const l=x-w/2,r=x+w/2
  const returnWall=(u:number)=>{
    b.box(u,1.37,z,.13,H,d-.13,brocade)
    b.block(u,1.37,z,.13,H,d-.13,'suite-partition')
  }
  returnWall(l+.065)
  if(end)returnWall(r-.065)
  b.box(x,1.37,z+s*(d/2-.065),w,H,.13,brocade)
  b.block(x,1.37,z+s*(d/2-.065),w,H,.13,'suite-rear')
  b.box(x,2.787,z-s*.0325,w,.094,d+.065,linen)
  b.box(x,3.267,z-s*.0325,w,.866,d+.065,linen)
  b.group(x,0,front-s*.065,wall,k=>frieze(k,w,n))
  b.block(x,1.37,front-s*.035,w,H,.204,'suite-wall-'+n)
  // Shorten the plaster panels for a real rebate at the door opening.
  for(const [lo,hi] of [[l,X-.501],[X+.501,r]]){
    b.box((lo+hi)/2,1.37,front,hi-lo,H,.13,damask)
  }
  b.box(X,2.46,front,1.002,.56,.13,damask)
  for(const [lo,hi]of [[l+.003,X-.608],[X+.608,r-.003]]){
    b.group((lo+hi)/2,0,front-s*.065,wall,k=>panel(k,hi-lo))
  }
  b.group(X,0,front-s*.065,wall,k=>door(k,n,-s))
  coastalPrint(b,n,x+w*.296,front-s*.065,wall)
  sconce(b,x-w*.24+1.1516,1.728,front-s*.065,wall,n===506?0:n===501?1.06:.91)
  const head=z+s*(d/2-.32),cx=x+.27
  b.box(cx,.574,head,2.11,1.148,.115,walnut)
  b.box(cx,.219,head-1.13*s,1.83,.438,2.11,dark)
  skin(b,[cx,.438,head-1.13*s],[[1.792,2.03,.095,0],[1.851,2.108,.097,.045],
    [1.85,2.104,.097,.212],[1.767,2.006,.101,.246]],white)
  b.box(cx,.706,head-1.73*s,1.892,.049,.67,blanket)
  for(const sign of side)skin(b,[cx+.421*sign,.684,head-.427*s],
    [[.584,.403,.114,0],[.729,.489,.15,.076],[.611,.416,.117,.132],[.425,.243,.08,.144]],white)
  b.box(cx-1.265,.306,head-.364*s,.526,.612,.542,walnut)
  b.box(cx-1.265,.628,head-.364*s,.561,.032,.58,cherry)
  tableLamp(b,cx-1.265,.644,head-.364*s,n===501?.37:0)
  if(d>4.7)b.box(x+.468,.435,front+s*.462,1.61,.87,.505,walnut)
}
export function guest(b:Kit){
  for(let i=0;i<4;i++)cell(b,(i-1.5)*4.59,6.17,4.59,5.36,1,i===3,501+2*i)
  for(let i=0;i<2;i++){
    cell(b,-7.298+3.662*i,-5.31,3.662,6.97,-1,i===1,502+2*i)
    cell(b,3.636+3.662*i,-3.612,3.662,3.65,-1,i===1,506+2*i)
  }
  // V7H holds two secondary passages. The low rail on the back of the
  // short north row runs parallel to the daylight cut into the atrium.
  b.group(3.636+3.662*.5,0,-5.437,pi,k=>panel(k,7.324))
  b.group(-1.805,0,-5.31,pi/2,k=>panel(k,6.84))
  b.group(1.805,0,-3.612,-pi/2,k=>panel(k,3.52))
  b.group(7.298+1.831,0,-3.612,pi/2,k=>panel(k,3.52))
  sconce(b,-1.805,1.728,-5.883,pi/2,.79)
  sconce(b,1.805,1.728,-3.28,-pi/2,.84)
  sprinklers(b)
  b.group(-9.30,0,0,pi/2,k=>header(k,'F   /   SOUTH STAIR'))
  b.group(9.35,0,1.75,-pi/2,k=>header(k,'05   /   NIGHT DESK'))
  carpet(b)
  cart(b,-6.47,2.78,.04,true)
  b.group(-6.47,0,2.78,.04,handTowel)
  // Seven rose centres span the main row. Two cooler replacements
  // flank the linen cart and the opening to the court. The stair-side
  // diffuser kept its original, wider distribution.
  for(const [x,p,c] of [[-6.45,.269,0xffedd9],[-4.005,.158,0xffdbab],[-1.56,.116,0xffe5c5],
      [.85,.281,0xe2efff],[3.26,.139,0xffdcac],[5.435,.187,0xffedca],[7.61,.114,0xffd3a5]])
    pendant(b,x,.79,3.7,.52,p,c,x>-6,true)
  pendant(b,0,-5.747,3.7,.52,.299,0xfff1d4,true)
  pendant(b,5.628,-7.211,3.7,.52,.067,0xffdec5,true)
  // The raised strip beside the entrance leads back into the corridor.
  b.group(0,0,-8.927,0,k=>{
    k.box(0,2.68,0,1.504,.244,.054,walnut)
    k.print(0,2.68,.028,1.462,.199,label('BANQUET ROOM','','#17352b','#d9bd7d',381,61))
  })
  b.group(9.318,0,-7.35,-pi/2,k=>{
    k.box(0,2.669,0,1.295,.253,.074,walnut)
    k.print(0,2.669,.038,1.23,.222,label('188    COURT','','#25342d','#efcb88',363,72))
  })
}
