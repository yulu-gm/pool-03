import type {Kit} from '../../shared/kit'
import {graphic,fill,border,line,circle,type,stain} from '../../../print'
import {api as a,side,pi,out,paint,small,round,ring,turned,screw,skin,nicks,rng} from '../craft/shop'
import {bronze,gold,walnut,dark,cherry} from './lamps'

// The bead on the floating panel stops at the stile. Leave the entire
// escutcheon on one continuous piece of timber, clear of the hinge rebate.
export const leaf={width:.96,bottom:.016,top:2.148,field:.694,face:.027,
  knob:.414,lockWidth:.081,lockHigh:.233,spindle:1.003,plug:.922,lockMid:.973}
const varnish={...paint('wood',0x694c41,.344),density:23}
const rail={...paint('wood',0x654c43,.402),density:16}
const figured={...paint('wood',0x5f4239,.355),density:12}
const rebate=paint('wood',0x4c3028,.53)
const aged=paint('brass',0x996938,.362)
const turnedGold=paint('brass',0xe2ba7b,.204)
const inset=paint('brass',0x66472b,.42)
const old=small(paint('brass',0xab7541,.39))
const edge=small(paint('brass',0xe6bc79,.215))
const knob=small(paint('brass',0xe2ae6d,.228))
const signs=new Map<number,ReturnType<typeof graphic>>()
function number(n:number){
  if(!signs.has(n))signs.set(n,graphic('suite-'+n,330,144,(g,w,h)=>{
    const r=rng(n*192),oxide=g.createLinearGradient(0,0,w,h)
    oxide.addColorStop(0,'#263634');oxide.addColorStop(.33,'#192521');oxide.addColorStop(1,'#1f2c28')
    g.fillStyle=oxide;g.fillRect(0,0,w,h)
    border(g,'#886536',6,6,w-12,h-12,2.5)
    border(g,'#d2ad6c',8,8,w-16,h-16,1.3)
    for(const u of [9,w-9])for(const y of [9,h-9]){
      g.beginPath();g.arc(u,y,18,0,2*pi);g.fillStyle='#202b26';g.fill()
      g.strokeStyle='#c69a56';g.lineWidth=1.7;g.stroke()
    }
    type(g,String(n),w/2+1,h/2+3,91,'#584021',w-88,'bold serif')
    type(g,String(n),w/2,h/2,91,'#edd6a4',w-88,'bold serif')
    for(let i=0;i<181;i++){
      const x=r()*w,y=r()*h
      line(g,i%5?'#e8c88833':'#44362847',.54+r(),x,y,x+r()*11,y-1.24*r())
    }
    for(const x of [19,w-19])circle(g,'#151412',x,h*.5,6.4)
    stain(g,w,h,.167)
  }))
  return signs.get(n)!
}

// A sprung brass knob with a square spindle, a separate backplate, rose
// and pin-tumbler cylinder. The collar ends just short of the rotating hub.
export function mortise(b:Kit,n:number){
  const {spindle:y,plug:z,face:f,lockMid:m}=leaf
  skin(b,[0,m,f],[[.075,.229,.011,0],[.081,.233,.014,.002],[.081,.233,.014,.004],
    [.077,.229,.013,.006],[.074,.226,.012,.0065]],aged,0,4,true,4)
  skin(b,[0,m,f+.0065],[[.069,.219,.014,0],[.068,.218,.013,.0018],
    [.064,.214,.012,.002]],inset,0,4,true,4)
  skin(b,[0,m,f+.0085],[[.062,.212,.011,0],[.06,.21,.01,.0013]],aged,0,3,true,4)
  for(const y0 of [m+.095,m-.095])screw(b,0,y0,f+.0099,.0044,edge)
  const base=f+.0098
  turned(b,[0,y,base],[[.011,0],[.028,0],[.029,.002],[.028,.006],[.022,.009],
    [.021,.014],[.016,.016],[.014,.016],[.014,.008]],old,21,out)
  for(const [t,r] of [[.004,.0285],[.011,.0212],[.016,.015]])ring(b,[0,y,base+t],r,.0011,edge,0,22)
  b.cyl(0,y,base+.014,.0102,.025,small(a.iron),12,out)
  turned(b,[0,y,base],[[.006,.018],[.014,.018],[.015,.023],[.011,.029],[.0098,.034],
    [.0105,.041],[.014,.047],[.021,.051],[.027,.056],[.0305,.062],[.0321,.069],
    [.0323,.073],[.031,.079],[.027,.085],[.021,.089],[.012,.091],[0,.092]],knob,26,out)
  ring(b,[0,y,base+.047],.0138,.00135,edge,0,21)
  ring(b,[0,y,base+.072],.03218,.0008,old,0,24)
  // Fine rub marks radiate from the keyway on the frequented side.
  b.cyl(0,z,base+.004,.019,.008,old,21,out)
  b.cyl(0,z,base+.0085,.015,.002,small(a.ink),17,out)
  b.cyl(0,z,base+.0096,.0138,.003,edge,22,out)
  ring(b,[0,z,base+.0068],.0184,.0019,turnedGold,0,17)
  const mouth=base+.01135
  for(const [u,v,w,h] of [[0,.005,.004,.009],[-.0017,.001,.0038,.004],[.0004,-.004,.0039,.007],[0,-.008,.006,.003]])
    b.box(u,z+v,mouth,w,h,.00042,small(a.black),[0,0,.049])
  const r=rng(878*n)
  for(let i=0;i<(n===501?18:6);i++){
    const u=r()*.034-.017,v=-.017-.038*r(),l=.001+.008*r()
    b.box(u,z+v,base+.00017,l,.00028+r()*.00027,.00028,i%3?edge:old,[0,0,.021+.61*r()])
  }
}

export function door(b:Kit,n:number,sideOfLock:number){
  const {width:w,bottom:a0,top:a1,field:d,face,knob:x}=leaf
  // A 43 mm leaf, 4 mm operating gaps, 17 mm jambs and a stop hidden
  // behind the leaf. The brass threshold clears the bottom by 4 mm.
  b.box(0,1.087,-.061,1.002,2.174,.035,rebate)
  b.box(0,.006,.006,.968,.012,.121,bronze)
  for(let i=-2;i<=2;i++)b.cyl(.19*i,.0121,.041,.004,.001,old,9)
  b.box(0,(a0+a1)/2,-.0055,w,a1-a0,.043,figured)
  for(const s of side){
    b.box(s*.4925,1.076,-.016,.017,2.152,.088,rebate)
    b.box(s*(w+d)/4,(a0+a1)/2,.0215,(w-d)/2,a1-a0,.011,round(varnish,.00135))
    b.box(s*.5445,1.129,.018,.119,2.258,.079,dark)
    b.box(s*.5445,1.077,.068,.112,2.154,.024,round(cherry,.003))
    b.box(s*.5445,1.18,.088,.057,1.945,.016,round(varnish,.004))
    for(const t of side)b.box(s*.5445+t*.043,1.18,.083,.013,1.945,.006,round(walnut,.002))
    b.box(s*.5445,.102,.097,.121,.204,.034,round(dark,.003))
    b.box(s*.5445,.216,.095,.12,.024,.024,round(rail,.003))
  }
  b.box(0,2.164,0,.97,.024,.095,rebate)
  b.box(0,2.205,.068,1.197,.106,.083,round(cherry,.003))
  b.box(0,2.279,.039,1.256,.042,.148,round(walnut,.005))
  b.box(0,2.318,.042,1.297,.036,.179,round(varnish,.005))
  b.box(0,2.249,.111,1.183,.011,.006,bronze)
  // Assembled horizontal rails separate the upper and lower fields. A
  // mitred surround seats in the rectangular rebate of each one.
  for(const [lo,hi] of [[a0,.187],[.827,1.092],[2.036,a1]])
    b.box(0,(lo+hi)/2,.0215,d,hi-lo,.011,round(rail,.0014))
  for(const [lo,hi] of [[.187,.827],[1.092,2.036]]){
    const h=hi-lo,y=(lo+hi)/2
    b.box(0,y,.018,d,h,.004,rebate)
    b.box(0,y,.0235,d-.038,h-.038,.007,round(figured,.003))
    b.box(0,y,.029,d-.055,h-.055,.004,round(varnish,.0018))
    // A shallow ogee projects from a dark slip. Do not run the bead
    // across the lock or apply a single rotating grain to all the rails.
    for(const s of side){
      b.box(s*(d-.02)/2,y,.024,.018,h-.006,.008,dark)
      b.box(0,y+s*(h-.02)/2,.024,d-.038,.018,.008,dark)
      b.box(s*(d-.019)/2,y,.031,.011,h-.008,.006,round(cherry,.0025))
      b.box(0,y+s*(h-.019)/2,.031,d-.03,.011,.006,round(cherry,.0025))
    }
  }
  for(const y of [.267,1.073,1.951]){
    // The leaf opens into the room. Keep the knuckles on the room side.
    b.cyl(-sideOfLock*.481,y,-.033,.0063,.108,a.steel,9)
    b.box(-sideOfLock*.482,y,0,.0032,.106,.041,a.iron)
  }
  b.group(sideOfLock*x,0,0,0,q=>mortise(q,n))
  // Peep lens, rolled housing, black seal, retaining ring and front glass.
  b.cyl(0,1.376,.035,.0157,.008,aged,20,out)
  b.cyl(0,1.376,.0398,.011,.002,small(a.ink),17,out)
  b.cyl(0,1.376,.0415,.0068,.002,small(paint('steel',0x3e584f,.075)),16,out)
  ring(b,[0,1.376,.0404],.0136,.0017,edge,0,21)
  ring(b,[0,1.376,.0422],.0076,.00086,old,0,14)
  skin(b,[0,1.692,.031],[[.301,.14,.017,0],[.303,.142,.018,.005],
    [.298,.137,.017,.010],[.289,.129,.014,.011]],bronze,0,5,true,4)
  b.print(0,1.692,.0425,.275,.12,number(n))
  for(const s of side)screw(b,s*.1215,1.692,.0427,.0045,edge)
  nicks(b,sideOfLock*(x-.052),.909,face,.014,n,small(cherry))
  nicks(b,-.041,.181,face,.152,n*4,small(paint('wood',0xae7450)))
}
