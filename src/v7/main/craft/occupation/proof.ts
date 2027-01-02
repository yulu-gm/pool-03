import * as T from 'three'
import { graphic, fill, type, line, circle, stain, border } from '../../../../print'
import type { Kit } from '../../../shared/kit'
import { api as a, small, round, paint, screw, pi, side, up, label, turned } from '../shop'
import { drape, pencil } from '../paper'
import { glaze, moved, rub, split, touch } from './wear'
import { boxFile } from './stationery'

const pack=graphic('v7-ribbon-pack',134,114,(g,w,h)=>{
  fill(g,'#d9c699',0,0,w,h)
  fill(g,'#383937',0,12,w,33);fill(g,'#96291e',0,45,w,10)
  type(g,'DUPLEX',67,28,24,'#fff6dd',117,'italic bold serif')
  type(g,'TYPEWRITER RIBBON',67,67,14,'#382d26',116)
  type(g,'BLACK  /  RED',67,84,12,'#842b22',106,'bold monospace')
  type(g,'1/2 IN.     •     NYLON',67,100,10,'#362d26',114,'bold monospace')
  stain(g,w,h,.155)
})
const band=graphic('v7-duplex-band',24,24,(g,w,h)=>{
  fill(g,'#272323',0,0,w,h);fill(g,'#792b21',0,h/2,w,h/2)
})
const reel=graphic('v7-spool',72,72,g=>{
  circle(g,'#3c3b39',36,36,36)
  for(let j=0;j<6;j++){
    const a=j*pi/3
    circle(g,'#151616',36+Math.sin(a)*22,36+Math.cos(a)*22,7)
  }
  circle(g,'#1e2220',36,36,9)
})

// A half-inch ribbon comes off the hub upright. The loose end turns
// through ninety degrees as it settles on the proofing table.
function ribbon(b:Kit){
  for(const y of [.0009,.016])b.cyl(0,y,0,.027,.0016,a.blacktop,20)
  b.cyl(0,.005,0,.021,.0065,a.red,16)
  b.cyl(0,.0118,0,.021,.007,a.ink,16)
  b.print(0,.0171,0,.053,.053,reel,up)
  const path=new T.CatmullRomCurve3([[.021,0,.001],[.038,0,.04],[.064,0,.052],
    [.067,0,.088],[.037,0,.103],[-.048,0,.098],[-.07,0,.138]].map(p=>new T.Vector3(...p)))
  const g=new T.PlaneGeometry(.0127,.23,1,24),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++){
    const t=1-uv.getY(i),v=path.getPoint(t),d=path.getTangent(t)
    const r=pi*.5*T.MathUtils.smoothstep(t,.33,.85)
    const q=(uv.getX(i)-.5)*.0127
    const h=.001+.0072*(1-t)+.006*Math.sin(t*pi)**2
    p.setXYZ(i,v.x+d.z*q*Math.sin(r),h+q*Math.cos(r),v.z-d.x*q*Math.sin(r))
    uv.setXY(i,t,uv.getX(i))
  }
  for(const s of side){
    const sheet=g.clone()
    if(s===1)sheet.index!.array.reverse()
    sheet.computeVertexNormals()
    b.mesh(sheet,0,0,0,{mat:'fabric',color:0xffffff,mark:band,density:0,shadow:false})
  }
}

const month=graphic('v7-july',208,235,(g,w,h)=>{
  fill(g,'#d8d2ae',0,0,w,h)
  type(g,'JULY',49,24,26,'#883929',78,'bold serif')
  type(g,'1998',164,25,21,'#383d35',56,'bold monospace')
  line(g,'#6f6558',2,9,47,w-9,47)
  for(let i=0;i<7;i++){
    const x=21+i*27
    type(g,['S','M','T','W','T','F','S'][i],x,63,13,'#685745',21)
    for(let j=0;j<5;j++){
      const d=j*7+i-2
      if(d>0&&d<=31)type(g,String(d),x,90+j*29,18,i?'#373531':'#902e23',23,'bold serif')
    }
  }
  border(g,'#675b47',9,75,189,144,1)
  stain(g,w,h,.16)
})

export function proofing(b:Kit){
  b.group(15.92,1.10,12.38,0,k=>{
    k.group(.223,0,.009,.049,ribbon)
    k.group(.316,0,-.106,-.153,q=>{
      q.box(0,.011,0,.117,.022,.09,round(a.manila,.002))
      q.print(0,.0226,0,.115,.088,pack,up)
      q.box(-.067,.021,0,.017,.001,.076,small(a.paper),[0,0,.074])
      q.box(.059,.011,0,.001,.017,.08,small(a.trim))
    })
    k.print(.183,.0008,.055,.164,.087,rub[0],up,glaze)
    k.print(-.032,.0007,.594,.311,.032,rub[1],up,glaze)
    // Correction fluid: squared shoulder, ribbed screw cap and paper label.
    k.group(-.286,0,.193,.286,q=>{
      turned(q,[0,0,0],[[0,0],[.018,0],[.022,.005],[.022,.052],[.02,.06],[.012,.066],[.012,.072]],a.key,14)
      q.cyl(0,.082,0,.014,.026,a.red,12)
      q.cyl(0,.095,0,.012,.002,small(a.abs),11)
      q.print(0,.031,.0225,.026,.033,label('WHITE','FLUID','#396274','#ebe3c9',51,63))
    })
  })
  // Distinguish the station between the two in-use machines. The tray
  // stays clear of the shut-off posts, transistor bell and document slip.
  pencil(b,13.677,.823,8.786,1.289,a.walnut)
  b.print(14.939,1.002,8.026,.097,.128,moved,0,glaze)
  b.print(12.64,.8237,8.848,.33,.116,rub[1],up,glaze)
  b.print(14.316,.8236,8.831,.203,.094,touch,up,glaze)
  boxFile(b,9.004,1.83,12.358,-.04,2)
  b.group(20.6,1.648,10.67,-pi/2,k=>{
    k.box(0,0,.009,.419,.574,.018,a.walnut)
    k.box(0,-.023,.022,.384,.483,.01,a.paper)
    k.box(0,.231,.03,.403,.04,.018,a.steel)
    for(const s of side)screw(k,.162*s,.231,.039)
    drape(k,[.003,-.02,.0285],.382,.471,month,[0,0,-.019],.026)
    k.print(0,.263,.019,.284,.036,label('PARKS  &  RECREATION','','#354740','#eadbbb',177,28))
    k.print(.177,-1.289,.001,.423,.117,rub[0],0,glaze)
  })
  b.group(20.6,0,0,-pi/2,k=>split(k,11.13,.546,0,.684))
  b.group(11.6,1.34,9.2,0,k=>{
    for(const x of [-.121,.019,.398]){
      k.cyl(x,.514,-.114,.034,.009,a.steel,8)
      k.cyl(x,.565,-.114,.023,.01,a.iron,8)
    }
    k.print(-.057,-.145,.0011,.116,.009,rub[1],0,glaze)
    k.print(.044,.108,.001,.218,.03,rub[0],0,glaze)
    k.group(-.193,0,-.088,-pi/2,q=>{
      q.print(0,.062,.0013,.128,.079,label('INSPECTED','MAY 97','#d2bb87','#41372b',98,53),[0,0,.084])
      q.print(0,-.219,.001,.129,.047,rub[1],0,glaze)
    })
    // Reuse the exact flap hinge. Nothing should remain in space when the
    // electrician resets the switch, or obscure the revealed return point.
    k.motion({key:'fuseCover',pivot:[.502,.109,.016],turn:[0,2.176,0]},q=>{
      q.group(.357,.051,.009,pi,p=>{
        for(const s of side){
          p.box(0,.061*s,.0006,.253,.004,.0012,small(a.shell))
          screw(p,-.121,.043*s,0,.004,a.steel)
        }
        p.print(.031,.006,.00065,.132,.069,moved,0,glaze)
      })
    })
  })
}
