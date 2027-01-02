// 01, seen both from the service pocket below the board and at eye
// height on the landing. None of these attachments needs a live update.
import {overhang} from './overhang'
import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,type,line} from '../../../print'
import {along,api,out,rng,screw,small,turned} from '../craft/shop'
import {black,brass,coping,dull,glass,ink,paint,pi,sides,sky,steel,sunDir,tile,trim,up} from './construction'
import {weep} from './weep'

const brushed:Surface={...dull,color:0x9aa097,rough:.4,density:7}
const isolated=small({...black,color:0x323730})
const zinc=small(brushed)
const cast:Surface={mat:'enamel',color:0x566664,rough:.53,density:12,bevel:.002}
const sleeve:Surface={...cast,color:0x647570,rough:.462}
const trace:Surface={mat:'trace',color:0xffffff,rough:.91,density:4}

const salts=Array.from({length:3},(_,k)=>graphic('pool:01 drip '+k,89,167,(g,w,h)=>{
  const r=rng(3711+127*k)
  for(let j=0;j<29;j++){
    const x=w*(.5+.41*(r()-.5)),l=h*(.12+.86*r()**2)
    const leak=g.createLinearGradient(0,0,0,l)
    leak.addColorStop(0,'rgba(82,67,40,.3)');leak.addColorStop(.32,'rgba(135,113,70,.143)')
    leak.addColorStop(1,'rgba(163,136,88,0)')
    g.fillStyle=leak;g.fillRect(x,0,r()**2*6+.7,l)
    for(let i=0;i<l;i++)if(r()<.24)
      fill(g,r()<.39?'rgba(211,204,157,.35)':'rgba(110,90,70,.32)',x+r()**2*9,i,.5+r()*1.5,1.82)
  }
}))

// End-capped and pressure-glazed steel sash. Each lower pane is fixed.
// A third of the smaller lights can be unlatched for ventilation.
// The solar vector points toward the same sky as 02, 03, 08 and 25.
export function highLight(b:Kit,z:number){
  const pitch=.78,w=6*pitch,h=1.704
  const finish:Surface={...paint,color:0xb6bba5,density:5,bevel:.002}
  const stop:Surface={...finish,color:0x9caa9d,density:3,bevel:.001}
  const glazing=small({...black,color:0x354038})
  const leaf=.257,top=h/2-.053,bottom=-top
  b.group(14.52,3.962,z,-pi/2,f=>{
    // Align each backing pane to the glass that owns it. A repaired
    // light uses a denser grade of wire glass than its neighbours.
    f.block(0,0,0,w,h,.172,'pool-window')
    for(const s of sides){
      f.box(s*(w/2-.028),0,0,.056,h,.152,finish)
      f.box(0,s*(h/2-.0265),0,w-.112,.053,.152,finish)
      f.box(s*(w/2-.052),0,.085,.024,h-.006,.018,stop)
    }
    f.box(0,-h/2+.017,.149,w-.001,.034,.146,coping)
    f.box(0,bottom-.011,.086,w-.116,.022,.020,stop)
    f.box(0,bottom-.016,.126,w-.116,.005,.064,brushed)
    f.box(0,bottom-.011,.157,w-.116,.012,.004,zinc)
    for(let i=0;i<6;i++){
      const a=-w/2+i*pitch+(i?.031:.056),c=-w/2+(i+1)*pitch-(i===5?.056:.031)
      const x=(a+c)/2,span=c-a
      const vent=i===(z< -12?2:1)||i===4
      const amber=z< -12&&i===1
      f.box(-w/2+(i+.5)*pitch,0,-.121,pitch,h,.042,
        {...sky,emit:amber?2.613:3.125,color:amber?0xffefd3:0xdeeeff})
      if(i){
        f.box(a-.031,0,.006,.062,2*top,.152,finish)
        f.box(a-.031,0,.087,.039,2*top-.002,.010,stop)
        for(const y of [bottom+.086,leaf-.047,top-.075])screw(f,a-.031,y,.092,.0057)
      }
      f.box(x,leaf,.006,span,.056,.135,finish)
      for(const [v0,v1]of [[bottom,leaf-.028],[leaf+.028,top]]){
        const v=(v0+v1)/2,d=v1-v0
        f.box(x,v,-.047,span-.002,d-.002,.013,glass)
        for(const s of sides){
          f.box(x+s*(span/2-.009),v,-.035,.018,d,.011,glazing)
          f.box(x,v+s*(d/2-.009),-.035,span-.036,.018,.011,glazing)
          f.box(x+s*(span/2-.006),v,-.018,.012,d,.023,stop)
          f.box(x,v+s*(d/2-.006),-.018,span-.024,.012,.023,stop)
        }
      }
      for(const side of sides)f.box(x+side*span*.361,bottom-.01,.0965,.044,.006,.001,isolated)
      if(vent){
        const d=top-leaf-.028
        for(const s of sides){
          const pos=x+s*span*.338
          f.box(x,(top+leaf+.028)/2+s*(d/2-.016),.032,span-.002,.032,.075,finish)
          f.box(x+s*(span/2-.017),(top+leaf+.028)/2,.032,.032,d-.064,.075,finish)
          f.box(pos,leaf,.076,.095,.042,.005,brushed)
          f.cyl(pos,leaf+.027,.081,.008,.114,zinc,9,along)
          f.box(pos,leaf+.046,.073,.039,.032,.007,zinc)
          for(const j of sides)screw(f,pos+j*.033,leaf-.006,.0785,.004)
        }
        f.box(x,top,.079,.114,.073,.006,brushed)
        f.box(x,top-.014,.097,.031,.031,.030,zinc)
        f.rod(x,top-.014,.112,x+.048,top-.078,.126,.008,steel,9)
        f.cyl(x+.048,top-.078,.126,.011,.023,isolated,9,out)
        for(const s of sides)screw(f,x+.046*s,top+.011,.082,.005)
      }
      if(z< -12?i===2||i===4:i===1){
        const p=x-.361*span,len=.253+.043*i
        f.print(p,bottom-.028,.223,.113,.027,salts[i%3],0,trace)
        f.print(p,-h/2-len/2,.152,.188,len,salts[i%3],0,trace)
      }
    }
    // Rays cross the metal mullions at a grazing angle. A local −Z is
    // the outward normal here, while the P−1 X reflection happens later.
    f.light({x:0,y:0,z:-.08,w:w-.112,d:h-.106,color:0xe0eeff,circuit:8,power:2.58,
      normal:[0,0,1],fixedSun:true,canopy:overhang,sunPower:4.44,sun:[sunDir[2],sunDir[1],-sunDir[0]],id:'01 eastern light'})
  })
}

const band=graphic('pool:01 waste band',188,71,(g,w,h)=>{
  const r=rng(521)
  fill(g,'#bea56c',0,0,w,h)
  type(g,'DRAIN',w*.38,h*.53,37,'#383b36',116,'bold monospace')
  line(g,'#383b36',6,153,13,153,55)
  line(g,'#383b36',6,136,38,154,55)
  line(g,'#383b36',6,170,38,152,55)
  for(let i=0;i<523;i++)fill(g,i%2?'rgba(67,53,38,.31)':'rgba(188,175,138,.44)',w*r(),h*r(),1+3*r(),.36+r())
})
const halo=graphic('pool:01 drain salts',127,127,(g,w,h)=>{
  const r=rng(3182)
  for(let j=0;j<3243;j++){
    const a=r()*2*pi,d=.254+r()**3*.227,s=r()**2
    fill(g,r()<.53?'rgba(127,89,51,.44)':'rgba(191,171,125,.45)',w*(.5+d*Math.sin(a)),h*(.5+d*Math.cos(a)),1+s*2.1,.6+r())
  }
})

export function waste(b:Kit){
  const wall=-17.13
  for(const [x,r,z] of [[13.66,.082,-16.94],[14.085,.142,-16.875]]){
    const fat=r>.1
    // Cast-iron barrel, sealed sleeve and bolted floor flange. Separate
    // supports keep both collar bolts clear of the second stack.
    b.cyl(x,2.725,z,r,5.45,cast,18)
    b.block(x,2.725,z,r*2+.021,5.45,r*2+.021,'01-stack')
    b.cyl(x,.015,z,r+.052,.03,brushed,20)
    b.cyl(x,5.426,z,r+.051,.048,sleeve,18)
    const d=2*(z-wall)-.014
    b.print(x,.0018,z,d,d,halo,up,trace)
    for(let i=0;i<6;i++)b.cyl(x+(r+.032)*Math.sin(i*pi/3),.036,z+(r+.032)*Math.cos(i*pi/3),.0105,.012,small(api.iron),6)
    for(const y of [.219,2.951,4.866]){
      const h=fat?.133:.107
      b.cyl(x,y,z,r+.014,h,sleeve,18)
      for(const s of sides){
        b.cyl(x,y+s*h*.5,z,r+.018,.019,brushed,18)
        b.cyl(x,y+s*(h/2+.012),z,r+.011,.008,isolated,18)
      }
    }
    for(const y of [1.031,2.479,4.279]){
      b.box(x,y,wall+.008,.171,.183,.016,cast)
      for(const s of sides)b.cyl(x+s*.063,y+.058*s,wall+.024,.015,.016,brushed,6,out)
      const d=z-r-.012-wall-.016
      b.box(x,y,wall+.016+d/2,.051,.052,d,brushed)
      b.cyl(x,y,z,r+.012,.057,brushed,18)
      for(const s of sides){
        const p=x+s*(r+.034)
        b.box(p,y,z,.062,.051,.022,brushed)
        b.cyl(p,y,z+.018,.009,.015,small(brass),6,out)
      }
    }
    // Threaded cleanout with a square drive on the removable cover.
    const v=fat?.656:.499,p=z+r+.048
    b.cyl(x,v,z+(p-z)/2,r*.77,p-z,cast,17,out)
    turned(b,[x,v,p],[[r*.78,-.026],[r*.907,-.019],[r*.907,.018],[r*.86,.024],[r*.695,.024]],
      brushed,18,out)
    b.cyl(x,v,p+.024,r*.705,.008,isolated,17,out)
    b.cyl(x,v,p+.034,r*.647,.018,patinated,17,out)
    b.box(x,v,p+.055,r*.661,r*.661,.034,patinated,[0,0,fat?.157:-.436])
    b.block(x,v,p+.014,r*1.812,r*1.812,.119,'01-cleanout')
    if(fat){
      const w=.19
      b.box(x,1.573,z+r+.004,w,.083,.008,brushed)
      b.print(x,1.573,z+r+.009,w-.005,.073,band)
      for(const s of sides)b.box(x+s*(w/2-.004),1.573,z+r-.023,.008,.074,.046,zinc)
    }
  }
}
const patinated:Surface={...brass,color:0x927852,rough:.387,density:11,bevel:.003}

// Precast cantilever on two bearing caps. Give the two longitudinal beams
// their own neoprene pads. The original crosshead ran through the ceramic
// face of each column by 175 mm.
export function bearings(b:Kit){
  const bars=[-16.574,-14.866]
  const body:Surface={mat:'concrete',color:0xbcc6c2,rough:.68,density:9,scale:.863}
  const seat:Surface={...black,shadow:true,density:11}
  for(const z of bars)b.box(1.275,2.2515,z,10.75,.267,.305,body)
  for(const x of [.311,4.627]){
    const z=-15.715
    b.box(x,.091,z,.721,.182,2.085,trim)
    b.box(x,.1926,z,.709,.0212,2.073,ink)
    b.box(x,1.0816,z,.69,1.7568,2.052,tile)
    b.block(x,.98,z,.699,1.96,2.061,'01-pier')
    b.box(x,2.028,z,1.012,.136,2.293,{...coping,density:11})
    for(const v of bars){
      b.box(x,2.107,v,.593,.022,.332,seat)
      for(const s of sides){
        b.box(x+s*.399,2.104,v,.074,.016,.29,brushed)
        for(const t of sides)b.cyl(x+s*.399,2.122,v+t*.103,.015,.02,zinc,6)
      }
    }
    weep(b,x-.3466,1.96,z-.848,.23,.487,-pi/2,x>1?4:5)
  }
}
