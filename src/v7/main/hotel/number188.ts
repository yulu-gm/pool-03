import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,fill,border,line,type,stain} from '../../../print'
import {side,paint,screw} from '../craft/shop'

// The original cast address survived the relabelling of the winter
// garden. Retain its mounting points and leave an enamel margin for screws.
const plate=graphic('188-garden-court',412,174,(g,w,h)=>{
  const ink='#d7b987'
  fill(g,'#153631',0,0,w,h)
  border(g,ink,4,6,w-8,h-12,1.7)
  border(g,ink,9,12,w-18,h-24,.8)
  line(g,ink,1.6,218,34,218,140)
  type(g,'G A R D E N',305,66,35,'#e8d8b4',132,'bold serif')
  type(g,'C O U R T',305,112,35,'#e8d8b4',121,'bold serif')
  stain(g,w,h,.068)
})
function casting(eight:boolean){
  // H+2 reflects X. Build the mould from the face of the in-game wall,
  // where decreasing X reads left to right.
  const s=new T.Shape()
  if(eight){
    s.moveTo(52,12)
    s.bezierCurveTo(137,52,93,166,0,166)
    s.bezierCurveTo(-95,166,-132,61,-54,12)
    s.bezierCurveTo(-154,-27,-114,-167,0,-167)
    s.bezierCurveTo(110,-167,152,-31,52,12)
    for(const [y,w,h]of [[87,48,50],[-73,55,61]]){
      const counter=new T.Path()
      counter.absellipse(0,y,w,h,0,Math.PI*2,false,0)
      s.holes.push(counter)
    }
  }else{
    s.moveTo(-79,-164)
    for(const [x,y]of [[77,-164],[77,-138],[24,-131],[24,100],[73,84],[80,109],
      [-3,164],[-28,164],[-28,-131],[-79,-138]])s.lineTo(x,y)
    s.closePath()
  }
  const g=new T.ExtrudeGeometry(s,{depth:18,bevelEnabled:true,bevelThickness:2.8,
    bevelSize:2.8,bevelSegments:1,curveSegments:4})
  g.scale(.001,.001,.001)
  return g
}
export function courtNumber(k:Kit){
  const castingMetal={...paint('brass',0xd5ad65,.32),density:17}
  const enamel={...paint('enamel',0x273328,.43),density:20}
  k.box(0,3.091,0,1.658,.512,.067,enamel)
  k.print(0,3.091,.03384,1.629,.485,plate,0,
    {mat:'enamel',color:0xf5f0e0,rough:.49,density:46})
  const eight=casting(true)
  for(const [i,x]of [.618,.376,.117].entries())k.mesh(i?eight:casting(false),x,3.091,.03669,castingMetal)
  for(const s of side)for(const t of side)screw(k,s*.756,3.091+t*.191,.03388,.013,castingMetal)
}
