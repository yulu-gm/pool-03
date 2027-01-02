import type {Kit,XYZ} from '../../shared/kit'
import {api as a,along,out,paint,pi,side,small} from '../craft/shop'
import {lamp,zinc} from './fixtures'

// Two of the reserve lights were moved onto braced arms for the
// handwheels that now have bleed lines. The arm and cage stay above
// the standing envelope. Both are fixed, including the tilt axle.
export function serviceLamp(b:Kit,x:number,z:number,s:number){
  b.group(x,2.477,z-s*.052,s>0?pi:0,k=>{
    const paintwork=paint('enamel',0x56625b,.417,.003)
    const iron=small(a.iron),armX=s<0?.716:1.043,armZ=1.241
    k.box(0,.017,.009,.108,.529,.018,paintwork)
    for(const y of [-.214,.241])for(const t of side)k.cyl(t*.038,y,.023,.009,.012,zinc,6,out)
    k.rod(0,.206,.018,armX,.206,armZ,.026,paintwork,12)
    k.rod(0,-.178,.018,armX*.741,.197,armZ*.741,.016,paintwork,10)
    k.box(0,.323,.014,.089,.097,.047,a.iron)
    // Armoured cable, saddle to saddle, with a loop at the swivel.
    k.rod(0,.314,.027,.086,.237,.111,.008,iron,7)
    k.rod(.086,.237,.111,armX,.237,armZ,.008,iron,7)
    k.rod(armX,.237,armZ,armX,.154,armZ,.008,iron,7)
    for(const q of [.277,.549,.863])k.cyl(q*armX,.222,q*armZ,.029,.064,zinc,10)

    const dx=(s>0?1.563:2.104)-armX
    const dz=(s>0?.482:.058)-armZ
    const pitch=Math.atan2(2.477-(s>0?.968:1.913),Math.hypot(dx,dz))
    const cc=Math.cos(pitch),ss=Math.sin(pitch),tilt:XYZ=[pitch,0,0]
    k.group(armX,0,armZ,Math.atan2(dx,dz),f=>{
      // Serrated pivot, folded yoke, pressed reflector and sealed cover.
      f.cyl(0,.187,0,.046,.068,a.iron,16)
      f.cyl(0,.141,0,.028,.024,zinc,8)
      f.box(0,.124,0,.426,.016,.048,paintwork)
      for(const u of side){
        f.box(u*.205,.057,0,.016,.122,.048,paintwork)
        f.cyl(u*.19,0,0,.027,.029,a.iron,16,along)
        f.cyl(u*.218,0,0,.015,.014,zinc,6,along)
      }
      function pad(x:number,y:number,d:number,w:number,h:number,t:number,m:typeof paintwork){
        f.box(x,y*cc-d*ss,y*ss+d*cc,w,h,t,m,tilt)
      }
      pad(0,0,0,.354,.175,.068,paintwork)
      pad(0,0,.056,.303,.133,.044,lamp(7,0xffc987,4.2))
      for(const sign of side){
        pad(0,.076*sign,.059,.354,.02,.064,iron)
        pad(.162*sign,0,.059,.021,.132,.064,iron)
      }
      for(let i=-2;i<=2;i++)pad(.059*i,0,.093,.005,.158,.005,a.iron)
      pad(0,0,.098,.324,.005,.005,a.iron)
      f.light({x:0,y:-ss*.079,z:cc*.079,normal:[0,-ss,cc],w:.303,d:.133,
        color:0xffc987,power:s<0?.346:.552,circuit:7,id:'service-opal'})
    })
  })
}
