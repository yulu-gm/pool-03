import type {Kit} from '../../shared/kit'
import {graphic,fill,line,type,stain} from '../../../print'
import {api as a,side,out,paint,small,round,screw,skin,ring,rng,turned} from '../craft/shop'
import {gold,bronze} from './lamps'

const bezel=paint('brass',0x996c40,.27)
const nickel=paint('steel',0xb7aa94,.38)
const felt=small(paint('rubber',0x343029,.74))
const brass=small(gold)
const live=small(paint('brass',0xc49a57,.217))
const ink=small(a.ink)

// The mirrored plates on either side of H share a grip section. The return
// against the shorter one leaves the interruption mentioned on page 142.
export function mirrorGrip(k:Kit,short:boolean){
  const a=short?-1.073:-1.07,b=short?.442:1.07
  k.rod(a,.899,.158,b,.899,.158,.032,bezel,23)
  for(const s of side){
    const x=s<0?a:b
    k.cyl(x,.899,.053,.061,.005,felt,22,out)
    turned(k,[x,.899,.055],[[.058,0],[.058,.006],[.054,.01],[.033,.015],
      [.03,.019],[.021,.019],[.021,.087],[0,.087]],bezel,24,out)
    for(const t of side)screw(k,x,.899+t*.043,.068,.0041,gold)
    ring(k,[x,.899,.062],.055,.002,brass,0,21)
    k.cyl(x,.899,.122,.023,.021,brass,16,out)
    k.ball(x,.899,.158,.0345,bezel,19)
    k.rod(x-s*.012,.899,.158,x-s*.053,.899,.158,.0339,brass,19)
  }
}
const numerals=(index:string)=>graphic('05:tumbler-'+index,105,64,(g,w,h)=>{
  const r=rng(Number(index)+1529)
  type(g,index,w/2,h/2+1,54,'#352512',95,'bold serif')
  for(let i=0;i<28;i++){
    const x=r()*w,y=r()*h
    g.clearRect(x,y,.5+r()*1.25,.39+r()*.74)
  }
})
const legend=graphic('05:rear-door',185,56,(g,w,h)=>{
  fill(g,'#392b24',0,0,w,h)
  type(g,'REAR  DOOR',w/2,h/2,24,'#efdab2',w-10,'bold monospace')
  line(g,'#bfa370',1,13,6,w-13,6);line(g,'#bfa370',1,13,h-6,w-13,h-6)
  stain(g,w,h,.087)
})
const grease=graphic('05:touch',132,126,(g,w,h)=>{
  const r=rng(916)
  for(let i=0;i<186;i++){
    const t=(.15+r()*.87)*Math.PI,a=51+r()*17
    g.beginPath();g.ellipse(w/2,h*.415,a,a*(.93+r()*.08),0,t,t+.08+r()*.214)
    g.strokeStyle=i%3?'#59453443':'#ac967723';g.lineWidth=.42+r()*.93;g.stroke()
  }
})
function plunger(k:Kit,index:string,z:number){
  // The 10 mm working stroke is clear of the bezel over its full travel.
  turned(k,[0,0,z],[[.034,-.019],[.035,-.015],[.035,-.005],[.034,-.002],
    [.031,0],[.025,.001],[.024,0],[0,0]],index==='00'?live:small(a.brass),36,out)
  k.print(0,0,z+.00034,.042,.023,numerals(index))
}
export function liftPlate(k:Kit){
  // A narrow high-friction gasket, stamped back and removable face.
  skin(k,[0,0,0],[[.221,.547,.017,-.0005],[.218,.543,.017,.005]],felt,0,3)
  skin(k,[0,0,.005],[[.215,.541,.016,0],[.215,.541,.016,.005],
    [.208,.533,.014,.009],[.19,.513,.011,.009]],bezel,0,4,true,4)
  k.box(0,0,.015,.188,.511,.006,round(nickel,.002))
  for(const s of side){
    k.cyl(0,s*.229,.0183,.009,.0014,felt,13,out)
    screw(k,0,s*.229,.0188,.0064,gold)
  }
  k.print(0,-.013,.01844,.152,.153,grease,0,{mat:'trace',color:0xb5926a,rough:.43})
  for(const y of [.138,0])k.group(0,y,0,0,p=>{
    p.cyl(0,0,.0198,.056,.0035,felt,36,out)
    turned(p,[0,0,.0211],[[.0545,0],[.0545,.003],[.0535,.005],[.049,.007],[.048,.011],
      [.044,.014],[.039,.014],[.037,.011],[.037,0]],bezel,36,out)
    ring(p,[0,0,.024],.054,.0013,brass,0,32)
    ring(p,[0,0,.0345],.043,.0014,brass,0,34)
    ring(p,[0,0,.031],.0368,.00116,ink,0,30)
    if(y)plunger(p,'05',.0408)
    else p.motion({key:'mirror',move:[0,0,-.01]},q=>plunger(q,'00',.047))
  })
  k.box(0,-.119,.02,.159,.051,.004,round(bezel,.0015))
  k.print(0,-.119,.0224,.151,.046,legend)
  k.cyl(0,-.186,.021,.019,.006,bezel,24,out)
  k.cyl(0,-.186,.024,.014,.003,paint('plastic',0x65321b,.15),20,out)
  k.motion({key:'mirror',show:true},q=>{
    q.cyl(0,-.186,.026,.012,.004,{mat:'led',color:0xff9a43,emit:2.61},22,out)
  })
  k.cyl(0,-.186,.028,.013,.005,paint('glass',0xe5af72,.18),20,out)
}
