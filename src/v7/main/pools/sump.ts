import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { graphic, stain } from '../../../print'
import { along, nicks, out, ring, rng, screw, small, turned } from '../craft/shop'
import { black, brass, coping, dull, glass, notice, pi, pipe, sides, solid, steel, tile, up } from './construction'
import { drawdown, waters } from './data'
import { corrosion } from './wear'

const cast:Surface={mat:'enamel',color:0x557b73,rough:.48,bevel:.006,density:10}
const cover:Surface={...cast,color:0xabb6a0,rough:.39}
const red:Surface={...cast,color:0x9f341e,rough:.267,density:7}
const iron=small({...dull,color:0x5c6359})
const dark=small({...black,color:0x272d29})
const oxide=small({mat:'rust',color:0x845034})
const gunmetal=small({...brass,color:0x9b814d,rough:.44})
const thin=small(steel)
const seam=small({...black,color:0x373e3a})
const brassLine=small({...brass,rough:.25})
const sat=(n:number)=>Math.max(0,Math.min(1,n))

// The remote bubbler senses only water above its pickup, not the pressure
// developed by the pump. Its US dial is graduated in feet of water head.
// P−1 is reflected on X. Increasing local roll is clockwise on the dial.
const level=waters.well.level-waters.well.bottom
const swing=pi*1.5
const headAngle=(depth:number)=>swing*(depth/(8*.3048)-.5)
const start=headAngle(level)
const end=headAngle(level-drawdown)
const gaugeFace=graphic('pool:02 differential',238,238,(g,w,h)=>{
  const c=w/2
  g.fillStyle='#ece6d3';g.beginPath();g.arc(c,c,c-1,0,2*pi);g.fill()
  g.textAlign='center';g.textBaseline='middle'
  for(let i=0;i<=40;i++){
    const a=swing*(i/40-.5),x=Math.sin(a),y=-Math.cos(a)
    const k=i%5===0,ink=i<3?'#993920':'#263732'
    g.strokeStyle=ink;g.lineWidth=k?3.8:1.4
    g.beginPath();g.moveTo(c+107*x,c+107*y);g.lineTo(c+(k?86:96)*x,c+(k?86:96)*y);g.stroke()
    if(k){
      g.fillStyle=ink;g.font='bold 21px Arial';g.fillText(String(i/5),c+71*x,c+71*y)
    }
  }
  g.strokeStyle='#3f7767';g.lineWidth=4;g.beginPath();g.arc(c,c,111,start-pi/2-.095,start-pi/2+.041);g.stroke()
  g.font='bold 17px Arial';g.fillStyle='#2d3935';g.fillText('FT H₂O',c,c+39)
  g.font='bold 13px Courier New';g.fillText('HEAD 02',c,c+65)
  g.fillStyle='#8c432e';g.fillRect(c-27,c+79,54,1.6)
  stain(g,w,h,.081)
})

function gauge(b:Kit){
  b.cyl(0,0,-.021,.122,.079,dark,32,out)
  b.cyl(0,0,-.066,.098,.019,iron,22,out)
  b.cyl(0,0,.026,.127,.024,dull,34,out)
  b.cyl(0,0,.039,.114,.005,gunmetal,32,out)
  b.print(0,0,.043,.219,.219,gaugeFace)
  // The dial is recessed below the compression ring. Leave 3 mm between
  // the needle and the crystal so that neither clips a slanted view.
  ring(b,[0,0,.049],.114,.009,iron,0,38)
  ring(b,[0,0,.051],.124,.005,thin,0,38)
  b.motion({key:'drain',turn:[0,0,end-start]},q=>{
    const x=-Math.sin(start),y=Math.cos(start)
    const needle=new T.CylinderGeometry(.00165,.00412,.112,5).rotateZ(start)
    q.mesh(needle,.034*x,.034*y,.049,dark)
    q.cyl(-.024*x,-.024*y,.049,.006,.003,red,8,out)
  })
  b.cyl(0,0,.050,.009,.009,gunmetal,12,out)
  b.cyl(0,0,.057,.107,.003,{...glass,rough:.12},36,out)
  for(const s of sides)screw(b,.054*s,-.007,.044,.0047)
  b.box(0,-.125,0,.052,.044,.033,iron)
  b.cyl(0,-.164,0,.023,.053,gunmetal,6)
  b.cyl(0,-.191,0,.014,.028,brass,12)
  b.cyl(0,-.226,0,.026,.051,iron,6)
}

function head(b:Kit){
  // A cast split case sits on its own packing gland. The geared shaft
  // passes through two stub bearings before it engages the hand wheel.
  b.cyl(0,1.226,-.34,.202,.025,dark,24)
  b.cyl(0,1.254,-.34,.222,.047,cast,24)
  for(let i=0;i<8;i++){
    const a=pi*(i+.5)/4
    b.cyl(.182*Math.cos(a),1.287,-.34+.182*Math.sin(a),.017,.024,i===6?oxide:iron,6)
  }
  b.cyl(0,1.344,-.34,.142,.141,cast,23)
  b.cyl(0,1.306,-.34,.148,.018,gunmetal,22)
  b.cyl(0,1.55,-.317,.211,.328,cast,32,out)
  for(const s of sides){
    const z=-.317+s*.154
    b.cyl(0,1.55,z,.223,.035,cast,28,out)
    b.cyl(0,1.55,z+s*.019,.205,.004,dark,26,out)
    b.cyl(0,1.55,z+s*.031,.204,.019,cast,28,out)
    b.cyl(0,1.55,z+s*.045,.134,.023,gunmetal,24,out)
    for(let i=0;i<8;i++){
      const a=i*pi/4,x=.172*Math.cos(a),y=1.55+.172*Math.sin(a)
      b.cyl(x,y,z+s*.044,.017,.006,thin,10,out)
      b.cyl(x,y,z+s*.055,.013,.017,i===6?oxide:iron,6,out)
    }
  }
  b.cyl(0,1.55,-.079,.092,.057,cast,20,out)
  b.cyl(0,1.55,-.051,.074,.015,iron,20,out)
  b.cyl(0,1.55,-.029,.043,.081,steel,18,out)
  b.cyl(0,1.55,-.546,.087,.037,cast,18,out)
  b.cyl(0,1.55,-.570,.046,.027,iron,8,out)
  b.cyl(0,1.765,-.307,.026,.032,gunmetal,6)
  b.cyl(0,1.788,-.307,.012,.018,thin,9)
  // Instrument riser. Two separate unions and a test tee allow servicing
  // without removing the cover or draining the remote line.
  const x=-.592,z=-.177
  b.cyl(x,1.224,z,.092,.021,iron,17)
  b.cyl(x,1.24,z,.066,.024,gunmetal,8)
  b.cyl(x,1.625,z,.022,.801,dull,13)
  b.cyl(x,1.338,z,.038,.094,cast,12)
  b.cyl(x,1.377,z,.041,.025,gunmetal,8)
  b.group(x,2.235,z,0,gauge)
  for(const y of [1.33,1.709]){
    b.cyl(x,y,z,.03,.026,gunmetal,8)
    if(y<1.6)b.cyl(x,y,z-.042,.024,.074,gunmetal,7,out)
    else b.box(-.367,y,z,.49,.025,.034,dull)
  }
  pipe(b,[[x,1.33,z-.059],[x,1.33,-.543],[-.399,1.33,-.543],[-.399,1.207,-.543]],.008,brassLine,.03,7)
  b.cyl(-.399,1.228,-.543,.016,.031,gunmetal,6)
  b.cyl(x,1.711,z,.033,.044,cast,10)
  screw(b,x,1.711,z+.032,.007,gunmetal)
}

// Cast enamel chips are localized where a wet hand repeatedly crosses
// the front of the rim. The exposed grey metal does not span its back.
function wheel(b:Kit){
  const rand=rng(501),marks=[1.116,2.331,4.908]
  const rim=new T.TorusGeometry(.572,.039,12,96),colors:number[]=[]
  const p=rim.attributes.position
  for(let j=0;j<p.count;j++){
    const a=Math.atan2(p.getY(j),p.getX(j)),d=p.getZ(j)/.039
    const stain=marks.reduce((n,f)=>n+Math.exp(-78*(1-Math.cos(a-f))),0)
    const value=.96+.038*Math.sin(a*7.23)+.056*rand()-.14*stain*(1-d)
    colors.push(sat(value),sat(value*.96),sat(value*.84))
  }
  rim.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  b.mesh(rim,0,1.55,0,red)
  for(const centre of marks)for(let j=0;j<3;j++){
    const s=centre-.12+.13*rand(),len=.045+.113*rand()
    const g=new T.PlaneGeometry(1,1,10,2),p=g.attributes.position
    const top=.77+rand()*1.58
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)+.5,a=s+u*len
      const t=top+Math.sin(u*4)*.104+p.getY(i)*(.09+.3*rand())*(.17+Math.sin(u*pi))
      const radius=.0394+.00011*j,r=.572+radius*Math.cos(t)
      p.setXYZ(i,r*Math.cos(a),r*Math.sin(a),radius*Math.sin(t))
    }
    g.computeVertexNormals()
    b.mesh(g,0,1.55,0,j===0?iron:j===1?oxide:thin)
  }
  for(let i=0;i<6;i++){
    const a=i*pi/3
    const spoke=new T.CylinderGeometry(.017,.032,.473,12)
    spoke.scale(.83,1,.88).rotateZ(a-pi/2)
    b.mesh(spoke,.322*Math.cos(a),1.55+.322*Math.sin(a),-.005,red)
    b.ball(.553*Math.cos(a),1.55+.553*Math.sin(a),-.004,.029,red,9)
  }
  turned(b,[0,1.55,0],[[.06,-.054],[.102,-.043],[.114,-.032],[.114,.023],[.104,.038],[.08,.042]],red,25,out)
  b.cyl(0,1.55,.042,.08,.011,red,25,out)
  b.cyl(0,1.55,.052,.054,.009,iron,21,out)
  b.cyl(0,1.55,.067,.044,.025,gunmetal,6,out)
  b.cyl(0,1.55,.084,.025,.011,thin,16,out)
  b.box(0,1.55,.090,.035,.005,.002,black,[0,0,.188])
  b.cyl(.566,1.55,.046,.034,.034,iron,12,out)
  b.cyl(.566,1.55,.088,.016,.091,steel,12,out)
  turned(b,[.566,1.55,.104],[[.011,-.018],[.029,-.011],[.032,.004],[.023,.024],[.029,.087],
    [.035,.122],[.034,.138],[.026,.151],[.005,.154],[0,.154]],dark,15,out)
  for(let i=0;i<3;i++)ring(b,[.566,1.55,.213+i*.009],.034,.002,iron,0,15)
}

function riser(b:Kit,sign:number){
  const x=sign*.595
  // Cast flange, elastomer joint, slip nut and foot studs. The galvanized
  // elbow turns on a drawn centreline, never on a pair of intersecting boxes.
  b.cyl(x,.518,.295,.067,.511,dull,20)
  b.cyl(x,.272,.295,.127,.018,seam,18)
  b.cyl(x,.296,.295,.127,.036,cast,20)
  b.cyl(x,.331,.295,.081,.037,cast,18)
  for(let j=0;j<6;j++){
    const a=j*pi/3,u=x+.103*Math.cos(a),v=.295+.103*Math.sin(a)
    b.cyl(u,.317,v,.015,.006,j===2?oxide:iron,9)
    b.cyl(u,.329,v,.012,.018,j%4===0?oxide:thin,6)
    b.cyl(u,.341,v,.006,.007,iron,6)
  }
  // Flexible coupling. The rubber bellows bear against the two faces.
  // Limit rods tie the flanges together without passing through the pipe.
  b.cyl(x,.738,.295,.078,.077,dark,19)
  for(const h of [.723,.747])b.cyl(x,h,.295,.081,.012,iron,20)
  for(const y of [.687,.792]){
    b.cyl(x,y,.295,.101,.043,cast,22)
    b.cyl(x,y+.013,.295,.102,.006,gunmetal,22)
    b.cyl(x,y+(y>.7?.022:-.022),.295,.086,.009,iron,19)
  }
  for(let j=0;j<4;j++){
    const a=(j+.5)*pi/2,u=x+.089*Math.cos(a),v=.295+.089*Math.sin(a)
    b.cyl(u,.7395,v,.005,.192,iron,8)
    for(const s of sides){
      b.cyl(u,.7395+s*.0755,v,.0105,.004,thin,10)
      b.cyl(u,.7395+s*.084,v,.009,.013,j===1&&s<0?oxide:gunmetal,6)
    }
  }
  b.cyl(x,.457,.295,.068,.063,sign<0?red:cover,18)
  pipe(b,[[x,.793,.295],[x,.945,.295],[x,.945,-.149]],.067,dull,.119,18)
  b.cyl(x,.945,-.092,.108,.041,cast,18,out)
  b.cyl(x,.945,-.068,.102,.009,black,20,out)
  b.cyl(x,.945,-.046,.094,.043,iron,8,out)
  b.cyl(x,.945,-.016,.079,.017,gunmetal,17,out)
  b.cyl(x,.568,.295,.08,.031,cast,16)
  b.box(x,.568,.072,.032,.033,.376,steel)
  b.box(x,.568,-.103,.071,.088,.028,cast)
  b.cyl(x,.568,.376,.01,.013,thin,6,out)
}

const identity=graphic('pool:02 brass',406,156,(g,w,h)=>{
  g.fillStyle='#bc9960';g.fillRect(0,0,w,h)
  g.strokeStyle='#4e422a';g.lineWidth=3;g.strokeRect(5,5,w-10,h-10)
  g.textAlign='center';g.fillStyle='#302e26'
  g.font='bold 32px Arial';g.fillText('SUMP 02    /    SLUICE',w*.5,46)
  g.fillRect(16,58,w-32,2);g.font='bold 19px Courier New'
  g.fillText('LINE  6 IN   •   MAX.  60 PSI',w*.5,91)
  g.fillText('UNIT  87-202-A    11 / 87',w*.5,124)
  stain(g,w,h,.119)
})
function service(b:Kit){
  b.box(0,.789,-.107,.518,.203,.023,gunmetal)
  b.print(0,.789,-.094,.477,.177,identity)
  corrosion(b,.199,.689,-.113,.093,.293,0,3)
  for(const s of sides)for(const t of sides){
    screw(b,.245*s,.79+t*.084,-.095,.009,iron)
    b.cyl(.502*s,.719+t*.318,-.101,.017,.011,iron,6,out)
  }
  nicks(b,.194,.682,-.115,.091,929)
  // The service cover has returns, a captive handle and a fuse recess at
  // its back. Fasteners face outward in the service aisle.
  b.group(0,.713,-.678,pi,f=>{
    f.box(0,0,.007,1.193,.738,.014,seam)
    f.box(0,-.001,.019,1.168,.711,.012,{...cast,bevel:.004})
    for(const s of sides)for(const t of sides)screw(f,s*.543,t*.315,.025,.012)
    for(let i=0;i<6;i++){
      const h=i*.049-.161
      f.box(.227,h,.026,.418,.027,.003,dark)
      f.box(.227,h+.012,.038,.427,.017,.029,cast,[-.42,0,0])
    }
    f.box(-.216,.054,.035,.36,.19,.018,iron)
    notice(f,-.216,.054,.044,.335,.161,0,'CAUTION','MOVING GEAR',true)
    for(const s of sides)f.cyl(-.453,s*.245,.052,.008,.052,thin,9,out)
    f.rod(-.453,-.245,.078,-.453,.245,.078,.008,thin,9)
  })
  for(const s of sides){
    b.box(s*.689,.682,-.428,.031,.792,.326,cast)
    b.box(s*.706,.691,-.428,.007,.67,.245,seam)
    b.box(s*.713,.691,-.428,.011,.649,.221,dull)
    for(const t of sides)b.cyl(.724*s,.691+t*.297,-.429,.014,.018,iron,6,along)
    corrosion(b,.501*s,.392,-.113,.111,.063,0,s+3)
  }
}

function bleeder(k:Kit){
  pipe(k,[[-.311,.799,-.127],[-.311,.799,.307],[-.305,.728,.307]],.019,brassLine,.062,12)
  k.cyl(-.311,.799,-.084,.039,.064,gunmetal,8,out)
  k.cyl(-.311,.799,-.032,.025,.046,iron,11,out)
  k.cyl(-.311,.799,.179,.036,.099,gunmetal,9,out)
  k.cyl(-.311,.840,.179,.017,.048,brassLine,8)
  k.box(-.311,.868,.179,.131,.014,.025,red,.224)
  k.cyl(-.311,.879,.179,.012,.009,iron,6)
  k.cyl(-.305,.737,.307,.028,.034,gunmetal,10)
  k.cyl(-.305,.714,.307,.023,.016,dull,13)
  k.cyl(-.305,.705,.307,.017,.003,dark,11)
  k.motion({key:'sumpDrop',move:[0,-.422,0]},f=>{
    f.ball(-.305,.695,.307,.0094,{...glass,color:0xc6eded},10)
    f.ball(-.302,.699,.313,.0022,{mat:'paint',color:0xc4eee4,emit:.28,shadow:false},7)
  })
  // The bleeder drips through a lift-out screen. Leave the black trap
  // visible between the crossbars and keep the original impact height.
  k.box(0,.264,.182,.734,.004,.379,dark)
  for(const s of sides){
    k.box(0,.269,.182+.178*s,.736,.012,.024,iron)
    k.box(s*.357,.27,.182,.021,.01,.333,thin)
    for(const t of sides)k.cyl(.357*s,.276,.182+.179*t,.007,.004,iron,6)
  }
  for(let i=-11;i<=11;i++)k.box(i*.03,.271,.182,.016,.008,.333,iron)
  k.print(-.272,.277,.277,.199,.188,
    graphic('pool:02 drips',131,127,(g,w,h)=>{
      const rnd=rng(311)
      g.fillStyle='rgba(45,51,43,.66)'
      for(let i=0;i<174;i++){
        const a=rnd()*pi*2,r=40*rnd()
        g.fillRect(.65*w+r*Math.sin(a),.36*h+r*Math.cos(a),.5+rnd()*4,.73+rnd()*4)
      }
    }),up,{mat:'trace',color:0xd0d7c5,rough:.18})
}

// Residue creeps a few millimetres out from the flange. Chips and
// minerals collect at the stud line rather than over the full coping.
function seal(b:Kit,s:number){
  const salt=graphic('pool:04 foot '+s,191,193,(g,w,h)=>{
    const rand=rng(511+s)
    for(let i=0;i<1250;i++){
      const a=rand()*pi*2,t=rand()
      const r=82.7+2.4*Math.sin(6*a)+t*t*11*rand()
      const x=w/2+r*Math.sin(a),y=h/2+r*Math.cos(a)
      g.fillStyle=i%3===0?'#ccb993':i%11===2?'#8a502d':'#75664e'
      g.globalAlpha=.66-t*.52
      g.fillRect(x,y,1+rand()*2.6,1+rand()*2.1)
    }
    g.globalAlpha=1
  })
  b.print(.595*s,.2628,.295,.287,.29,salt,up,{mat:'trace',color:0xffffff,rough:.78})
}

export function valve(b:Kit){
  b.group(8.77,0,9.52,0,k=>{
    solid(k,0,.121,0,1.46,.242,1.4,tile,'04-valve-plinth')
    k.box(0,.252,0,1.483,.02,1.416,coping)
    solid(k,0,.711,-.412,1.388,.899,.532,cast,'04-body')
    k.box(0,1.187,-.412,1.432,.053,.562,dull)
    k.box(0,1.156,-.412,1.406,.012,.546,seam)
    k.box(0,.721,-.139,1.301,.782,.018,dull)
    k.box(0,.721,-.123,1.244,.734,.015,cover)
    for(const s of sides){riser(k,s);seal(k,s)}
    service(k)
    head(k)
    // The ring does not change its silhouette as the shaft turns. A hidden
    // proxy contributes its shadow without freezing the spokes on the front.
    for(let i=0;i<18;i++){
      const a=i*pi/9
      k.box(.572*Math.cos(a),1.55+.572*Math.sin(a),0,.068,.199,.056,{...red,density:0,bakeOnly:true},[0,0,a])
    }
    k.motion({key:'drain',pivot:[0,1.55,0],turn:[0,0,-2.7*pi]},wheel)
    k.block(0,1.55,-.055,1.168,1.176,.09,'04-wheel')
    bleeder(k)
    // Keep the rim and tap readable from the approach. This plaque is
    // carried by its own two uprights in front of the trapped grate.
    k.box(0,.46,.49,.816,.307,.058,cast)
    notice(k,0,.461,.52,.772,.267,0,'02   DRAIN','OPEN SLOWLY',true)
    for(const s of sides){
      k.box(s*.31,.331,.489,.04,.141,.033,dull)
      k.box(s*.31,.275,.488,.091,.025,.109,cast)
      for(const a of sides)k.cyl(s*.31,.29,.488+a*.036,.008,.014,iron,6)
    }
  })
}
