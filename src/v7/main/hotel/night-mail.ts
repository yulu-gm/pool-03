import type {Kit,Surface} from '../../shared/kit'
import {graphic,fill,border,line,type,circle,stain} from '../../../print'
import {api as a,paint,pi,small,side,out,up,round,screw,rng,ring,bail} from '../craft/shop'
import {bronze,gold,cherry,walnut,dark} from './lamps'

const keyMetal=small(paint('brass',0xb49350,.32))
const verdigris=small(paint('enamel',0x185045,.32))
const tag=(n:number)=>graphic('05:room-key-'+n,58,39,(g,w,h)=>{
  fill(g,'#234238',0,0,w,h)
  type(g,n+'',w/2,19,25,'#e1bf76',w-5,'bold serif')
  stain(g,w,h,.127)
})
const stamp=(n:number)=>graphic('05:folio-'+n,149,93,(g,w,h)=>{
  const ink=n===1?'#344757':'#855249'
  fill(g,['#d7caaa','#b4c5c0','#dbc2a1'][n],0,0,w,h)
  border(g,'#927454',4,4,w-8,h-8,.92)
  type(g,'PORT   ALDER',72,18,16,'#544332',107,'bold serif')
  line(g,'#927454',1,13,31,w-13,31)
  type(g,['MESSAGES','ACCOUNTS','ROOM SERVICE'][n],w/2,41,11,ink,w-25,'bold monospace')
  for(let y=56;y<82;y+=6)line(g,'#96836c',.89,14,y,131,y)
  g.save();g.translate(112,67);g.rotate(-.11)
  border(g,ink,-20,-8,40,16,.79)
  type(g,'FILED',0,0,10,ink,32,'bold monospace')
  g.restore()
  stain(g,w,h,.164)
})
const sheets=graphic('05:stationery-edges',173,57,(g,w,h)=>{
  fill(g,'#e1d4b4',0,0,w,h)
  const r=rng(103)
  for(let j=0;j<45;j++){
    const x=(r()-.5)*w,y=r()*h
    line(g,j%3?'#61443189':'#fff5e6ac',.51+1.4*r(),x,y,x+w*.8,y+r(),x+w,y-r())
  }
  for(const s of side)fill(g,'#52412a7f',w*(s<0?.113:.887),0,2,h)
})

// All key hooks, including the bare ones, pass through the underside
// of the top shelf. The steel eye carries a split ring and an enamel fob.
function roomKey(k:Kit,i:number){
  const n=501+i
  k.cyl(0,.276,0,.021,.012,bronze,11)
  k.rod(0,.272,0,0,.211,0,.0046,keyMetal,7)
  k.rod(0,.212,0,0,.212,.026,.0046,keyMetal,7)
  k.rod(0,.212,.026,0,.226,.028,.0046,keyMetal,7)
  if(i%4===2)return
  k.group(0,.1821,.015,.36*Math.sin(i*1.583),q=>{
    ring(q,[0,0,0],.0228,.0026,bronze,0,20)
    // A folded eye carries the fob. In parallel, the small jump ring
    // passes through the main ring and through the drilled key bow.
    for(const d of side)q.box(-.012,-.023,d*.004,.006,.02,.002,keyMetal)
    q.box(-.012,-.013,0,.006,.002,.01,keyMetal)
    q.box(-.022,-.077,0,.069,.097,.01,round(verdigris,.004))
    q.box(-.022,-.078,.006,.058,.081,.003,round(keyMetal,.002))
    q.box(-.022,-.078,.008,.054,.078,.002,verdigris)
    q.print(-.022,-.081,.0093,.051,.033,tag(n))
    q.cyl(-.022,-.047,.009,.005,.003,keyMetal,9,out)
    ring(q,[.015,-.023425,.006],.014,.00155,keyMetal,pi/2,18)
    ring(q,[.018,-.0413,.013],.0128,.0036,keyMetal,0,19)
    q.box(.024,-.052,.013,.015,.011,.005,keyMetal,[0,0,.36])
    q.box(.037,-.085,.013,.011,.071,.005,keyMetal,[0,0,.305])
    q.box(.039,-.085,.0157,.002,.069,.001,small(gold),[0,0,.305])
    for(const [j,w] of [.007,.011,.004].entries()){
      q.box(.0423+j*.0028+w*.5,-.091-.009*j,.013,w,.006,.005,keyMetal)
    }
  })
}
function bundle(k:Kit,height:number,i:number,s:Surface){
  k.box(0,height/2,0,.278,height,.202,s)
  k.print(0,height/2,.1016,.273,height*.947,sheets)
  const top=height+.0012
  k.box(.002,top,0,.277,.0024,.21,a.manila,-.021)
  k.box(.029,top,-.109,.082,.0024,.016,a.manila,-.021)
  k.box(0,top+.0021,0,.256,.0018,.178,a.paper,.022)
  k.print(0,top+.0032,0,.253,.173,stamp(i),up)
  for(const d of side){
    k.box(d*.096,top+.0035,0,.004,.001,.214,small(a.trim))
    k.box(d*.096,(top+.004)*.5,.106,.004,top+.004,.0019,small(a.trim))
    k.box(d*.096,(top+.004)*.5,-.106,.004,top+.004,.0019,small(a.trim))
  }
}

export function nightMail(b:Kit){
  const w=6.34,n=13,step=(w-.084)/n,rand=rng(731)
  b.group(5.031,0,-6.87,0,k=>{
    k.block(0,1.123,.03,w+.064,2.246,.584,'pigeonholes')
    // 130 mm stand-off over the lobby skirting. A wall cleat carries
    // the upper case while the bottom drawers bear on the plinth.
    for(const y of [.536,2.084])k.box(0,y,-.312,w-.11,.083,.136,dark)
    k.box(0,.3175,-.016,w,.635,.47,walnut)
    k.box(0,.079,.22,w,.138,.019,bronze)
    k.box(0,.609,.234,w,.04,.052,cherry)
    for(let i=0;i<9;i++){
      const x=(i-4)*.698
      k.box(x,.367,.228,.691,.425,.024,round(cherry,.004))
      k.box(x,.367,.243,.655,.387,.013,walnut)
      k.box(x,.361,.251,.151,.052,.005,bronze)
      k.box(x,.361,.254,.126,.038,.003,small(a.manila))
      k.print(x,.361,.256,.123,.036,graphic('05:slips-'+i,80,23,(g,w,h)=>{
        fill(g,'#c8b894',0,0,w,h)
        type(g,['A–C','D–F','G–I','J–L','M–N','O–R','S–T','U–Z','MAIL'][i],w*.5,h*.52,15,'#6d5640',w-14,'bold monospace')
      }))
      bail(k,x,.512,.249,.192,false,bronze)
      for(const s of side)screw(k,x+s*.069,.361,.254,.004,gold)
    }
    k.box(0,1.391,-.217,w,1.534,.063,dark)
    k.box(0,2.1995,0,w+.057,.085,.581,cherry)
    k.box(0,2.232,.30,w+.059,.023,.044,walnut)
    k.box(0,2.187,.30,w+.013,.021,.026,bronze)
    for(let j=0;j<=5;j++){
      const y=.651+.298*j
      k.box(0,y,0,w-.024,.032,.523,cherry)
      k.box(0,y,.267,w-.038,.038,.014,bronze)
      if(j===5)continue
      k.box(0,y+.011,.276,w-.044,.005,.006,small(gold))
    }
    // Three captive strips light the key labels and throw a grazing
    // reflection across the brass. The middle tube was replaced.
    for(let j=-1;j<=1;j++){
      const x=2.038*j,color=j?0xffdfa4:0xffead1
      k.box(x,2.143,.294,1.989,.033,.04,small(a.iron))
      k.box(x,2.122,.295,1.936,.014,.027,{mat:'lamp',emit:1.05,color})
      k.box(x,2.138,.313,2.008,.104,.017,walnut)
      k.light({x,y:2.112,z:.295,w:1.923,d:.026,power:j?.039:.051,color,id:'key rail'})
    }
    for(let i=0;i<=n;i++){
      const v=(i-n*.5)*step
      k.box(v,1.401,.02,.035,1.512,.474,walnut)
      if(i===n)continue
      const x=v+.5*step
      for(let j=0;j<5;j++){
        const y=.651+.298*j
        if(j===4){
          k.box(x,y,.278,.165,.043,.008,round(cherry,.002))
          k.print(x,y,.2827,.145,.033,roomIndex(i+501))
          for(const t of side)screw(k,x+t*.0626,y,.2826,.0031,bronze)
          k.group(x,y,.185,0,q=>roomKey(q,i))
        }else if(rand()>.44){
          const p=rand(),h=.026+.118*p
          k.group(x+.08*(p-.5),y+.016,.064+.073*(p-.5),(p-.5)*.168,
            q=>bundle(q,h,(i+j)%3,p>.4?a.manila:a.paper))
        }
      }
    }
    for(const s of side)k.box(s*(w/2-.012),1.39,0,.038,1.558,.536,cherry)
  })
}
function roomIndex(n:number){
  return graphic('05:mail-index-'+n,119,34,(g,w,h)=>{
    fill(g,'#caab6c',0,0,w,h)
    type(g,n+'',w/2,17,25,'#493527',w-34,'bold serif')
    for(const x of [8,w-8])circle(g,'#60472a',x,h/2,3.1)
  })
}
