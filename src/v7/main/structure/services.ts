import {officeTrim} from './shell'
import {apronPair} from './landing-pair'
import { TorusGeometry } from 'three'
import { fireGong, fireLeaf, rebate, pilotBox, pilotLens, pipeTags, brassTrim, returnHeader } from './gate'
import type { Kit } from '../../shared/kit'
import { sides, pi, ink, trim, ochre, putty, bright, nickel, bronze, recess, reveal, escapeRed, plate } from './finish'

const leaf=ink('enamel',0x7e8173,.52)
const enamel=ink('enamel',0x696e61,.53)
const chrome=trim('steel',0xb7bbb4,.26)
const brass=trim('brass',0xc09b58,.31)
const wet=ink('paint',0x52685e,.57)
const panic=trim('enamel',0xb39c6a,.42)
const glass={...trim('glass',0x80948e,.19),shadow:false}

// +Z is the push side in this frame. Both leaves swing into the stair,
// keeping the circulation aisle and the approach to the cylinder clear.
function pair(b:Kit,key:string,head:number){
  const panicOnly=key==='ghostcloth', lock=key==='C', height=head-.026
  // The 2.40 m rough opening meets a 1.72 m clear stair well. Fixed
  // steel side panels take the hinges inboard of its two masonry returns.
  // Keep the cylinder at its original station and both leaves inside
  // the stair, including the panel nearest D's north wall at full swing.
  const width=panicOnly?1.018:.82,axis=panicOnly?1.011:.823
  const y=height/2+.013,spread=panicOnly?.369:.29
  for(const side of sides){
    const hinge=axis*side, contact=(width/2+.005)*side
    if(!panicOnly){
      b.box(side*.940,y,0,.20,head,.232,enamel)
      b.block(side*.940,y,0,.20,head,.232,'fire-return:'+key)
      b.box(side*.853,y,.125,.026,head,.018,bronze)
      b.box(side*.883,y,.119,.014,head,.006,reveal)
      b.box(side*.951,.138,.119,.117,.232,.006,nickel)
      for(const h of [.32,1.37,2.073])b.rod(side*.853,h,.134,side*.853,h,.137,.006,nickel,8)
    }
    for(const h of [.21,head/2,head-.21]){
      b.cyl(hinge,h,-.041,.014,.144,chrome,9)
      b.box(hinge+side*.016,h,-.034,.031,.141,.041,nickel)
      for(const t of sides)b.cyl(hinge,h+t*.069,-.041,.015,.006,reveal,8)
    }
    b.motion({key,swingLight:true,pivot:[hinge,0,-.041],turn:[0,-side*(panicOnly?1.502:1.557),0]},m=>{
      const mat=panicOnly?wet:key==='C'?leaf:enamel
      const min=.013, max=head-.013
      const w=.351,h=.543, mid=1.73, lo=mid-h/2, hi=mid+h/2
      const ex=(width-w)/2
      m.box(contact,(min+lo)/2,0,width,lo-min,.058,mat)
      m.box(contact,(hi+max)/2,0,width,max-hi,.058,mat)
      for(const t of sides){
        m.box(contact+t*(width-ex)/2,mid,0,ex,h,.058,mat)
        for(const n of sides){
          m.box(contact+t*w/2,mid,n*.031,.028,h+(panicOnly?.049:.028),.018,nickel)
          m.box(contact,mid+t*h/2,n*.031,w-.028,.028,.018,nickel)
        }
      }
      m.box(contact,mid,0,w,h,.011,glass)
      if(!panicOnly)rebate(m,contact,w,h)
      m.block(contact,y,0,width,height,.058,'door:'+key)
      m.box(contact,.139,.032,width-.052,.228,.006,nickel)
      m.box(contact,.14,-.031,width-.064,.22,.004,enamel)
      const bolt=width/2-.064
      for(const s of sides)for(const t of sides)
        m.rod(contact+s*bolt,.139+t*.09,.035,contact+s*bolt,.139+t*.09,.037,.004,reveal,6)
      // A surface panic device transfers load to a body fixed near the
      // latch stile. The brass face sits proud of the retraction channel.
      const bar=panicOnly?.115:.074
      for(const s of sides){
        m.box(contact+s*spread,1.038,(bar+.015)/2,.10,.152,bar-.045,reveal)
        m.box(contact+s*spread,1.038,bar-.012,.091,.098,.02,nickel)
      }
      if(panicOnly){
        m.box(contact,1.038,bar,2*spread+.042,.093,.042,panic)
        m.box(contact,1.038,bar+.025,2*spread-.108,.049,.009,bronze)
      }else brassTrim(m,contact,side,lock)
      m.block(contact,1.038,(bar+.059)/2,panicOnly?.815:.679,.152,bar+.006,'panic:'+key)
      if(side===1 && lock){
        const cx=.108
        m.box(cx,.959,.034,.096,.33,.009,{...bronze,bevel:.003})
        m.rod(cx,.916,.037,cx,.916,.065,.043,chrome,32)
        m.rod(cx,.916,.065,cx,.916,.072,.025,brass,30)
        m.box(cx,.916,.073,.004,.029,.003,recess)
        m.box(cx+.003,.907,.073,.007,.003,.003,recess)
      }
      if(panicOnly){
        m.box(contact+side*.153,head-.149,-.065,.32,.088,.079,nickel)
        m.rod(contact+side*.27,head-.1,-.06,contact+side*.271,head-.063,-.123,.009,bronze,7)
        m.rod(contact+side*.271,head-.063,-.123,contact+side*.379,head-.046,-.068,.009,bronze,7)
      }else{
        fireLeaf(m,contact,side,lock)
        // Concealed closer, with a flush service plate on the rear stile.
        m.box(contact+side*.186,head-.087,-.032,.336,.082,.006,nickel)
        for(const u of [.041,.331])m.rod(contact+side*u,head-.087,-.035,contact+side*u,head-.087,-.038,.006,reveal,7)
      }
      if(!panicOnly)plate(m,contact,1.297,.029,.38,.084,'FIRE DOOR','KEEP CLOSED','',true,525)
      else plate(m,contact,1.283,.029,.414,.091,'PUSH TO EXIT','','',false,480)
    })
  }
}

export function doors(b:Kit){
  // Same sources as the first flight luminaires. The reverse of a
  // closed leaf faces the landing, which has its own streamed atlas.
  for(const [id,x,y,z,color,power] of apronPair)b.light({x,y,z,w:.174,d:1.121,color,power,circuit:9,transfer:true,id:'landing:'+id})
  // Reflect a little of the landing floor and walls into the lower
  // kick plates. They are receivers/occluders in this bake only.
  const bounce={...putty,bakeOnly:true,density:4}
  b.box(32.02,-.14,.19,2.24,.28,5.90,bounce)
  b.box(32.02,1.45,-2.816,2.24,2.90,.112,bounce)
  b.box(32.02,1.45,3.196,2.24,2.90,.112,bounce)
  b.group(30.9,0,1.2,-pi/2,k=>pair(k,'C',2.4))
  b.group(30.9,0,-1.9,-pi/2,k=>pair(k,'D',2.4))
  b.group(5.7,0,-6.9,pi/2,k=>pair(k,'ghostcloth',2.29))

  b.group(30.75,0,-.35,-pi/2,k=>{
    // Two distinct pilot circuits. The upper flight is controlled at B1.
    pilotBox(k)
    k.box(0,1.378,.027,.345,.602,.054,leaf)
    k.box(0,1.378,.062,.328,.587,.017,nickel)
    for(const [key,y] of [['D',1.51],['C',1.24]] as const){
      plate(k,0,y+.071,.071,.268,.061,key==='D'?'B1 VIDEO':'KEY ACCESS','','',false,520)
      k.rod(0,y-.03,.068,0,y-.03,.095,.039,recess,12)
      k.motion({key,hide:true},q=>pilotLens(q,y-.03,false))
      k.motion({key,show:true},q=>pilotLens(q,y-.03,true))
    }
    k.cyl(0,2.403,.023,.014,1.445,nickel,8)
    for(const h of [1.74,2.46,3.09])k.box(0,h,.018,.06,.022,.044,bronze)
  })

  fireGong(b)
  returnHeader(b)

  // No visible reveal at the false wall. Its wallpaper samples the same
  // physical coordinates as the undisturbed section beside it.
  b.motion({key:'ghosthall',hide:true},m=>{
    m.box(14,1.575,-3.6,2.4,3.15,.2,ochre)
    m.block(14,1.575,-3.6,2.4,3.15,.2,'falseWall')
    m.group(14,0,-3.6,0,k=>{for(const s of sides)officeTrim(k,0,2.4,s*.1,3.15)})
  })
  b.motion({key:'ghosthall',show:true},m=>{
    for(const s of sides){
      m.box(14+s*1.208,1.575,-3.6,.028,3.15,.206,escapeRed)
      m.box(14+s*1.203,1.46,-3.49,.019,2.887,.019,
        {mat:'led',color:0xe64a1e,circuit:7,emit:1.19,shadow:false})
    }
  })
}

const gasket=trim('rubber',0x423e31)
const pipeSteel=trim('steel',0x939288,.42)
const sleeve=trim('rust',0xb47b48,.64)
const flows=[ink('enamel',0x7c8d86,.53),ink('enamel',0xad8055,.49)]
const bend=.263
const barrel=.102
const elbow=new TorusGeometry(bend,barrel,24,12,pi/2)

function riser(b:Kit,x:number,z:number,out:number,side:number){
  const s=flows[side]
  b.cyl(x,(2.56-bend+.009)/2,z,barrel,2.56-bend-.009,s,24)
  b.block(x,1.15,z,.265,2.3,.265,'gate:main')
  b.cyl(x,.015,z,.178,.03,pipeSteel,24)
  b.cyl(x,.039,z,.143,.025,gasket,24)
  b.cyl(x,.091,z,.126,.089,s,24)
  for(const y of [.298,1.976]){
    b.cyl(x,y,z,.137,.137,pipeSteel,24)
    b.cyl(x,y,z,.139,.019,gasket,24)
    for(const n of sides){
      b.cyl(x,y+.087*n,z,.111,.038,sleeve,24)
      b.cyl(x,y+.107*n,z,.109,.008,pipeSteel,24)
      b.cyl(x,y+.052*n,z,.14,.011,pipeSteel,24)
    }
    for(let i=0;i<6;i++){
      const a=i*pi/3
      const X=x+.124*Math.cos(a),Z=z+.124*Math.sin(a)
      b.cyl(X,y,Z,.006,.192,nickel,7)
      for(const n of sides)b.cyl(X,y+.077*n,Z,.012,.017,n===1?pipeSteel:reveal,6)
    }
  }
  b.cyl(x,1.412,z,.103,.153,side?putty:escapeRed,24)
  pipeTags(b,x,z,out<0,side===1)
  // Concentric sections meet on a tangent arc. Short straight sockets
  // overlap each end by the same amount as the rolled joint sleeve.
  b.mesh(elbow,x+out*bend,2.56-bend,z,s,out>0?pi:0)
  b.cyl(x,2.56-bend-.016,z,.114,.067,pipeSteel,24)
}

export function pipes(b:Kit){
  const x0=21.75,x1=27.42
  for(let i=0;i<2;i++){
    const z=-2.2-i*.5
    riser(b,x0,z,1,i)
    riser(b,x1,z,-1,i)
    b.rod(x0+bend,2.56,z,x1-bend,2.56,z,barrel,flows[i],24)
    b.block((x0+x1)/2,2.532,z,x1-x0,.282,.24,'gate:pipe')
    for(const x of [x0+bend,x1-bend,24.63]){
      b.rod(x-.043,2.56,z,x+.043,2.56,z,.118,pipeSteel,16)
      b.rod(x-.009,2.56,z,x+.009,2.56,z,.121,gasket,16)
    }
  }
  for(const x of [22.65,24.23,26.45]){
    b.box(x,2.415,-2.45,.052,.048,.982,pipeSteel)
    b.box(x,2.391,-2.45,.031,.004,.964,reveal)
    for(const s of sides){
      const z=-2.45+s*.43
      b.cyl(x,2.754,z,.009,.770,nickel,7)
      for(const y of [2.385,2.45])b.cyl(x,y,z,.02,.02,reveal,6)
      b.box(x,3.14,z,.096,.02,.092,putty)
      b.cyl(x,3.115,z,.019,.03,pipeSteel,6)
      const a=-2.45+s*.25
      // Split clamp on a neoprene saddle. Its through-bolts sit clear of
      // the pipe shell and close through the channel underneath.
      b.box(x,2.45,a,.082,.022,.18,gasket)
      b.rod(x-.016,2.56,a,x+.016,2.56,a,.113,pipeSteel,16)
      for(const t of sides){
        b.box(x,2.543,a+.115*t,.042,.012,.041,nickel)
        b.cyl(x,2.466,a+.125*t,.006,.186,pipeSteel,7)
        for(const h of [2.381,2.553])b.cyl(x,h,a+.125*t,.013,.015,reveal,6)
      }
    }
  }
}
