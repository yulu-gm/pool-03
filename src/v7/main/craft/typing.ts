import * as T from 'three'
import type {Kit,XYZ} from '../../shared/kit'
import {graphic, fill, line, type, stain, border, type Mark} from '../../../print'
import {api as a, round, paint, small, screw, skin, tube, out, along, side, up, pi, label, nicks} from './shop'
import {pile, drape, stockForm, pencil, penCup} from './paper'
import {typewriter} from './machines'
import {glaze, rub, touch} from './occupation/wear'

const ink='#3b3b36',blue='#294764',red='#893c2e'
const maintenance=graphic('pa-lamp-stock',286,231,(g,w,h)=>{
  fill(g,'#d7cec1',0,0,w,h)
  type(g,'MATERIAL REQUEST',w/2,18,18,ink,239,'bold monospace')
  type(g,'PARKS  /  FACILITIES',w/2,37,11,blue,210,'bold serif')
  line(g,ink,2,17,53,269,53)
  type(g,'17 JUL 1998',68,67,13,ink,97,'monospace')
  type(g,'No 01352',229,67,14,red,76,'bold serif')
  for(let i=0;i<5;i++)line(g,'#887963',1,17,83+24*i,269,83+24*i)
  for(const x of [17,62,269])line(g,'#887963',1,x,83,x,179)
  for(const [j,s] of ['QTY','12',' 3',' 1'].entries()){
    type(g,s,37,95+j*24,13,j?blue:ink,38,'monospace')
    type(g,['DESCRIPTION','LAMP / 4 FT CW','BALLAST, 2 LAMP','COVER, PRISMATIC'][j],69,95+j*24,13,j?blue:ink,193,'monospace','left')
  }
  type(g,'For use in East Hall',18,206,15,blue,250,'monospace','left')
  stain(g,w,h,.072)
})
const handover=graphic('pa-night-handover',315,252,(g,w,h)=>{
  fill(g,'#e0d7bd',0,0,w,h)
  type(g,'Port  Alder  Municipal  Baths',w/2,24,21,'#384e4c',266,'bold serif')
  type(g,'P A R K S    &    R E C R E A T I O N',w/2,49,12,ink,250,'monospace')
  line(g,'#575e4b',2,23,66,292,66)
  for(const [j,s] of ['17 JUL 1998     /    23:00','SHIFT CHANGE   -   GATE 03','','Swim team left at 21:30.','Two towels still out.','One staff meal held for'].entries())
    type(g,s,24,87+j*26,16,ink,266,'monospace','left')
  stain(g,w,h,.066)
})
const roughCopy=graphic('pa-night-carbon',208,264,(g,w,h)=>{
  fill(g,'#b2c3b6',0,0,w,h)
  type(g,'END OF SHIFT',104,21,19,ink,178,'bold monospace')
  type(g,'JUL 17     /     GATE 03',104,41,11,ink,180,'monospace')
  for(let j=0;j<10;j++){
    const y=55+20*j
    line(g,'#5c766f',1,11,y,197,y)
    if(j<7){
      g.save();g.translate(17,y+11);g.rotate(.022*Math.sin(j))
      type(g,['Swim team','gone by 9:30','short 2 towels','1 meal on hold','for L. Kim','','gate count  211'][j],0,0,17,blue,172,'pen:dan','left')
      g.restore()
    }
  }
  line(g,red,1,51,111,71,113)
  stain(g,w,h,.154)
})
const memo=graphic('pa-copy-note',148,121,(g,w,h)=>{
  fill(g,'#d9bd66',0,0,w,h)
  fill(g,'#bb9c4f58',0,0,w,14)
  for(const [j,s] of ['Lee,','use the last','blue sheet.','- H'].entries())type(g,s,16,22+j*27,19,blue,122,'pen:gate','left')
  stain(g,w,h,.103)
})
const repair=graphic('pa-machine-service',148,76,(g,w,h)=>{
  fill(g,'#d9b888',0,0,w,h)
  border(g,red,4,4,w-8,h-8,1.4)
  type(g,'FOR REPAIR',74,20,17,red,116)
  type(g,'Carriage sticks',74,42,16,blue,119,'pen:dan')
  type(g,'7 / 15',74,60,13,blue,100,'pen:dan')
  stain(g,w,h,.193)
})
function pin(k:Kit,x:number,y:number,w:number,h:number,art:Mark,angle:number){
  drape(k,[x,y,-.443],w,h,art,[0,0,angle])
  const u=x-(h*.5-.018)*Math.sin(angle),v=y+(h*.5-.018)*Math.cos(angle)
  k.cyl(u,v,-.44,.002,.013,small(a.steel),7,out)
  k.cyl(u,v,-.435,.008,.009,small(x<.1?a.red:a.brass),9,out)
}

// A disabled station has a zippered cover and its lead tied up. Omit the
// hidden keyboard and carriage. The base and rubber feet still show below it.
function stored(k:Kit){
  for(const s of side)for(const t of side)k.cyl(.166*s,.005,.135*t,.017,.01,a.ink,9)
  skin(k,[0,0,0],[[.397,.333,.021,.009],[.424,.35,.02,.025],[.422,.343,.021,.046]],a.rim)
  const contour=[[-.19,.023],[-.184,.115],[-.179,.146],[-.162,.167],
    [-.118,.179],[-.083,.177],[-.052,.169],[-.022,.155],[.057,.134],
    [.136,.113],[.167,.104],[.18,.089],[.183,.061],[.19,.022]]
  const cols=18,rows=contour.length
  function seam(i:number,j:number):XYZ{
    const [z,h]=contour[j],u=i/cols*2-1,fold=Math.sin(21*u+z*9)+.38*Math.cos(13*u-z*11)
    const v=(1-u*u)
    return [u*(.227+.002*Math.cos(41*z)+.007*(h<.04?1:0)),
      h+.0022*v*fold-.006*v-.007*Math.abs(u)**8,
      z+.0032*fold*Math.sin(7*z)**4]
  }
  const fabric=paint('vinyl',0x546663,.64)
  const hood=new T.PlaneGeometry(1,1,cols,rows-1),p=hood.attributes.position,tint:number[]=[]
  for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++){
    const point=seam(i,j)
    p.setXYZ((cols+1)*j+i,...point)
    const wear=Math.sin(i*7.15+j*.61)*.04+Math.pow(Math.abs(i/cols*2-1),5)*.17
    const tintAt=.88+wear+(j===4?.16:0)
    tint.push(tintAt+wear*.4,tintAt,tintAt)
  }
  hood.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  hood.computeVertexNormals()
  k.mesh(hood,0,0,0,{...fabric,density:24})
  for(const s of side){
    const edge=contour.map((_,j)=>seam(s>0?cols:0,j))
    const g=new T.BufferGeometry(),ix:number[]=[]
    for(let j=0;j<rows;j++){
      const q=(j+1)%rows
      ix.push(j,s>0?q:rows,s>0?rows:q)
    }
    g.setAttribute('position',new T.Float32BufferAttribute([...edge,[s*.227,.094,-.037]].flat(),3))
    g.setIndex(ix);g.computeVertexNormals()
    k.mesh(g,0,0,0,fabric)
    tube(k,edge,.0021,small(a.ink),24,5)
    k.rod(...edge[0],...edge[edge.length-1],.002,small(a.ink),6)
  }
  tube(k,Array.from({length:cols+1},(_,i)=>seam(i,rows-1)),.0022,small(a.ink),27,5)
  // Twin piping and a dull zipper pull at the right-hand corner.
  const [zipX,zipY,zipZ]=seam(cols,rows-3)
  tube(k,contour.map((_,j)=>seam(cols,j)).map(([x,y,z])=>[x-.004,y,z+.001]),.001,small(a.stone),24,5)
  k.box(zipX,zipY,zipZ,.011,.01,.007,round(a.rim,.002))
  k.box(zipX+.004,zipY-.01,zipZ+.005,.007,.02,.002,round(a.steel,.001),[-.298,0,.366])
  // Coiled three-conductor cord with a friction wrap and a moulded plug.
  const cable=small(a.ink)
  tube(k,[[.148,.019,-.171],[.213,.005,-.237],[.327,.004,-.193],[.396,.004,-.111]],.0034,cable,12,6)
  const loop:XYZ[]=[]
  for(let j=0;j<=38;j++){
    const t=pi*j/9
    loop.push([.396+.062*Math.sin(t),.004+.0005*j,-.033-.078*Math.cos(t)])
  }
  tube(k,loop,.0034,cable,49,6)
  k.box(.334,.01,-.037,.011,.02,.019,a.manila)
  tube(k,[loop[38],[.481,.009,-.039],[.457,.005,.079],[.42,.01,.124]],.0035,cable,13,7)
  k.box(.42,.012,.142,.031,.024,.041,round(a.blacktop,.005))
  for(const s of side)k.box(.42+s*.006,.012,.17,.002,.007,.017,a.brass)
  k.cyl(.42,.006,.172,.0028,.02,a.steel,8,out)
  k.group(-.019,.001,.276,.161,q=>{
    q.box(0,0,0,.151,.002,.078,a.manila)
    q.print(0,.0014,0,.148,.076,repair,up)
    q.cyl(-.067,.0018,0,.003,.001,a.brass,8)
    tube(q,[[-.067,.002,0],[-.098,.002,-.031],[-.146,.013,-.089],[-.109,.019,-.116]],.0013,small(a.red),10,5)
  })
}

// A tilt-back copy holder, line finder and carbon draft. Local V points up
// the slope so that the ledge, paper, clip and slider stay in parallel planes.
function copyHolder(k:Kit){
  const tilt=-.423,c=Math.cos(tilt),s=Math.sin(tilt)
  const y=(v:number,n=0)=>.183+v*c-n*s,z=(v:number,n=0)=>v*s+n*c
  const metal=round(a.lake,.002)
  function sheet(x:number,v:number,n:number,w:number,h:number,d:number,mat=metal){
    k.box(x,y(v,n),z(v,n),w,h,d,mat,[tilt,0,0])
  }
  for(const t of side){
    k.box(t*.094,.006,-.027,.025,.012,.264,round(a.rim,.005))
    k.rod(t*.094,.007,-.148,t*.094,y(.068,-.011),z(.068,-.011),.0052,a.iron,9)
    k.rod(t*.094,.006,.078,t*.094,y(-.128,-.01),z(-.128,-.01),.0052,a.steel,9)
    for(const v of [-.128,.068])sheet(t*.094,v,-.008,.026,.029,.012,a.iron)
  }
  sheet(0,0,0,.253,.338,.006)
  sheet(0,-.144,.012,.25,.005,.032)
  sheet(0,-.141,.026,.249,.008,.004)
  sheet(0,-.001,.005,.22,.28,.003,a.paper)
  drape(k,[0,y(-.001,.007),z(-.001,.007)],.216,.279,roughCopy,[tilt,0,0],.004)
  sheet(0,.143,.008,.096,.022,.019,a.iron)
  k.cyl(0,y(.143,.019),z(.143,.019),.005,.1,a.steel,10,along)
  sheet(0,.131,.011,.099,.017,.006,a.steel)
  sheet(.12,0,.006,.012,.277,.009,a.iron)
  sheet(.12,-.029,.011,.026,.037,.014,a.sage)
  k.cyl(.12,y(-.029,.02),z(-.029,.02),.011,.012,a.blacktop,12,[pi/2+tilt,0,0])
  sheet(-.008,-.029,.014,.234,.009,.002,a.red)
  sheet(-.008,-.032,.015,.234,.002,.001,a.nickel)
}

function sortTray(k:Kit){
  const black=round(a.rim,.002)
  for(const s of side){
    for(const t of side){
      k.box(.135*s,.007,.123*t,.011,.014,.021,a.ink)
      k.rod(.142*s,.015,.123*t,.142*s,.147,.123*t-.047,.0046,a.nickel)
    }
    k.rod(.142*s,.149,-.17,.142*s,.149,.076,.0046,a.steel)
  }
  for(const j of [0,1])k.group(0,.017+.132*j,-j*.047,0,b=>{
    b.box(0,0,0,.28,.006,.359,black)
    for(const s of side){
      b.box(s*.138,.028,0,.005,.061,.358,black)
      b.cyl(s*.138,.058,0,.0036,.357,a.iron,8,out)
      b.box(s*.101,.012,.178,.078,.024,.005,black)
    }
    b.box(0,.028,-.177,.272,.059,.005,black)
    b.box(-.101,.013,.182,.062,.017,.003,a.steel)
    b.print(-.101,.013,.184,.054,.013,label(j?'TYPED':'ORIGINALS','','#caba8b','#4c392b',76,17))
    if(!j)pile(b,.001,.003,0,2,.037)
    else {
      b.box(0,.004,.015,.219,.002,.278,a.paper)
      drape(b,[.005,.0056,.021],.216,.28,stockForm(0),up,.008)
      b.rod(-.099,.007,-.105,-.098,.007,-.076,.001,small(a.nickel),6)
    }
  })
}

export function station(k:Kit,i:number,single:boolean){
  if(single){
    k.group(.068,0,.049,-.024,stored)
    pin(k,-.487,.345,.184,.24,stockForm(3),.033)
    k.print(-.238,.00063,.33,.24,.071,rub[0],up,glaze)
    return
  }
  k.group(.068,0,.049,(i-1)*.024,b=>typewriter(b,i!==1,i+3,i===0?maintenance:handover))
  if(i===0){
    // Keep the front left empty for the breaker and the cover's swing.
    pin(k,.36,.379,.203,.264,stockForm(2),-.025)
    pile(k,.594,0,.069,3,.017)
    pencil(k,.518,0,.296,1.631,a.ash)
    penCup(k,.705,0,-.293)
  }else if(i===1){
    k.group(.572,0,.016,-.087,sortTray)
    pin(k,-.172,.358,.139,.107,memo,-.12)
    pin(k,-.513,.284,.212,.268,stockForm(1),.038)
    k.group(-.413,0,-.003,.113,b=>{
      b.box(0,.001,0,.224,.002,.284,a.carbon)
      b.box(-.003,.0024,-.003,.215,.001,.279,a.paper)
      drape(b,[.003,.0034,.013],.202,.266,stockForm(0),up,.009)
    })
  }else{
    k.group(-.407,0,.021,.268,copyHolder)
    k.print(.226,.0006,.321,.242,.083,touch,up,glaze)
    pin(k,.507,.349,.167,.212,stockForm(0),-.072)
    pile(k,.557,0,-.097,2,.039)
    pencil(k,.454,0,.157,-.981)
  }
}

const slip=graphic('pa-mail-slip',176,83,(g,w,h)=>{
  fill(g,'#decfaf',0,0,w,h)
  type(g,'ROUTING SLIP',88,17,16,ink,142,'bold monospace')
  for(const y of [32,54,76])line(g,'#817857',1,9,y,167,y)
  type(g,'TO',22,43,11,ink,22,'monospace')
  type(g,'DATE',24,65,11,ink,29,'monospace')
  type(g,'Gate 03',79,43,16,blue,84,'pen:gate')
  type(g,'July 17',79,65,16,blue,89,'pen:gate')
  g.save();g.translate(138,44);g.rotate(.156)
  border(g,red,-25,-12,50,24,1.1)
  type(g,'COPY',0,0,13,red,46,'bold serif')
  g.restore();stain(g,w,h,.182)
})

// Three shallow inter-office mail pockets screwed to a shared backing rail.
// Keep the centre empty and the file mouths below the open sightline.
export function mail(b:Kit){
  b.group(17.54,1.461,15.45,pi,k=>{
    k.box(0,0,.009,1.123,.493,.018,round(a.walnut,.009))
    k.box(0,0,.02,1.082,.45,.008,a.stone)
    for(const s of side)for(const t of side)screw(k,s*.527,t*.207,.024,.006)
    for(let j=0;j<3;j++)k.group((j-1)*.348,0,.024,0,q=>{
      const tray=round(a.lake,.003)
      q.box(0,-.014,.004,.321,.367,.008,tray)
      q.box(0,-.186,.039,.322,.007,.072,tray)
      q.box(0,-.091,.072,.322,.194,.006,tray)
      q.cyl(0,.006,.073,.005,.322,a.iron,9,along)
      for(const s of side){
        q.box(s*.158,-.092,.039,.006,.197,.064,tray)
        screw(q,s*.137,.138,.008)
        screw(q,s*.136,-.161,.075)
      }
      q.box(0,-.059,.079,.145,.043,.009,a.iron)
      q.print(0,-.059,.084,.132,.033,label(['PAYROLL','PARKS','POOL 03'][j],'','#d3c7a6','#332b23',128,32))
      if(j===0){
        // String-and-button kraft envelope. The lower eyelet and string
        // overlap the flap but the fold has a real edge.
        q.group(.021,-.182,.024,0,d=>{
          d.box(0,.166,0,.251,.331,.01,a.manila)
          d.box(0,.284,.006,.252,.089,.005,round(paint('paper',0xb69562),.002))
          for(const y of [.207,.272]){
            d.cyl(0,y,.01,.014,.004,a.red,14,out)
            d.cyl(0,y,.013,.004,.003,a.brass,9,out)
          }
          for(const s of side)d.rod(s*.006,.207,.009,-s*.007,.272,.009,.0012,small(a.ink),6)
          d.print(.082,.31,.009,.055,.023,label('INTERNAL','','#d0b67b','#703823',71,21))
        })
      }
      if(j===2){
        q.box(-.012,-.039,.028,.258,.288,.035,a.manila)
        q.box(.042,.11,.038,.117,.023,.003,a.manila)
        q.box(.007,-.046,.05,.218,.271,.009,a.carbon)
        // Only the head of the slip is exposed. Sampling a full page at
        // its midpoint would assign the darkness inside the pocket to it.
        drape(q,[.006,.047,.056],.216,.105,slip,[0,0,-.038],.005)
        q.rod(-.074,.102,.058,-.073,.071,.058,.001,small(a.nickel),5)
        q.rod(-.078,.102,.058,-.074,.102,.058,.001,small(a.nickel),5)
        nicks(q,.091,-.148,.075,.079,175,small(a.rim))
      }
    })
  })
}
