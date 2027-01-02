import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {api as a,side,out,screw,small,paint,round} from '../craft/shop'
import {graphic,fill,border,type,line,stain} from '../../../print'

const white=paint('enamel',0xd5d4bc,.49)
const zinc=small(a.steel)
const socket=small(round(a.abs,.004))
const insulator=small(a.ink)
const cap=small(a.iron)
const tubeY=3.526
const width=.152
const length=1.176
const radius=.019

// A 4 ft T12 with the hot cathodes just inside the ferrules. Heat
// darkening belongs to the tube, including the one left in a dead socket.
// Keep a single continuous surface across all the annealed bands.
function tube(aged:boolean){
  const g=new T.CylinderGeometry(radius,radius,length,10,7,true)
  const z=[.588,.582,.564,.516,-.501,-.551,-.579,-.588]
  const values=aged?[.069,.108,.442,1,.988,.52,.09,.057]:[.091,.494,.871,1,1,.768,.339,.069]
  const p=g.attributes.position,m=[]
  for(let i=0;i<p.count;i++){
    const k=Math.floor(i/11),v=values[k]
    p.setY(i,z[k])
    m.push(v,v*(.82+.18*v),v*(.61+.39*v))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(m,3))
  return g
}
const tired=tube(true),fresh=tube(false)

// Electrical feed enters from the plenum through a steel back box. The
// pan seats against the ceiling, and the two pins at each end of a tube
// terminate under a rotary lampholder. All heights are above floor level.
export function laundryLight(k:Kit,x:number,z:number,power:number){
  const half=power<.38,sign=x<0?-1:1
  const tint=half?0xf5e8cc:0xd2f2ef
  k.group(x,0,z,0,b=>{
    b.box(0,3.684,0,.214,.032,1.148,a.rim)
    b.box(0,3.621,0,.277,.094,1.282,round(a.sage,.006))
    b.box(0,3.565,0,.343,.018,1.298,round(white,.002))
    b.box(0,3.534,0,.038,.044,1.259,a.shell)
    for(const s of side){
      // The downturned flanges focus the beam and keep the visitor
      // from seeing the bare tubes at grazing angles.
      b.box(s*.164,3.533,0,.012,.046,1.295,white)
      b.box(s*.16,3.507,0,.02,.006,1.289,zinc)
      b.box(0,3.53,s*.636,.315,.052,.019,white)
      b.cyl(0,3.51,s*.374,.011,.005,cap,8)
      b.box(0,3.507,s*.374,.016,.001,.002,insulator)
      const u=width*.5*s
      const lit=power&&(!half||s===sign)
      // Unlit phosphor still receives light from the room. A black lamp
      // with zero output drops the reflected component from its surface.
      b.mesh(lit&&!half?fresh:tired,u,tubeY,0,lit?
        {mat:'lamp',color:tint,emit:power*(half?8.3:4.28),shadow:false,density:0}:
        {mat:'enamel',color:0xdad5c6,rough:.36,shadow:false},out)
      for(const t of side){
        b.cyl(u,tubeY,t*.594,.0195,.012,zinc,10,out)
        b.cyl(u,tubeY,t*.602,.018,.004,insulator,10,out)
        b.box(u,tubeY+.003,t*.615,.047,.054,.022,socket)
      }
    }
    if(power)b.light({x:half?sign*width*.5:0,y:tubeY-radius-.001,z:0,
      w:(half?0:width)+2*radius,d:length,power,color:tint,distribution:'strip',
      id:half?'linen single':'linen double'})
  })
}

// An enamel plate between the flat-sheet bays sits directly on the
// partition, away from the two sealed inspection windows. The aged
// appliance light throws a short arc down the wall through the folded lip.
export function sortingBay(k:Kit){
  k.group(0,2.527,-7.25,0,b=>{
    b.box(0,0,.024,.841,.122,.048,a.sage)
    b.box(0,.035,.103,.836,.051,.11,white)
    b.box(0,-.002,.149,.863,.092,.018,a.sage)
    b.box(0,-.045,.136,.813,.013,.009,zinc)
    for(const t of side){
      b.box(t*.407,-.012,.094,.029,.076,.092,socket)
      b.box(t*.432,.001,.079,.021,.119,.158,a.shell)
    }
    b.cyl(0,-.017,.099,.013,.787,{mat:'lamp',emit:1.73,color:0xffdcac},10,[0,0,Math.PI/2])
    b.light({x:0,y:-.033,z:.099,w:.784,d:.026,power:.041,color:0xffdcac,id:'stock board'})
    b.box(0,-.462,.008,.936,.372,.016,round(a.rim,.003))
    b.box(0,-.462,.018,.916,.35,.005,white)
    b.print(0,-.452,.021,.876,.273,stock)
    for(const s of side)for(const t of side)screw(b,s*.441,-.462+t*.161,.02,.006)
  })
}
const stock=graphic('05:clean-linen',288,90,(g,w,h)=>{
  const ink='#304745'
  fill(g,'#ddd8bd',0,0,w,h)
  border(g,ink,3,4,w-6,h-8,1.8)
  type(g,'CLEAN LINEN',w*.5,32,32,ink,w-26,'bold serif')
  line(g,ink,1.2,12,54,w-12,54)
  type(g,'KEEP CARTS COVERED IN TRANSIT',w*.5,69,11.5,ink,w-27,'bold monospace')
  stain(g,w,h,.17)
})
