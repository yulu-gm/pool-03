import { graphic, line, fill, type, stain, circle } from '../../../../print'
import { hides } from '../../../shared/world'
import type { Kit } from '../../../shared/kit'
import { api as a, paint, small, pi, side, up, screw, tube, rng, label } from '../shop'
import { foldedEdge } from '../storage'
import { wardrobeMotion } from '../wardrobe'
import { stockForm, drape } from '../paper'
import { glaze, rub, tape, touch } from './wear'
import { dispatchCarrier } from '../records-night'
import { boxFile } from './stationery'

const torn=graphic('v7-old-staff-tag',127,46,(g,w,h)=>{
  const r=rng(833)
  fill(g,'#c9b181',0,0,w,h)
  line(g,'#504633',1,10,34,116,34)
  type(g,'P. Grant',61,23,22,'#323952',90,'pen:gate')
  stain(g,w,h,.32)
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<240;i++){
    const x=r()*w,y=r()*h
    if(x<14||y<4||y>40||x>110-y*.6)circle(g,'#070503',x,y,1+6*r())
  }
})

// The whorl breaks up into short oily ridges where a hand pressed
// against the painted lip. A single 36 x 46 drop serves all finger pads.
const whorl=graphic('v7-shelter-oil',36,46,(g,w,h)=>{
  const r=rng(509)
  g.translate(w*.5,h*.52)
  for(let i=2;i<18;i+=1.5){
    g.strokeStyle=i%3===2?'#462e1d60':'#4536228e'
    g.lineWidth=.5+r()*.7
    g.beginPath()
    g.ellipse(.4*Math.sin(i),-.06*i,i*.89,i*1.14,.29,.37+r(),6.12-r()*.61)
    g.stroke()
  }
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<54;i++)circle(g,'#0909098d',r()*34-17,r()*39-19,.3+1.9*r())
})

export function changing(b:Kit){
  for(const h of hides)if(h.kind==='locker')b.group(h.x,0,h.z,h.a,k=>{
    for(const s of side){
      // Same pivot, hand and travel as the actual vented door. No finish
      // covers the slots at standing or kneeling height.
      k.motion(wardrobeMotion(h.id,s),q=>{
        const u=.269*s,linen=h.id==='linenLocker'
        if(linen===(s<0))q.print(u,1.426,.471,.161,.055,label(linen?'PERSONAL':'COATS','','#dad0ab','#393930',115,36))
        else q.print(u,1.426,.4719,.146,.043,rub[0],0,glaze)
        // Heel wear, hand grease and a former tag on the inner skin.
        q.group(.251*s,0,.42,pi,r=>{
          if(linen===(s>0)){
            r.print(.112*s,1.532,.0008,.058,.037,touch,[0,0,.38*s],glaze)
            for(const t of [-1,0,1])r.print((.118+.02*t)*s,1.546-.008*t*t+.004*t,.0013,
              .017,.023,whorl,[0,0,-.21*s+t*.13],{...glaze,rough:.31})
            r.print(.124*s,.935,.001,.046,.059,rub[0],[0,0,.41*s],glaze)
          }else{
            r.print(-.086*s,1.545,.001,.094,.027,rub[linen?0:1],[0,0,.04*s],glaze)
            r.print(.101*s,1.164,.001,.054,.117,touch,[0,0,-s*.118],glaze)
          }
          if(linen){
            // Moisture runs into the hem. No rust band on the dry
            // meeting-room pair, where the wear is from shoe toes.
            r.print(.014*s,.174,.001,.376,.039,foldedEdge(s>0?2:5),0,{...glaze,rough:.94})
            if(s>0)r.print(.034,.785,.001,.19,.113,tape,[0,0,.096],glaze)
            else r.print(-.074,.547,.001,.208,.03,foldedEdge(3),0,{...glaze,rough:.92})
          }else r.print(-.027*s,.234,.001,.192,.047,rub[s>0?0:1],[0,0,-.10*s],glaze)
        })
        q.print(u-.081*s,.241-.028*s,.4633,s<0?.281:.186,.067,rub[s<0?1:0],[0,0,.087*s],glaze)
        if(linen)q.print(u,.173,.463,.38,.035,foldedEdge(s>0?0:6),0,{...glaze,rough:.92})
        q.print(s*.142,1.102-.026*s,.4636,.078,s<0?.191:.124,touch,0,glaze)
        q.print(s*.132,.889+.013*s,.4638,s<0?.152:.109,.066,rub[s<0?0:1],[0,0,.216*s],glaze)
        if(linen&&s===-1)q.print(u,1.292,.4631,.141,.049,torn,[0,0,.057])
        if(!linen&&s===1)q.print(u,1.211,.4632,.21,.168,tape,[0,0,-.084],glaze)
        for(const t of side){
          screw(q,s*.081,1.133+t*.096,.476,.004,a.iron)
          screw(q,u+t*.197,.57,.463,.0037)
        }
      })
    }
  })
}

const meter=graphic('v7-paper-counter',156,44,(g,w,h)=>{
  const r=rng(372)
  fill(g,'#4a4b42',0,0,w,h)
  for(let j=0;j<6;j++){
    fill(g,'#26271e',7+j*24,6,21,h-12)
    type(g,'187503'[j],17+j*24,20+r()*5,22,j===5?'#c99173':'#ded7c1',18,'bold monospace')
  }
  stain(g,w,h,.15)
})
const toner=graphic('v7-toner',157,67,(g,w,h)=>{
  const r=rng(774)
  for(let j=0;j<3;j++){
    g.save();g.translate(37+j*37,37-8*Math.sin(j));g.rotate(.3-r()*.45)
    for(let i=0;i<14;i++){
      g.beginPath();g.ellipse(0,0,.7+i,2+i*1.63,0,r()*3,2*pi-r()*2)
      g.strokeStyle='#30353643';g.lineWidth=.8;g.stroke()
    }
    g.restore()
  }
  for(let i=0;i<235;i++)circle(g,'#32291e6a',w*r(),h*r(),r()*.89)
})

export function duplicator(b:Kit){
  b.group(-10.46,0,-9.6,-pi/2,k=>{
    k.box(.286,1.003,.838,.147,.057,.01,a.stone)
    k.print(.286,1.003,.844,.128,.038,meter)
    k.group(0,1.146,.657,0,q=>{
      q.print(.134,-.0157,.0975,.143,.052,toner,[.161,0,0],glaze)
      q.print(-.207,-.0157,.0975,.237,.057,rub[0],[.161,0,0],glaze)
    })
    for(let j=0;j<3;j++){
      const y=.269+j*.211
      k.print(.026,y,.5795,.315,.058,touch,0,glaze)
      k.box(.326,y,.58,.085,.014,.003,small(a.iron))
      k.box(.326,y,.583,.08,.006,.004,j===1?a.sage:a.paper)
      k.box(.336+j*.012,y,.585,.01,.013,.002,small(a.red))
    }
    k.print(-.167,.201,.5794,.208,.036,rub[0],0,glaze)
    drape(k,[-.287,1.3104,-.097],.216,.279,stockForm(3),up,.013,true)
    k.print(-.283,1.311,.249,.155,.093,toner,up,glaze)
    for(const s of side){
      k.box(s*.401,1.253,.485,.078,.024,.013,a.rim)
      k.box(s*.401,1.253,.493,.032,.016,.005,a.iron)
      screw(k,s*.401,1.253,.496,.004)
    }
  })
}

function bundle(b:Kit,x:number,z:number,yaw:number){
  b.group(x,1.88,z,yaw,k=>{
    for(let j=0;j<4;j++)k.box(.002*Math.sin(j),.019+.038*j,0,.398,.038,.299,j%2?a.paper:a.manila,.032*Math.sin(3*j))
    for(const s of side){
      const u=.112*s
      k.box(u,.153,0,.012,.002,.305,a.trim)
      for(const t of side)k.box(u,.076,t*.152,.012,.154,.002,a.trim)
    }
    tube(k,[[-.112,.155,.036],[-.081,.177,.021],[-.066,.167,.058],
      [-.112,.155,.051],[-.121,.156,.126]],.002,small(a.trim),11,5)
  })
}

export function returns(b:Kit){
  // Paper was moved above the leak. The actual wet floor, tide marks and
  // corrosion belong to the records room, not to these dry goods.
  boxFile(b,-24.994,1.88,-12.345,pi/2-.04,1)
  bundle(b,-25.005,-13.062,pi/2+.063)
  bundle(b,-21.777,-6.63,pi/2-.012)
  b.group(-24.99,0,-12.72,pi/2,k=>{
    k.print(-.883,1.576,.339,.223,.126,tape,[0,0,.036],glaze)
    drape(k,[.281,1.536,.339],.194,.26,stockForm(1),[0,0,-.078],.021)
    k.box(.287,1.659,.344,.09,.019,.009,a.iron)
    k.print(1.523,.635,.339,.327,.094,rub[1],0,glaze)
  })
  // Fit all fasteners and scuff decals to the same local hinge as the leaf.
  b.group(6.73+5*1.444,0,-9.089,0,k=>{
    k.motion({key:'dispatch',show:true,...dispatchCarrier},q=>{
      q.box(0,.217,.003,1.105,.28,.006,paint('steel',0x7d7962,.49))
      for(const s of side){
        for(const x of [-.501,0,.501])screw(q,x,.217+.112*s,.006,.006,a.iron)
        q.box(.479*s,1.047,.023,.062,.136,.046,a.iron)
        for(const y of [.995,1.098])screw(q,.478*s,y,.046,.005,a.brass)
        for(const t of side)screw(q,s*.263,1.774+t*.101,.001,.005,a.brass)
      }
      q.print(-.166,.167,.0069,.433,.087,rub[0],[0,0,.097],glaze)
      q.print(.218,.302,.0069,.274,.039,rub[1],0,glaze)
      q.print(-.273,1.254,.001,.288,.212,tape,[0,0,-.058],glaze)
    })
  })
}
