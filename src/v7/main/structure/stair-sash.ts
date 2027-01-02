import {graphic,fill,line,circle} from '../../../print'
import type {Kit} from '../../shared/kit'
import {bronze,ink,nickel,reveal,sides,trim} from './finish'

const groove=trim('rubber',0x383831,.77)
const tongue=trim('steel',0x938d78,.604)
const slot=trim('paint',0x524532,.74)

// Dried minerals collect on the bottom of the removable condensation
// tray. Leave the turned-over top lip clear of the silty residue.
const channel=graphic('stairs:channel',274,32,(g,w,h)=>{
  let state=182554
  const random=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
  const edge=g.createLinearGradient(0,0,0,h)
  for(const [p,col] of [[0,'#514338'],[.16,'#a79171'],[.35,'#dbd6bd'],[.83,'#dcdacb'],[1,'#f6f4e8']] as const)
    edge.addColorStop(p,col)
  g.fillStyle=edge;g.fillRect(0,0,w,h)
  for(let i=0;i<460;i++){
    const x=random()*w,y=h*random()**2
    circle(g,i%4?'#42382186':'#f8ecc6a3',x,y,.26+random()*.93)
  }
  for(let i=0;i<33;i++){
    const x=w*random(),y=2+h*random()*.68
    line(g,i%3?'#68533350':'#f8f8f399',.3+random()*.8,x,y,x+4+random()*19,y-.75)
  }
  for(const x of [19,w-19]){
    line(g,'#ede7da',5.5,x-7,16,x+7,16)
    line(g,'#262319',4,x-7.5,15,x+7.5,15)
  }
})
const drip={...trim('enamel',0x979583,.744),mark:channel,density:13}

// A narrow, folded U channel sits between the bottom glazing bead and
// the brass hold-down. The two discharge slots run into the hollow sill.
export function condensationTray(b:Kit,x:number,bottom:number,span:number){
  b.box(x,bottom+.002,-.0865,span-.002,.004,.045,drip)
  b.box(x,bottom+.005,-.063,span-.003,.01,.002,tongue)
}

// A fixed glare screen in the westmost lower light of the tower. The
// east and west banks of C sit below this pane. The fins turn towards
// the upper landing, admitting oblique sky and intercepting the narrow
// strip of direct sun that reaches the bottom of the shaft.
export function glareScreen(b:Kit,x:number,span:number,sill:number,transom:number){
  const finish={...ink('enamel',0x83806e,.591),density:8}
  const top=transom-.032,base=sill+.01,mid=(top+base)/2
  const width=span-.004,height=top-base,z=-.0665
  for(const s of sides){
    b.box(x,mid+s*(height/2-.007),z,width,.014,.09,finish)
    b.box(x+s*(width/2-.0055),mid,z,.011,height-.028,.09,finish)
    for(const end of sides){
      // Shim the 2 mm installation gap against the fixed frame,
      // behind the brass reveal and clear of the removable glass bead.
      b.box(x+s*(width/2+.001),mid+end*(height/2-.042),-.082,.002,.032,.036,nickel)
      const u=x+s*(width/2-.032),y=mid+end*(height/2-.007)
      b.rod(u,y,-.0215,u,y,-.018,.005,nickel,6)
    }
  }
  const pitch=(width-.022)/11
  for(let i=-5;i<=5;i++)b.box(x+pitch*i,mid,z,.0042,height-.028,.097,finish,[0,-.49,0])
}

// Recessed spring catch. The operator's hook goes through a bow on the
// open end. Pressed cheeks locate the moving tongue either side of the pin.
export function catchBow(b:Kit,x:number,y:number){
  b.rod(x-.027,y-.011,-.033,x+.027,y-.011,-.033,.0058,nickel,7)
  for(const sign of sides){
    b.box(x+.024*sign,y-.026,-.043,.007,.041,.017,bronze)
    b.box(x+.013*sign,y-.0855,-.011,.005,.017,.008,tongue)
  }
  b.box(x,y-.096,-.011,.031,.004,.008,tongue)
}

// A central hinge knuckle runs on a bright exposed pin. The short dark
// gaps are end clearances, not an extra printed contour on the glazing.
export function hinge(b:Kit,x:number,head:number){
  b.box(x,head+.013,-.035,.058,.082,.014,reveal)
  b.box(x,head+.04,-.044,.054,.018,.005,bronze)
  b.rod(x-.041,head+.022,-.024,x+.041,head+.022,-.024,.006,nickel,7)
  b.rod(x-.016,head+.022,-.024,x+.016,head+.022,-.024,.0084,tongue,8)
  for(const s of sides){
    const y=head+.015+s*.027
    b.rod(x,y,-.028,x,y,-.024,.0055,nickel,6)
    b.box(x,y,-.0238,.008,.00146,.00096,slot,[0,0,s*.627])
  }
}

export function sillFastener(b:Kit,x:number,y:number,d:number){
  b.rod(x,y,.024,x,y,.027,.0061,nickel,7)
  b.box(x,y,.0271,.0088,.0015,.00081,groove,[0,0,d*.43])
}
