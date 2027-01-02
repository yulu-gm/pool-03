import * as T from 'three'
import type { Kit, XYZ } from '../../shared/kit'
import { graphic, line, fill, type, stain } from '../../../print'
import { api as a, up, side, pi, out, along, round, small, skin, label, nicks, screw, tube, ring, turned } from './shop'

const keyPitch=.019
const letterRows=[
  ['MR:1.25','1','2','3','4','5','6','7','8','9','0','–','=','←:1.75'],
  ['TAB:1.5','Q','W','E','R','T','Y','U','I','O','P','[',']','¶:1.5'],
  ['CAPS:1.75','A','S','D','F','G','H','J','K','L',';',"'","RET:2.25"],
  ['SHIFT:2.25','Z','X','C','V','B','N','M',',','.','/','SHIFT:2.75'],
  ['REP:2','INDEX:1.5',' :8','CODE:1.5','SET:2']
]
type Key={x:number;z:number;width:number;legend:string}
const keys:Key[]=[]
for(const [row,letters] of letterRows.entries()){
  let x=-7.5*keyPitch
  for(const token of letters){
    const [legend,count]=token.split(':')
    const width=keyPitch*Number(count||1)
    keys.push({x:x+width*.5,z:(row-2)*keyPitch,width,legend})
    x+=width
  }
}
const caps=graphic('office-keytops',640,216,(g,w,h)=>{
  fill(g,'#625e50',0,0,w,h)
  for(const k of keys){
    const x=w*(k.x/.29+.5),y=h*(k.z/.098+.5),s=w*k.width/.29
    const c=k.legend.length===1?'#dcd2b7':'#818e81'
    fill(g,c,x-s*.5+2,y-19,s-4,37)
    line(g,'#938670',3,x-s*.5+3,y+16,x+s*.5-3,y+16)
    line(g,'#fff5d5',1.7,x-s*.5+6,y-13,x+s*.5-6,y-13)
    type(g,k.legend,x,y,k.legend.length===1?20:14,'#302e29',s-14,'bold monospace')
  }
  stain(g,w,h,.044)
})
// Four sloping faces per key and a top, all sharing the same print atlas
// region. Widths of the modifiers and carriage return remain independent.
function mouldKeys(compact=false){
  const ps:number[]=[],uv:number[]=[],ix:number[]=[]
  function vertex(x:number,y:number,z:number) {
    ps.push(x,y,z);uv.push(.5+x/.29,.5-z/.098)
  }
  // The shallow duplicating-room decks have one bevel instead of two.
  // Both moulds use the same pitch, key top and printed key chart.
  const rows=compact?[[0,.0006],[.0118,.0032]]:[[0,.0006],[.010,.0023],[.0118,.0032]]
  const top=4*(rows.length-1)
  for(const {x,z,width} of keys){
    const first=ps.length/3
    for(const [h,inset] of rows){
      const l=width*.5-inset,d=keyPitch*.5-inset
      for(const [u,v] of [[-l,d],[l,d],[l,-d],[-l,-d]])vertex(x+u,h,z+v)
    }
    for(let i=0;i<top;i++){
      const u=first+i,v=first+(i%4===3?i-3:i+1)
      ix.push(u,v,u+4,v,v+4,u+4)
    }
    const u=first+top
    ix.push(u,u+1,u+2,u,u+2,u+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(ps,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}
const keyShape=mouldKeys(),compactShape=mouldKeys(true)
export function keyboard(b:Kit,x:number,y:number,z:number,slope=0,compact=false){
  b.box(x,y-.005,z,.302,.012,.11,a.ink,[slope,0,0])
  b.mesh(compact?compactShape:keyShape,x,y+.001,z,{mat:'plastic',color:0xfff8ef,mark:caps,density:0,rough:.49},[slope,0,0])
}

const outbox=graphic('office-machine-letter',392,308,(g,w,h)=>{
  g.save()
  g.scale(1.4,1.4)
  fill(g,'#e5dec7',0,0,w,h)
  type(g,'P O R T   A L D E R',140,24,17,'#435666',238,'bold serif')
  type(g,'AQUATICS   •   OPERATIONS',140,44,12,'#44463f',226,'monospace')
  line(g,'#747262',1,19,63,261,63)
  const body=['JULY 17, 1998','TO: NIGHT SUPERVISOR','','Re: Service stair C','The latch will not release.','Return the check to the']
  for(const [i,s]of body.entries())type(g,s,22,80+i*23,13,'#383733',237,'monospace','left')
  stain(g,w,h,.08)
  g.restore()
})

// A sheet leaves the rubber platen vertically before its unsupported leading
// edge bends back, with a small crosswise scallop caused by the feed rollers.
const letter=(()=>{
  const sheet=new T.PlaneGeometry(.215,.178,10,16)
  const {position:v,uv}=sheet.attributes
  for(let i=0;i<v.count;i++){
    const t=uv.getY(i),u=uv.getX(i)
    const crease=.0041*Math.sin(5.7*u+1.1)*t+.004*Math.pow(u*t,6)
    v.setY(i,.14+.18*t-.009*t**5)
    v.setZ(i,-.069-.008*t-.044*t**3+crease)
  }
  sheet.computeVertexNormals()
  const rear=sheet.clone(),ix=rear.index!
  for(let i=0;i<ix.count;i+=3){
    const l=ix.getX(i)
    ix.setX(i,ix.getX(i+1));ix.setX(i+1,l)
  }
  rear.computeVertexNormals()
  return {sheet,rear}
})()
const ruler=graphic('office-carriage-stop',422,28,(g,w,h)=>{
  fill(g,'#dacfa9',0,0,w,h)
  for(let i=0;i<=80;i++){
    const x=11+i*5
    line(g,'#312c23',1.4,x,h,x,i%5===0?14:21)
    if(i%10===0)type(g,String(i),x,7,12,'#392e21',20,'bold monospace')
  }
})

export function typewriter(b:Kit,loaded=true,index=0,sheet=outbox){
  const paint=index%3===1?a.sage:a.abs
  for(const s of side)for(const t of side)b.cyl(.166*s,.005,.135*t,.017,.01,a.ink,9)
  skin(b,[0,0,0],[[.397,.333,.021,.009],[.424,.35,.02,.025],[.422,.343,.021,.046]],a.rim)
  skin(b,[0,0,0],[[.424,.344,.019,.045],[.422,.349,.018,.052],[.412,.34,.017,.063]],paint)
  skin(b,[0,0,-.069],[[.414,.211,.016,.061],[.403,.211,.017,.102],[.392,.205,.023,.13]],paint)
  b.box(0,.128,-.076,.352,.013,.072,a.black)
  b.cyl(0,.133,-.091,.024,.349,a.ink,22,along)
  for(const s of side){
    b.cyl(s*.188,.133,-.091,.008,.061,a.steel,10,along)
    b.cyl(s*.211,.133,-.091,.027,.023,a.blacktop,22,along)
    b.cyl(s*.224,.133,-.091,.019,.004,a.rim,16,along)
    b.cyl(s*.227,.133,-.091,.006,.003,a.steel,9,along)
    b.box(s*.184,.133,-.091,.011,.049,.054,round(a.iron,.005))
    for(let j=0;j<15;j++){
      const angle=2*j*pi/15
      b.cyl(s*.21,.133+.027*Math.cos(angle),-.091+.027*Math.sin(angle),.0015,.019,
        small(a.ink),5,along)
    }
    skin(b,[s*.186,.063,.089],[[.047,.144,.006,0],[.042,.139,.008,.013],
      [.034,.122,.008,.035],[.031,.113,.007,.038]],paint,[-pi/2+.228,0,0])
  }
  b.box(0,.071,.096,.325,.023,.118,a.iron,[.151,0,0])
  keyboard(b,0,.089,.096,.151)
  b.box(0,.136,-.118,.292,.012,.054,a.iron,[-.76,0,0])
  b.rod(-.186,.147,-.084,-.193,.175,-.023,.0048,a.steel)
  b.rod(-.193,.175,-.023,-.211,.174,.017,.0048,a.nickel)
  b.box(-.218,.174,.024,.034,.012,.024,round(a.iron,.003),[.012,-.30,.08])
  b.box(-.186,.151,-.089,.018,.017,.026,a.rim)
  b.box(.159,.161,-.117,.01,.041,.012,a.nickel,[-.25,0,0])
  b.box(.16,.182,-.123,.021,.011,.023,round(a.ink,.004))
  if(loaded){
    b.mesh(letter.sheet,.009,0,0,{mat:'paper',color:0xffffff,mark:sheet,density:0})
    b.mesh(letter.rear,.009,0,0,a.paper)
  }
  b.rod(-.166,.15,-.061,.166,.15,-.061,.0032,a.nickel,8)
  for(const s of side){
    b.cyl(s*.078,.15,-.061,.009,.022,a.ink,10,along)
    b.box(.165*s,.139,-.063,.008,.025,.014,a.steel)
    b.box(.165*s,.151,-.064,.012,.007,.011,a.nickel)
    b.box(s*.028,.141,-.051,.044,.011,.015,a.iron)
    b.box(s*.009,.146,-.056,.003,.018,.006,a.nickel)
    b.box(s*.053,.155,-.043,.016,.008,.01,a.red)
    screw(b,s*.171,.034,.1737,.0035)
  }
  b.box(0,.145,-.047,.295,.018,.013,round(a.rim,.002))
  b.print(0,.146,-.0401,.281,.014,ruler)
  b.box(0,.126,-.013,.322,.019,.053,round(a.iron,.005))
  b.print(.122,.136,-.012,.07,.022,label('ELECTRIC  12','','#222320','#dad0ba',121,33),up)
  for(let j=0;j<12;j++)b.box(-.152+.009*j,.136,-.012,.004,.002,.031,small(a.black))
  b.box(-.159,.082,.147,.015,.026,.028,a.red,[.14,0,0])
  b.box(0,.048,.173,.236,.009,.004,a.steel)
  b.box(.141,.046,.172,.029,.008,.004,a.red)
  nicks(b,.039,.048,.175,.098,26,small(a.iron))
  nicks(b,-.125,.032,.174,.052,15,small(a.rim))
  nicks(b,-.031,.057,.171,.063,39,small(a.stone))
  tube(b,[[.151,.028,-.161],[.173,.012,-.21],[.171,.004,-.245],[.095,.004,-.296],
    [.068,.003,-.316],[.063,-.017,-.317]],.0037,small(a.ink),14,6)
  b.cyl(.063,.001,-.317,.016,.004,a.rim,11)
}

const crt=graphic('office-vdu',389,290,(g,w,h)=>{
  fill(g,'#272a25',0,0,w,h)
  const wash=g.createLinearGradient(0,0,100,h)
  wash.addColorStop(0,'#526159');wash.addColorStop(.55,'#2c3a35');wash.addColorStop(1,'#18211c')
  g.fillStyle=wash;g.beginPath();g.roundRect(4,4,w-8,h-8,22);g.fill()
  for(let y=8;y<h-8;y+=3)fill(g,'#10251f33',10,y,w-20,.94)
  for(const [i,s]of ['PARKS / ADMIN','LAST LOGIN    07-17-98','EXT 041','','NO CARRIER','_'].entries()){
    type(g,s,26,43+i*26,18,'#93b89b',320,'monospace','left')
  }
})
const tubeFace=(()=>{
  const g=new T.PlaneGeometry(.301,.226,12,10)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,.012-.247*p.getX(i)**2-.37*p.getY(i)**2)
  g.computeVertexNormals();return g
})()
export function terminal(b:Kit,full=true){
  b.box(0,.051,-.064,.418,.102,.395,round(a.abs,.007))
  b.box(0,.055,.134,.411,.09,.012,round(a.key,.004))
  b.box(.087,.061,.141,.172,.053,.005,a.stone)
  b.box(.087,.064,.145,.128,.007,.004,a.ink)
  b.box(.142,.048,.145,.031,.01,.008,a.abs)
  b.print(-.058,.056,.141,.071,.024,label('PA • 486','','#273733','#d8dcc7',95,32))
  for(let i=0;i<7;i++)b.box(-.183+.009*i,.056,.142,.004,.04,.004,small(a.rim))
  b.cyl(0,.112,-.046,.117,.02,a.rim,20)
  b.cyl(0,.131,-.046,.095,.022,a.stone,16)
  skin(b,[0,.295,-.037],[[.248,.213,.029,-.255],[.28,.25,.034,-.236],[.38,.303,.017,-.066],
    [.386,.316,.019,.127]],a.abs,0,4)
  skin(b,[0,.295,-.037],[[.385,.315,.018,.128],[.39,.32,.019,.137],
    [.39,.32,.018,.176],[.381,.311,.015,.184]],a.key,0,4)
  skin(b,[0,.308,.147],[[.339,.26,.018,0],[.335,.256,.017,.009],
    [.301,.228,.017,.006]],a.iron,0,4,false)
  b.mesh(tubeFace,0,.308,.151,{mat:'plastic',color:0xeae7d7,mark:crt,rough:.19,shadow:false})
  for(let i=0;i<4;i++)b.cyl(.072+i*.023,.161,.151,.006,.011,a.stone,10,out)
  b.print(-.116,.163,.148,.074,.019,label('VDT   14','','#555c52','#e9e1cc',109,28))
  if(!full)return
  for(let i=0;i<14;i++)b.box((i-6.5)*.016,.454,.047,.007,.003,.063,small(a.iron))
  b.box(0,.011,.262,.345,.021,.138,round(a.abs,.006))
  keyboard(b,0,.023,.261)
  b.box(.273,.0015,.248,.136,.003,.171,a.teal)
  skin(b,[.282,.003,.247],[[.062,.095,.023,.002],[.066,.099,.027,.015],[.054,.073,.025,.034],
    [.026,.051,.012,.04]],a.abs)
  b.box(.282,.036,.219,.002,.003,.032,small(a.iron))
  tube(b,[[.282,.019,.202],[.32,.008,.097],[.366,.005,.012],[.353,.006,-.234],[.18,.051,-.263]],.0032,a.stone)
  tube(b,[[-.138,.013,.197],[-.249,.009,.116],[-.238,.004,-.197],[-.12,.049,-.265]],.0037,a.iron)
}

export function phone(b:Kit){
  const s=a.blacktop
  skin(b,[0,0,0],[[.204,.193,.02,.003],[.238,.214,.022,.012],[.236,.214,.02,.038],[.223,.201,.021,.053]],s)
  b.box(0,.059,.001,.187,.041,.143,round(s,.011),[.154,0,0])
  b.box(0,.078,.016,.092,.004,.104,a.ink,[.154,0,0])
  for(const [i,char] of [...'123456789*0#'].entries()){
    const x=(i%3-1)*.029,z=.016+(Math.floor(i/3)-1.5)*.024,y=.083-.155*(z-.016)
    b.box(x,y,z,.025,.009,.021,round(a.abs,.002),[.154,0,0])
    b.print(x,y+.0049,z+.0008,.021,.017,label(char,'','#ddd6bd','#25251f',39,34),[-pi*.5+.154,0,0])
  }
  b.print(.07,.0774,.019,.042,.075,label('041','FRONT','#e2d8b5','#332d28',102,86),[-pi*.5+.154,0,0])
  for(const sign of side){
    b.box(sign*.067,.087,-.067,.027,.084,.068,round(s,.008))
    b.box(sign*.067,.122,-.098,.023,.029,.022,round(s,.007))
    const x=sign*.111
    turned(b,[x,.114,-.066],[[0,-.034],[.033,-.034],[.038,-.027],[.038,.004],[.031,.019],
      [.023,.023],[0,.024]],s,20,[.022,0,sign*.088])
    ring(b,[x,.096,-.066],.038,.0018,a.iron)
  }
  tube(b,[[-.114,.119,-.066],[-.077,.134,-.066],[-.05,.14,-.066],[.05,.14,-.066],
    [.077,.134,-.066],[.114,.119,-.066]],.018,s,21,12)
  // Helix follows the receiver cord over the edge and settles on the desk.
  const path=new T.CatmullRomCurve3([[-.141,.11,-.055],[-.181,.073,-.014],[-.203,.015,.027],
    [-.239,.011,.008],[-.257,.011,-.053],[-.223,.011,-.108],[-.173,.012,-.119],[-.105,.026,-.088]].map(p=>new T.Vector3(...p)))
  const n=148, {normals,binormals}=path.computeFrenetFrames(n,false)
  const points:XYZ[]=[]
  for(let i=0;i<=n;i++){
    const t=i/n,f=t*pi*36,r=.0073*Math.min(1,14*t,14*(1-t))
    points.push(path.getPointAt(t).addScaledVector(normals[i],r*Math.cos(f)).addScaledVector(binormals[i],r*Math.sin(f)).toArray())
  }
  tube(b,points,.00205,small(a.ink),154,5)
  tube(b,[[.05,.025,-.096],[.071,.003,-.129],[.132,.003,-.15],[.144,-.01,-.162]],.003,small(a.ink),11,5)
  b.cyl(.144,.001,-.161,.014,.004,a.iron,10)
}
