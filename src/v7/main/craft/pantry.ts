import * as T from 'three'
import type {Kit, Surface, XYZ} from '../../shared/kit'
import {graphic, fill, border, type, line, stain, circle, type Mark} from '../../../print'
import {api as a, side, pi, out, up, small, round, ring, tube, turned, paint, screw, label, rng} from './shop'
import {glaze} from './occupation/wear'

// Bend the print over a cylindrical package. Avoid a floating label at both
// ends of the arc when the camera passes at arm's length.
export function wrapper(k:Kit,p:XYZ,r:number,h:number,arc:number,art:Mark,theta=0){
  const g=new T.CylinderGeometry(r,r,h,Math.max(6,Math.ceil(arc*7)),1,true,theta-arc*.5,arc)
  g.userData.lightFace=4
  k.mesh(g,...p,{mat:'paper',mark:art,color:0xffffff,shadow:false,density:0})
}

const jugWrap=graphic('pa-spring-deposit',209,68,(g,w,h)=>{
  fill(g,'#e0dfc6',0,0,w,h)
  fill(g,'#31545f',0,0,w,6)
  fill(g,'#37646c',0,h-19,w,19)
  type(g,'Clear Spring',w*.5,24,32,'#254954',w-12,'italic bold serif')
  type(g,'BOTTLED IN PORT ALDER',w*.5,43,11,'#2d4542',w-12,'bold monospace')
  type(g,'5 GAL.      DEPOSIT     $6.00',w*.5,h-10,11,'#f5eedc',w-13,'bold monospace')
  stain(g,w,h,.13)
})
const volume=graphic('pa-spring-depth',48,128,(g,w,h)=>{
  const wash=g.createLinearGradient(0,0,0,h)
  for(const [y,color]of [[0,'#a9c0bfbe'],[.012,'#145189ee'],[.033,'#5487b7b4'],[.17,'#467fa6bf'],
    [.58,'#184876cb'],[.88,'#173e73d1'],[1,'#173446ea']] as const)wash.addColorStop(y,color)
  g.fillStyle=wash;g.fillRect(0,0,w,h)
})
const glass=paint('glass',0x437c9d,.092)
function contour(k:Kit,y:number,rows:number[][],mat:Surface,n:number){
  // Keep the steep shoulder, the flat fluid surface and the little
  // upturn at the wall on separate tangent planes. They touch along
  // their actual rings. No additional surface between duplicate rows.
  if(mat.mark)rows=rows.flatMap((r,i)=>i&&i<rows.length-1?[r,r]:[r])
  const g=new T.LatheGeometry(rows.map(p=>new T.Vector2(p[0],p[1])),n,-pi)
  // Map the attenuation ramp by fluid depth, independent of the number of
  // sections needed to follow the shoulders and ribs of the carboy.
  if(mat.mark){
    // The wet rim is 5 mm above the flat centre, which would place
    // the meniscus in the neighbouring print. This ramp has no azimuth.
    const ix=g.index!.array,out:number[]=[]
    for(let i=0;i<ix.length;i+=6){
      const row=ix[i]%rows.length
      if(row%2)continue
      const count=row===rows.length-2?3:6 // one fan at the axis
      for(let j=i;j<i+count;j++)out.push(ix[j])
    }
    g.setIndex(out)
    const uv=g.attributes.uv,top=Math.max(...rows.map(([,h])=>h))
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5,rows[i%rows.length][1]/top)
  }
  k.mesh(g,0,y,0,mat)
}
export function bottle(k:Kit){
  k.cyl(0,1.096,0,.124,.022,a.rim,24)
  k.cyl(0,1.108,0,.105,.016,a.stone,24)
  ring(k,[0,1.114,0],.039,.006,a.blacktop)
  const y=1.105
  // The faceted inner shell holds 19.17 L including the push-up, leaving
  // 240 mL above a five US gallon fill. Keep the lips 3 mm thick.
  const shell=.77
  // The 5 gallon bottle is inverted. The transparent shell has a return at
  // its mouth and a recessed base. Two rolled ribs also displace the liquid.
  const sideWall=[[.044,.004],[.046,.05],[.111,.079],[.148,.098],[.168,.121],
    [.17,.141],[.176,.15],[.176,.174],[.17,.183],[.17,.229],[.176,.238],
    [.176,.263],[.17,.272],[.17,.324]].map(([r,h])=>[r*shell,h])
  const wall=[...sideWall,...[[.17,.377],[.176,.388],[.176,.412],[.17,.423],
    [.17,.443],[.163,.458],[.151,.463],[.134,.463],[.128,.451],[.108,.447],[0,.444]].map(([r,h])=>[r*shell,h])]
  const returnWall=wall.map(([x,h])=>[Math.max(0,x-.003),h-(h>.441?.003:0)])
  // Draw the inner surface first. Facing both sides of one transparent
  // sheet with the same normals gives a dark silhouette at the waterline.
  contour(k,y,returnWall.reverse(),paint('glass',0x33577f,.118),32)
  contour(k,y,[...sideWall.map(([x,h])=>[x-.004,h]),[.126,.331],[.121,.326],[.109,.326],[0,.326]],
    {...glaze,rough:.177,mark:volume},32)
  ring(k,[0,y+.328,0],.126,.0016,paint('glass',0x4688a2,.133),up,32)
  for(let i=0;i<13;i++){
    const t=1.48*Math.sin(i*1.7),r=.0009+.0012*(1+Math.cos(i*3.4))
    k.ball(.126*Math.sin(t),y+.324-.014*Math.abs(Math.cos(i*.88)),.126*Math.cos(t),r,
      paint('glass',0xaacbc9,.099),6)
  }
  contour(k,y,wall,glass,32)
  // The date band sits below the meniscus. Leave most of the bottle free
  // so that movement against the wallpaper reads through its shoulders.
  wrapper(k,[0,y+.206,0],.1316,.043,1.22,jugWrap,.174)
}

const dregs=graphic('pa-coffee-stain',118,113,(g,w,h)=>{
  const random=rng(7121)
  for(let i=0;i<370;i++){
    const t=random()*pi*2,r=36+5*(random()-.5)
    if(t>4.6&&t<5.5&&random()<.9)continue
    circle(g,i%4?'#77381c35':'#3a1e1096',w/2+r*Math.sin(t),h/2+r*Math.cos(t),.32+random()*1.42)
  }
  for(let i=0;i<11;i++)circle(g,'#5f310e75',w*(.78+.12*random()),h*(.17+.35*random()),.3+random()**2*2)
})
export function ringStain(k:Kit,x:number,y:number,z:number,s=.114){
  k.print(x,y+.00062,z,s,s,dregs,up,glaze)
}
const controls=graphic('pa-urn',203,49,(g,w,h)=>{
  fill(g,'#34322c',0,0,w,h)
  border(g,'#b0a493',2,2,w-4,h-4,1.6)
  type(g,'COMMERCIAL 12',w*.46,16,18,'#d4ccb0',w-24,'bold serif')
  type(g,'WARMER           BREW',w*.5,35,10,'#d5cfbe',w-24,'bold monospace')
  stain(g,w,h,.135)
})

export function brewer(k:Kit){
  k.box(0,.027,0,.311,.054,.355,round(a.blacktop,.019))
  k.box(0,.202,-.121,.31,.363,.123,round(a.stone,.015))
  k.box(0,.341,.013,.315,.111,.324,round(a.blacktop,.012))
  k.box(0,.345,.177,.306,.076,.018,round(a.iron,.005))
  k.print(-.044,.344,.1867,.183,.046,controls)
  for(const [i,x]of [.075,.122].entries()){
    k.box(x,.344,.189,.036,.052,.012,round(a.black,.003))
    k.box(x,.344,.198,.026,.042,.014,round(i?a.red:a.iron,.003),[i?-.165:.15,0,0])
    k.box(x,.355,.206,.0025,.008,.0025,small(a.paper))
  }
  for(const s of side)screw(k,s*.144,.346,.186,.0041)
  k.box(.013,.4,.062,.129,.009,.139,round(a.iron,.003))
  k.box(.011,.411,.118,.077,.015,.02,round(a.blacktop,.003))
  for(let i=-6;i<=6;i++)k.box(i*.019,.397,-.082,.008,.002,.075,small(a.black))
  k.cyl(0,.269,.049,.103,.06,a.ink,19)
  k.cyl(0,.238,.049,.047,.011,a.rim,13)
  k.box(.063,.273,.158,.047,.022,.125,round(a.blacktop,.007))
  k.cyl(0,.056,.053,.112,.01,a.iron,22)
  // Glass carafe with a shallow remnant of coffee and the steel retaining
  // band anchored at the handle. Both heater circuits remain off.
  turned(k,[0,.061,.053],[[0,0],[.076,0],[.097,.011],[.102,.047],[.092,.072],
    [.068,.1],[.06,.11],[.068,.125],[.066,.131],[.062,.131],[.054,.112]],paint('glass',0x836b4a,.14),24)
  turned(k,[0,.065,.053],[[0,0],[.075,0],[.093,.01],[.098,.043],[.095,.05],[.089,.049],[0,.048]],
    paint('ceramic',0x371a0e,.153),22)
  ring(k,[0,.099,.053],.101,.004,a.steel)
  ring(k,[0,.167,.053],.064,.009,a.blacktop)
  k.cyl(0,.193,.053,.067,.012,a.blacktop,21)
  tube(k,[[.058,.172,.05],[.121,.165,.057],[.128,.14,.057],[.118,.096,.05],[.101,.094,.05]],.011,a.blacktop)
  k.box(.101,.099,.054,.011,.026,.029,round(a.steel,.004))
  k.rod(.101,.099,.036,.101,.099,.074,.005,a.iron,7)
  // Strain relief and old porcelain duplex. The cold pot is still plugged
  // in, but neither rocker nor its lens emits light.
  k.group(-.486,.196,-.3875,0,r=>{
    r.box(0,0,.006,.078,.122,.012,round(a.abs,.004))
    for(const s of side){
      r.box(0,s*.027,.014,.04,.038,.006,round(a.key,.003))
      r.box(s*.006,.03,.017,.003,.012,.002,a.black)
    }
    r.cyl(0,.018,.018,.0035,.002,a.ink,9,out)
    screw(r,0,0,.012,.0035)
    r.cyl(0,-.027,.036,.022,.041,a.blacktop,13,out)
    r.cyl(0,-.027,.061,.008,.025,a.ink,8,out)
  })
  tube(k,[[-.096,.031,-.148],[-.152,.013,-.191],[-.221,.007,-.24],[-.418,.011,-.286],
    [-.483,.022,-.302],[-.516,.124,-.295],[-.486,.169,-.316]],.0045,a.ink,17,7)
}

export function detergent(k:Kit){
  const plastic=paint('plastic',0x809968,.437)
  turned(k,[0,0,0],[[0,.003],[.046,0],[.054,.008],[.054,.166],[.049,.177],
    [.037,.187],[.024,.209],[.021,.228]],plastic,21)
  k.cyl(0,.228,0,.023,.026,a.key,17)
  k.cyl(0,.245,0,.008,.015,a.abs,10)
  k.box(.029,.256,0,.081,.014,.022,round(a.abs,.003))
  k.cyl(.063,.248,0,.007,.014,a.key,9)
  ring(k,[0,.213,0],.022,.002,a.iron)
  wrapper(k,[0,.103,0],.0547,.088,1.511,label('DISH','SOAP','#d5cfa4','#2f5456',75,82),-.196)
}

// A coated-wire drainer across the right-hand return. Plate rims and the
// inverted plastic tumbler sit on the same rails that carry the lower rack.
export function drainingBoard(k:Kit){
  const resin=paint('plastic',0xccc7ac,.549)
  k.box(0,.005,0,.454,.01,.333,round(a.stone,.004))
  for(const s of side){
    k.box(0,.013,.161*s,.452,.013,.01,round(a.lake,.003))
    k.box(.222*s,.013,0,.01,.013,.316,round(a.lake,.003))
    for(const t of side){
      k.cyl(.194*s,.016,.13*t,.007,.012,a.ink,7)
      k.cyl(.194*s,.077,.13*t,.0032,.111,resin,7)
    }
    for(const y of [.026,.128]){
      k.rod(.194*s,y,-.13,.194*s,y,.13,.0034,resin,7)
      k.rod(-.194,y,s*.13,.194,y,s*.13,.0034,resin,7)
    }
    k.rod(-.194,.035,.028*s,.194,.035,.028*s,.0032,resin,7)
  }
  for(let i=0;i<9;i++){
    const x=(i-4)*.044
    k.rod(x,.03,-.13,x,.03,.13,.003,resin,6)
    if(i>4)continue
    for(const s of side)k.rod(x,.03,.075*s,x+.014,.14,.076*s,.003,resin,7)
  }
  k.rod(-.194,.037,0,.194,.037,0,.0032,resin,7)
  for(const i of [0,1])turned(k,[-.161+i*.044,.143,0],[[0,.005],[.046,.005],[.05,0],[.053,0],[.056,.005],
    [.069,.006],[.104,.016],[.107,.019],[.103,.021],[.067,.01],[0,.01]],i?a.crock:paint('ceramic',0xc4b88a,.266),22,[0,0,-1.43])
  const cup=paint('plastic',0x678681,.31)
  turned(k,[.109,.0402,0],[[.0335,0],[.036,0],[.037,.006],[.036,.012],[.032,.106],
    [.032,.119],[.029,.123],[.025,.123],[.023,.121],[0,.121]],cup,19)
  ring(k,[.109,.0467,0],.0365,.0014,cup)
  for(const y of [.07,.076])ring(k,[.109,y,0],.035,.0012,a.crock)
}
export function jars(k:Kit){
  const names=['COFFEE','SUGAR','TEA']
  const colors=['#4c3724','#a34c3a','#3c5443']
  for(let i=0;i<3;i++)k.group(2.274+i*.257,1.005,-.183+.019*Math.sin(i*5),.166*Math.cos(i*2),q=>{
    const h=.238-i*.023,r=.105-i*.006
    turned(q,[0,0,0],[[0,.003],[r-.007,0],[r,.005],[r,h-.018],[r-.004,h],[r-.01,h]],i===1?a.key:a.shell,22)
    ring(q,[0,.008,0],r,.002,a.iron)
    turned(q,[0,h,0],[[r-.003,-.016],[r+.005,-.014],[r+.004,-.002],[r,.006],
      [r*.647,.013],[.026,.017],[0,.017]],i===1?a.red:a.lake,22)
    q.cyl(0,h+.026,0,.024,.023,a.blacktop,16)
    q.cyl(0,h+.039,0,.034,.01,a.blacktop,14)
    const art=graphic('pa-caddy-'+i,141,68,(g,w,h)=>{
      const cream='#ebe3c7'
      fill(g,colors[i],0,0,w,h)
      for(const j of [3,6])border(g,cream,j,j,w-2*j,h-2*j,1.3)
      type(g,names[i],w/2,27,25,cream,w-29,'bold serif')
      type(g,['GROUND','GRANULATED','BLACK'][i],w/2,48,12,cream,w-43,'bold monospace')
      line(g,cream,1,12,48,19,48);line(g,cream,1,w-12,48,w-19,48)
      stain(g,w,h,.16)
    })
    wrapper(q,[0,h*.526,0],r+.0015,.083,1.694,art)
  })
}
