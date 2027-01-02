import * as T from 'three'
import type { Kit } from '../../shared/kit'

// Ceramic numerals are cut from 5 mm sheet. Their curves remain continuous
// at the opposite side of the pool, where a small alpha-tested label would
// collapse to a few blocky mip texels. Paths use a 64 × 100 drafting grid.
function numeral(char:string){
  const p=new T.Shape()
  const start=(x:number,y:number)=>p.moveTo(x,y)
  const line=(x:number,y:number)=>p.lineTo(x,y)
  const curve=(a:number,b:number,c:number,d:number,x:number,y:number)=>p.bezierCurveTo(a,b,c,d,x,y)
  const eye=(x:number,y:number,w:number,h:number)=>{
    const q=new T.Path()
    q.absellipse(x,y,w,h,0,2*Math.PI,false,0)
    p.holes.push(q)
  }
  if(char==='0'){
    start(32,100);curve(55,100,62,82,62,50);curve(62,18,55,0,32,0)
    curve(9,0,2,18,2,50);curve(2,82,9,100,32,100)
    const q=new T.Path()
    q.moveTo(32,86);q.bezierCurveTo(20,86,18,73,18,50);q.bezierCurveTo(18,27,20,14,32,14)
    q.bezierCurveTo(44,14,46,27,46,50);q.bezierCurveTo(46,73,44,86,32,86)
    p.holes.push(q)
  }else if(char==='1'){
    start(9,65);line(9,81);curve(21,84,28,92,31,99);line(45,99);line(45,1)
    line(28,1);line(28,76);curve(23,71,15,67,9,65)
  }else if(char==='2'){
    start(3,1);curve(3,21,12,30,25,42);curve(41,57,46,63,46,73)
    curve(46,82,42,87,33,87);curve(24,87,19,82,18,68);line(3,70)
    curve(4,90,15,100,33,100);curve(51,100,61,90,61,74);curve(61,58,53,49,36,34)
    curve(29,28,22,22,21,16);line(62,16);line(62,1)
  }else if(char==='3'){
    start(3,74);curve(6,93,17,100,32,100);curve(50,100,60,89,60,75)
    curve(60,65,56,57,47,53);curve(58,50,63,41,63,29);curve(63,10,50,0,32,0)
    curve(16,0,5,9,2,27);line(17,30);curve(19,19,23,14,32,14);curve(42,14,47,20,47,30)
    curve(47,41,40,46,29,46);line(24,46);line(24,59);line(29,59)
    curve(39,59,44,65,44,74);curve(44,82,39,87,32,87);curve(24,87,20,81,18,71)
  }else if(char==='4'){
    start(51,1);line(36,1);line(36,23);line(0,23);line(0,38);line(36,99);line(51,99)
    line(51,37);line(63,37);line(63,23);line(51,23)
    const q=new T.Path()
    q.moveTo(36,37);q.lineTo(36,74);q.lineTo(14,37);q.closePath();p.holes.push(q)
  }else{
    start(32,100);curve(49,100,59,90,59,75);curve(59,66,55,58,47,54)
    curve(57,50,62,41,62,29);curve(62,11,51,0,32,0);curve(13,0,2,11,2,29)
    curve(2,41,7,50,17,54);curve(9,58,5,66,5,75);curve(5,90,15,100,32,100)
    eye(32,74,12,13.3);eye(32,30,14,16)
  }
  p.closePath()
  return p
}
export function inlay(b:Kit,x:number,y:number,z:number,yaw:number,w:number,h:number,number:string){
  b.group(x,y,z,yaw,f=>{
    for(let i=0;i<2;i++){
      const p=numeral(number[i])
      const g=new T.ExtrudeGeometry(p,{depth:.005,steps:1,bevelEnabled:false,curveSegments:10})
      g.translate(-32+(i-.5)*72,-50,0)
      // P−1 is reflected on X. Reverse winding once after mirroring the glyph.
      g.scale(-w/136,.944*h/100,1)
      g.deleteAttribute('uv')
      const indices=[]
      for(let j=0;j<g.getAttribute('position').count;j+=3)indices.push(j,j+2,j+1)
      g.setIndex(indices)
      f.mesh(g,0,0,-.003,{mat:'ceramic',color:0x29454e,rough:.41,density:11})
    }
  })
}
