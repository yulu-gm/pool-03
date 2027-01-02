import { type Joinery, k } from '../../../galleria/kit.ts'
import { type Block, type Survey, obstacle } from '../../shared/space.ts'
import { type Hide, hides } from '../plan.ts'
import { field } from '../shell/fabric.ts'
import { alloy, bone, both, bronze, coal, enamel, ink, ivory, rivet } from './hardware.ts'

function locker(g:Joinery) {
  // The sides fit between the back and the folded jambs. Running a
  // second skin all the way to the face caused a flashing 60 mm strip.
  g.box(0,.063,0,1.22,.126,.92,coal,k.steel,15)
  g.box(0,.138,0,1.22,.024,.92,alloy,k.steel,31)
  g.box(0,1.16,-.429,1.22,2.02,.062,0x6b7e76,k.enamel,15)
  g.box(0,2.035,-.015,1.1,.041,.794,0x7e8f89,k.enamel)
  g.box(0,2.205,0,1.22,.07,.92,enamel,k.enamel)
  g.box(0,2.132,.421,1.09,.076,.058,0x6f817c,k.enamel,47)
  g.box(0,2.136,.454,.317,.04,.008,0xd3a047,k.enamel)
  for(const side of both) {
    g.box(side*.58,1.16,.005,.06,2.02,.806,0x607673,k.enamel,12)
    g.box(side*.578,1.16,.434,.066,2.02,.052,enamel,k.enamel,15)
    g.box(side*.5325,1.984,.046,.035,.061,.654,0x62756b,k.enamel,47)
    g.box(side*.542,1.103,-.375,.018,1.901,.047,0x374d49,k.enamel)
    g.rod([side*.484,1.752,-.403],[side*.484,1.683,-.317],.008,alloy,k.steel,7,.008,true)
    g.rod([side*.484,1.683,-.317],[side*.484,1.725,-.308],.008,alloy,k.steel,7,.009,true)
    for (const y of [.265,1.06,1.986]) rivet(g,side*.582,y,.462,.006)
    for (const y of [.361,1.861]) g.rod([side*.551,y-.064,.46],[side*.551,y+.064,.46],.012,alloy,k.steel,8,.012,true)
    g.rod([side*.551,1.834,-.128],[side*.532,1.834,-.128],.031,alloy,k.steel,12,.024,true)
  }
  for (let i=0;i<2;i++)g.box(-.237,2.08+i*.049,0,.337,.049,.34,i?bone:ivory,k.paint)
  g.rod([-.55,1.834,-.128],[.55,1.834,-.128],.016,alloy,k.stainless,10)
  g.place(0,0,-.397,0,()=>g.sign('staff:rules',0,1.253,0,.276,.396,224,320,k.print))
}
function desk(g:Joinery,h:Hide) {
  for(const sign of both) {
    const x=sign*1.178
    g.box(x,.546,0,.095,.922,1.161,0x708780,k.enamel)
    for(const depth of both){
      g.rod([x,0,depth*.48],[x,.098,depth*.48],.049,ink,k.rubber,10,.039,true)
      g.box(x,.559,depth*.554,.128,.933,.117,enamel,k.enamel)
      g.box(x,.119,depth*.554,.132,.085,.121,0x333d34,k.rubber)
      g.rod([x,.307,depth*.582],[x-sign*.502,.94,depth*.582],.027,0x6c7b70,k.enamel,6)
    }
    g.box(x,.96,0,.132,.076,1.221,0x6b7a73,k.steel)
  }
  g.box(0,1.058,0,2.48,.084,1.26,0xd7cebb,k.laminate,47)
  field(g,-1.24,1.24,-.63,.63,1.1,0xd7cebb,k.laminate,58)
  for(const sign of both){
    g.box(0,1.039,.63*sign,2.485,.036,.009,0xa38963,k.wood)
    g.box(0,.962,.58*sign,2.25,.118,.072,0x687e73,k.enamel)
    g.box(0,.958,.623*sign,.326,.06,.01,0xe2ae49,k.enamel)
    for(const t of both) {
      g.box(t*.785,.89,.58*sign,.557,.211,.094,enamel,k.enamel)
      g.rod([t*.812,.866,.63*sign],[t*.812,.866,.639*sign],.013,alloy,k.steel,6,.012,true)
    }
    g.place(sign*.827,1.1,-.147,sign*.084,()=>{
      for (let i=0;i<3;i++){
        g.place(.014*(i%2),.018+i*.036,0,i*.028,()=>{
          g.box(0,0,0,.394,.036,.488,0xc2b398,k.paint)
          g.box(.006,.014,.001,.401,.009,.499,i===1?0x96795a:0x837059,k.laminate)
          g.box(-.182,.001,0,.015,.038,.491,enamel,k.vinyl)
          g.front(.001,0,.245,.15,.019,bone,k.paint)
        })
      }
    })
  }
  // The packing slip belongs to the table. All paper faces use actual
  // millimetre offsets so the close view doesn't flicker.
  g.place(-.128,1.101,.26,.136,()=>{
    g.box(0,.001,0,.318,.002,.415,bone,k.paint)
    g.panel([-.151,.003,.201],[.151,.003,.201],[.151,.003,-.201],[-.151,.003,-.201],ivory,k.print,
        undefined,g.card('staff:'+h.id,248,322))
  })
  g.lathe(.567,.363,[[1.1,.058],[1.268,.067],[1.273,.068],[1.277,.062],[1.127,.056],[1.127,0]],0x6c8982,k.enamel,14)
  for (let j=0;j<5;j++) {
    const x=.529+j*.018
    g.rod([x,1.123,.362],[.567+(x-.567)*1.86,1.318+.012*j,.377-.006*j],.0059,
      j%2?0x924831:0xc5934b,k.wood,6,.006,true)
  }
  g.rod([-.94,1.216,.008],[-.688,1.216,.014],.006,bronze,k.steel,8,.007,true)
}

export function shelters(g:Joinery,s:Survey,sites:Hide[]=hides,table=desk) {
  for(const h of sites){
    g.group('hide:'+h.id)
    g.place(h.x,0,h.z,h.a,()=>{
      const block=(name:string,x:number,z:number,w:number,d:number,hgt:number,low=0)=>{
        const [u,,v]=g.here(x,0,z),[dx,,dz]=g.vector([w,0,d])
        s.block(obstacle(h.id+':'+name,u,v,Math.abs(dx),Math.abs(dz),hgt,low))
      }
      if (h.kind==='locker') {
        locker(g)
        block('back',0,-.429,1.22,.062,2.23)
        for (const t of both) block('side',t*.58,0,.066,.92,2.23)
        block('shelf',0,0,1.22,.92,2.24,2.014)
      } else {
        table(g,h)
        block('worktop',0,0,2.48,1.26,1.10,.903)
        for (const t of both) {
          block('trestle',t*1.178,0,.13,1.23,1.063)
          for(const q of both)block('gusset',t*.818,.58*q,.668,.101,1.04,.706)
        }
      }
    })
  }
}
export function lockerLeaf(g: Joinery, t:number, id:string) {
  const x=-t*.272, paint=id==='disc-staff'?0x84a199:0x8c9985
  // The upper slots are actual openings at the eye of a hidden player.
  const sections=[[.156,.331],[.514,1.598],[1.789,2.098]]
  for (const [l,r] of sections) g.box(x,(l+r)/2,0,.536,r-l,.039,paint,k.enamel)
  for (const low of [.331,1.598]) {
    for (const side of both)g.box(x+side*.213,low+.095,0,.11,.19,.039,paint,k.enamel)
    for (let i=0;i<6;i++) {
      const y=low+.006+i*.0313
      g.box(x,y,.001,.318,.014,.045,paint,k.enamel)
      g.box(x,y-.004,.024,.319,.01,.013,0x617972,k.enamel)
    }
  }
  lockerHardware(g,t,id==='disc-staff'?3:7)
}

export function lockerHardware(g:Joinery,t:number,series:number,skin?:number) {
  const x=-t*.272
  // The solid door has recessed fittings. On a folded skin the back
  // of each plate must stop at the outer face, even along the astragal.
  function plate(u:number,y:number,z:number,w:number,h:number,d:number,col:number,mat:number) {
    const inset=skin===undefined?0:skin-(z-d*.5)
    g.box(u,y,z+inset*.5,w,h,d-inset,col,mat)
  }
  plate(x+t*.252,1.124,.019,.024,1.901,.016,enamel,k.enamel)
  plate(x,1.484,.023,.189,.088,.015,enamel,k.enamel)
  g.sign('staff:no'+series+(t<0?1:2),x,1.484,.032,.162,.069,128,54,k.print)
  plate(-t*.451,1.134,.025,.072,.265,.021,coal,k.enamel)
  for(const side of both) {
    const y=1.134+side*.081
    g.rod([-t*.451,y,.029],[-t*.451,y,.084],.014,alloy,k.steel,9,.014,true,true)
    rivet(g,-t*.451,1.134+side*.116,.036,.005)
  }
  g.rod([-t*.451,1.053,.084],[-t*.451,1.215,.084],.015,alloy,k.stainless,10,.015,true,true)
  plate(-t*.454,.971,.022,.029,.046,.013,bronze,k.brass)
}
export function hinges(h: Hide, t:number, open:number) {
  const yaw=h.a+t*open*1.68
  const x=h.x+t*.546*Math.cos(h.a)+.422*Math.sin(h.a)
  const z=h.z-t*.546*Math.sin(h.a)+.422*Math.cos(h.a)
  return {x,z,yaw}
}
export function lockerSolids(blocks:Block[], h:Hide, open:number) {
  for(const t of both){
    const {x,z,yaw}=hinges(h,t,open)
    const c=Math.cos(yaw),u=Math.sin(yaw)
    // Separate thin collision strips rotate about the real hinge.
    for (let i=0;i<5;i++) {
      const offset=-t*(i+.5)*.108
      blocks.push(obstacle(h.id+':leaf',x+offset*c,z-offset*u,
        Math.abs(.108*c)+Math.abs(.04*u),Math.abs(.108*u)+Math.abs(.04*c),2.098,.156))
    }
  }
}
