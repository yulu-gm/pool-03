import type {Kit,Surface,XYZ} from '../../shared/kit'
import {eastChannels} from './collector'
import {graphic,fill,line} from '../../../print'
import {api as a,side,paint,rng,pi,small,round} from '../craft/shop'

// 07 has the original wired lower panes and ten bottom-hung ventilation
// lights. The outside sky fills the *reveal*, including behind the open
// heads. The clear 9 mm lite and its glazing beads move on a common hinge.
const stop=small(paint('enamel',0x8a9b91,.53))
const frame=paint('enamel',0x596e68,.46)
const held=paint('enamel',0xbabeb0,.48)
const sash={...held,density:3}
const rebate=small(paint('rubber',0x343935,.64))
const cord=small(paint('brass',0x9c8051,.34))
const wash=small(paint('stone',0xb7b8a7,.54))
const wire=graphic('07:roll-wire',318,174,(g,w,h)=>{
  const r=rng(758)
  fill(g,'#fafbf9',0,0,w,h)
  // 25 mm wire diamonds fused in the safety glass. The wash grows
  // denser where the old bedding compound has caught condensation.
  const pitch=w*.025/1.476
  for(let i=-h;i<w+h;i+=pitch){
    line(g,'#574f4046',.62,i,0,i+h,h)
    line(g,'#3a504538',.56,i,0,i-h,h)
  }
  for(let x=0;x<w;x++){
    const s=(r()<.14?9:1)*r()
    fill(g,'#4939242a',x,h-s,1,s)
    if(r()<.086)fill(g,'#735c4314',x,h-18*r(),1+r()*2,19)
  }
  const bottom=g.createLinearGradient(0,h-22,0,h)
  bottom.addColorStop(0,'#9a754800');bottom.addColorStop(1,'#8059346b')
  g.fillStyle=bottom;g.fillRect(0,h-22,w,22)
})
const face=paint('glass',0xb2ccc7,.137)
const brass=small(a.brass)
function hopper(k:Kit,angle:number){
  const y=5.178,z=.086,s=Math.sin(angle),c=Math.cos(angle)
  const rot:XYZ=[angle,0,0]
  function point(x:number,v:number,w=0):XYZ{return [x,y+c*v-s*w,z+s*v+c*w]}
  function box(x:number,v:number,w:number,W:number,H:number,D:number,mat:Surface){
    k.box(...point(x,v,w),W,H,D,mat,rot)
  }
  box(0,.326,-.006,1.296,.593,.009,face)
  for(const d of side){
    box(.665*d,.326,0,.045,.68,.051,sash)
    box(0,.326+.317*d,0,1.285,.046,.051,sash)
    box(.641*d,.326,.006,.012,.59,.021,rebate)
    box(0,.326+.292*d,.006,1.264,.012,.021,rebate)
    const x=.483*d
    // A split knuckle sits on the fixed rail. Strap above, shoe below.
    k.rod(x-.042,y,z+.03,x+.042,y,z+.03,.012,brass,8)
    k.box(x,y-.023,z+.017,.062,.046,.024,stop)
    box(x,.033,.026,.044,.056,.006,stop)
    if(angle){
      const end=point(.666*d,.246,.031)
      k.box(.698*d,5.751,.083,.023,.111,.083,frame)
      k.rod(.697*d,5.765,.114,...end,.011,brass,7)
      box(.666*d,.246,.029,.04,.051,.008,stop)
    }
  }
  // T-handle reached with a pole from below.
  box(0,.644,.041,.109,.051,.037,frame)
  box(0,.635,.073,.031,.039,.039,brass)
  k.rod(...point(0,.614,.082),...point(0,.559,.092),.009,cord,9)
  for(const d of side)k.rod(...point(0,.559,.092),...point(d*.065,.559,.092),.009,cord,9)
}
export function eastSash(k:Kit){
  for(let i=0;i<=5;i++)k.box((i-2.5)*3.176,4.501,0,.224,2.83,.30,frame)
  for(let j=-2;j<=2;j++){
    k.group(j*3.176,0,0,0,p=>{
      p.box(0,4.501,.031,.067,2.829,.14,held)
      p.box(0,4.501,.108,.037,2.828,.019,stop)
      for(const d of side){
        p.box(1.45*d,4.501,.038,.056,2.828,.168,held)
        p.box(1.491*d,4.501,.15,.047,2.829,.024,stop)
        for(const h of [3.155,5.883,3.879,5.123]){
          const u=.7275*d
          p.box(u,h,.045,1.396,.068,.116,sash)
          p.box(u,h,.106,1.395,.035,.021,stop)
        }
        p.group(.728*d,0,0,0,m=>{
          eastChannels(m,d)
          const tint=(j===-1&&d>0)||(j===2&&d<0)?0xd7e2e2:0xe3eefb
          for(const [low,high,emit] of [[3.086,3.879,2.33],[3.879,5.123,2.69],[5.123,5.916,2.86]]){
            const y=(low+high)/2,h=high-low,wired=low<3.8
            m.box(d*.01,y,-.119,1.476,h,.032,{mat:'sky',color:tint,emit:emit*.793,scatter:true,circuit:8,mark:wired?wire:undefined})
            if(low>5)continue
            const a=wired?3.189:3.913,b=high-.034
            m.box(0,(a+b)/2,.052,1.395,b-a+.006,.009,face)
            for(const t of side){
              m.box(t*.691,(a+b)/2,.064,.018,b-a,.025,rebate)
              m.box(0,t>0?b-.007:a+.007,.064,1.368,.014,.025,rebate)
            }
          }
          hopper(m,j===1&&d===1?.321:j===-2&&d===1?.226:j===0&&d<0?.152:0)
        })
      }
      p.box(0,3.087,.169,3.1,.089,.216,round(wash,.004))
      p.box(0,3.128,.159,2.949,.016,.031,stop)
      p.box(0,3.033,.206,3.061,.026,.045,frame)
    })
  }
}

// Supply and return above the stairs. Keep the pair off the sightline
// to the laundry transom and above the 188 portal.
function louvre(k:Kit){
  const dark=small(a.rim)
  k.box(0,0,.024,1.862,.446,.048,sash)
  k.box(0,0,.051,1.797,.385,.017,dark)
  for(let j=-3;j<=3;j++)k.box(0,j*.05,.09,1.781,.013,.066,stop,[-.61,0,0])
  for(const d of side){
    k.box(d*.454,0,.125,.019,.388,.036,held)
    k.box(d*.907,0,.082,.037,.437,.079,held)
    k.box(0,d*.203,.083,1.778,.031,.083,sash)
  }
}
export function gallerySteel(b:Kit){
  for(const d of side){
    b.group(-7.6,4.502,4.667*d,pi/2,louvre)
    const x=7.431*d
    for(let i=-2;i<=2;i++){
      // Angle fixed to a beam web and the ring beam. Keep the plates
      // inside the flange width and the bolts clear of each other.
      const z=3.238*i
      for(const t of side){
        b.box(x,6.369,z+.101*t,.153,.156,.012,frame)
        b.box(x+.066*d,6.369,z+.136*t,.021,.156,.081,held)
        for(const h of [6.331,6.405])b.cyl(x-.023*d,h,z+.116*t,.016,.021,small(a.steel),6,[pi/2,0,0])
      }
    }
  }
}
