// Small equipment fitted against the surveyed walls, frames and ductwork.
// Nothing projects into the shaft, rolling curtain or walking openings.
import * as T from 'three'
import type {Kit} from '../../shared/kit'
import {graphic,type,fill,line,stain,border} from '../../../print'
import {api as a,side,pi,small,paint,round,out,along,up,screw,tube,label,rng,skin} from '../craft/shop'
import {duct} from './overhead'
import {dust,rub,spall,seep,scour} from './wear'

const cap=small(a.steel),iron=small(a.iron),dark=small(a.rim),rubber=small(a.ink)
const cord=small(paint('rubber',0x413f35,.89))
const housing=paint('enamel',0x75786c,.59)
const louvers=small(paint('steel',0x777e72,.52))

export function whip(k:Kit,drop:number){
  // Flexible feed falls out of the same deck insert as the left support
  // rod and enters through the strain relief on top of the ballast.
  tube(k,[[-.431,drop-.024,.022],[-.428,drop-.079,.023],
    [-.37,.123+(drop-.197)*.39,.045],[-.331,.146,.033],[-.33,.106,.031]],.0079,cord,7,5)
  k.cyl(-.33,.109,.031,.021,.031,iron,7)
  k.cyl(-.431,drop-.038,.022,.014,.024,cap,6)
}

// Recessed black throat concealed by individual pitched vanes. Front
// offsets include the frame thickness and the outer flanges of the blades.
function exhaust(b:Kit,width:number,rows:number){
  const h=rows*.058+.078
  b.box(0,0,.018,width,h,.036,housing)
  b.box(0,0,.038,width-.061,h-.051,.007,a.black)
  for(let i=0;i<rows;i++){
    const y=(i-(rows-1)*.5)*.058
    b.box(0,y,.071,width-.065,.008,.069,louvers,[.76,0,0])
    b.box(0,y-.022,.097,width-.065,.009,.008,iron)
  }
  for(const s of side){
    b.box(s*(width*.5-.018),0,.064,.036,h,.091,iron)
    b.box(0,s*(h*.5-.016),.064,width-.066,.032,.091,iron)
    for(const t of side)screw(b,s*(width*.5-.019),t*(h*.5-.047),.1095,.0064)
  }
  for(let i=0;i<(width>1.58?2:1);i++){
    const x=width>1.58?width*(i-.5)/3:0
    b.box(x,0,.103,.024,h-.055,.018,housing)
  }
}

const check=graphic('B1:month',184,247,(g,w,h)=>{
  const ink='#333533',red='#873128',mono='bold monospace',blue='#233848'
  fill(g,'#d6c697',0,0,w,h)
  border(g,ink,5,5,w-10,h-10,1.5)
  type(g,'INSPECTION',92,43,22,red,w-19)
  type(g,'VALVE   V-32',92,67,14,ink,w-26,mono)
  line(g,ink,3,11,84,173,84)
  for(const x of [68,129])line(g,ink,1,x,85,x,222)
  const rows=[['DATE','PRESS.','BY'],['3/9','90','ML'],['4/6','92','ML'],['5/7','91','DB'],['6/8','91','ML'],['7/7','92','DB']]
  for(let i=0;i<rows.length;i++){
    const y=95+i*21
    line(g,ink,1,11,y+11,173,y+11)
    for(let j=0;j<3;j++){
      g.save();g.translate([39,99,152][j],y)
      if(i)g.rotate(-.094+.061*Math.sin(i+5*j))
      type(g,rows[i][j],0,0,i?15:12,i?blue:ink,j===2?29:51,i?'italic bold serif':mono)
      g.restore()
    }
  }
  type(g,'1998   /   PLANT   B1',92,227,11,ink,150,mono)
  stain(g,w,h,.23)
})

export function station(b:Kit){
  // The dated card is fixed to the actual support next to the middle
  // north valve. Hardware stays within the frame’s depth allowance.
  b.group(14.74,1.521,-3.85,0,k=>{
    k.box(0,0,.056,.202,.287,.011,dark)
    k.box(0,0,.063,.188,.264,.003,a.manila)
    k.print(0,0,.066,.184,.251,check)
    k.box(0,.119,.069,.108,.032,.009,iron)
    for(const t of side)screw(k,.036*t,.119,.074,.004)
    k.cyl(0,.105,.077,.005,.096,cap,9,along)
    k.print(0,.397,.052,.09,.067,label('02','','#e0c071','#39372b',63,42))
  })
  // Bare conduit, sealed outdoor box and drop to the end of the run.
  b.group(25.65,0,3.736,-pi/2,k=>{
    k.box(0,2.47,.038,.297,.321,.078,round(housing,.008))
    k.box(0,2.47,.081,.273,.301,.01,dark)
    k.box(0,2.47,.089,.267,.293,.008,iron)
    for(const s of side)for(const t of side)screw(k,s*.12,2.47+t*.128,.093,.0055)
    k.print(0,2.49,.094,.184,.076,label('SUPERVISORY','FIRE MAIN','#933624','#d6cec0',142,61))
    k.rod(0,2.631,.041,0,3.396,.041,.013,iron)
    for(const y of [2.646,3.366])k.cyl(0,y,.041,.022,.032,cap,6)
    k.rod(-1.45,2.389,.044,-.131,2.389,.044,.012,iron)
    k.box(-1.45,2.389,.041,.086,.094,.084,dark)
    k.cyl(-1.45,2.249,.041,.012,.242,iron,8)
  })
  for(const [x,z,u,w] of [[12.071,-2.514,.72,.38],[13.804,3.176,.875,.32],[4.702,-2.466,.631,.379]]){
    b.print(x,.0021,z,u,w,rub,[-pi/2,0,-.24+x*.061],dust)
    b.print(x-.21,.0024,z+.123,u*.87,w*.94,sill,up,dust)
  }
  // Restrict deposits to risers just below the sleeve or support foot.
  for(const [x,y,z,angle] of [[5.21,3.396,5.848,pi],[19.664,3.396,-5.148,0],
    [12.73,1.87,5.848,pi],[3.09,2.924,-5.148,0]])
    seep(b,x,y,z,angle,.726,1.83,x>10?0:2)
  for(const i of [1,2,3,4]){
    const x=1.9+i*4.28,post=.35+(i%2?4.2:-4.2)
    b.print(x,.0017,post,.672,.534,spall,[-pi/2,0,-i*.451],dust)
    b.print(x,.213,post+(i%2?-.052:.052),.102,.41,rub,i%2?pi:0,dust)
  }
}

const sill=graphic('B1:sill',285,115,(g,w,h)=>{
  const r=rng(931)
  for(let i=0;i<164;i++){
    const y=h*r(),x=15+(w-97)*r(),l=r()**2*84
    g.globalAlpha=.081+r()*.34
    line(g,i%4?'#3a332b':'#e3d8b8',.41+r()**2*3.7,x,y,x+l,y+.73*r())
  }
  scour(g,w,h,r,573,.69)
})

export function garageAir(b:Kit){
  // Upper return above the west curb. The feeder is visible on the wall
  // and bends back into the housing at the elevation of the nearest lamp.
  b.group(-25.65,2.152,5.941,pi/2,k=>{
    exhaust(k,2.313,11)
    k.box(1.44,0,.051,.226,.278,.102,housing)
    k.box(1.44,0,.108,.218,.27,.013,dark)
    k.print(1.44,.031,.116,.165,.084,label('EXHAUST','EF - 2','#213531','#e3dbba',131,67))
    k.rod(1.143,0,.052,1.36,0,.052,.024,iron)
    k.cyl(1.44,.321,.054,.013,.372,iron,8)
    k.box(1.44,.518,.058,.086,.067,.092,dark)
    for(const s of side)screw(k,1.44+.087*s,-.094,.115,.0064)
  })
  for(const [z,y,w] of [[2.782,1.043,1.17],[7.342,.933,1.36],[4.071,1.245,.71]]){
    b.print(-25.636,y,z,w,.132,rub,pi/2,dust)
    b.print(-25.635,y,z,w*1.19,.123,sill,pi/2,dust)
  }
  b.print(-25.648,.623,5.841,1.239,.408,spall,pi/2,dust)
  b.print(-25.648,1.49,3.569,1.432,.312,sill,pi/2,dust)
  seep(b,-25.648,1.777,6.027,pi/2,1.451,.426,2)
  seep(b,-25.648,2.664,1.111,pi/2,.614,1.27,1)
  for(const [x,dir] of [[6.348,1],[14.903,-1],[19.232,1]]){
    const z=(dir===1?6.05:16.3)+dir*(duct.offset+duct.depth*.5)
    b.group(x,duct.y,z,dir===1?0:pi,k=>exhaust(k,1.394,5))
  }
  for(const [x,dir] of [[5.426,1],[12.429,-1],[17.496,1],[19.883,-1]]){
    const z=dir===1?6.05:16.3,yaw=dir===1?0:pi
    b.print(x,1.367,z+dir*.017,1.59,.272,sill,yaw,dust)
    b.print(x+.813,.834,z+dir*.002,1.549,.362,rub,yaw,dust)
    b.print(x,.286,z+dir*.002,1.5,.106,spall,yaw,dust)
  }
  b.print(-2.2458,.674,.871,.664,.301,rub,pi/2,dust)
  b.print(-2.5742,.431,1.982,.908,.412,sill,-pi/2,dust)
  b.print(-2.5742,.47,-.061,1.672,.164,rub,-pi/2,dust)
}


const abrasions=graphic('B1:tab',183,126,(g,w,h)=>{
  const r=rng(819)
  for(let i=0;i<78;i++){
    const x=w*(.5+.17*(r()-.5)),y=h*(.36+.4*r())
    g.globalAlpha=r()*.39
    line(g,i%3?'#563d2d':'#ded7c0',.21+r()**3*4,x,y,x+r()**3*51-21,y+r()*21)
  }
  scour(g,w,h,r,571)
})

const sole=graphic('B1:insulation',411,188,(g,w,h)=>{
  const r=rng(813)
  fill(g,'#353834',0,0,w,h)
  for(let i=0;i<103;i++){
    const x=i*4
    line(g,'#1d1f1c',2.32,x,0,x,h)
    line(g,'#464945',1,x+1.37,0,x+1.37,h)
  }
  for(let i=0;i<418;i++){
    g.globalAlpha=.049+r()*.217
    const x=w*(.54+.68*(r()-.5)),y=h*(.53+.48*(r()-.5))
    line(g,'#a39f88',.36+r()*1.21,x,y,x+(.5-r())*7,y-r()**2*12)
  }
})

// Immediately below the active disconnect, with enough clearance for
// the existing temporary lead at the left of the riser.
export function insulation(k:Kit){
  skin(k,[.128,0,.849],[[1.786,.833,.027,0],[1.754,.809,.023,.011]],rubber)
  k.print(.128,.0118,.849,1.724,.772,sole,up)
  for(const s of side){
    k.print(s*.622,1.058,.352,.131,.334,abrasions,0,dust)
    k.print(s*.455,1.107,.394,.107,.117,abrasions,0,dust)
    k.print(s*.869,.118,.352,.683,.151,rub,0,dust)
    k.print(s*.938,.621,.353,.313,.113,sill,0,dust)
  }
  k.print(-.122,.47,.393,.329,.174,sill,0,dust)
  k.print(-1.031,.546,.352,.473,.341,abrasions,0,dust)
  k.print(.374,1.532,.393,.077,.184,abrasions,0,dust)
}

const tile=graphic('B1:VCT',360,360,(g,w,h)=>{
  const r=rng(271)
  for(let i=0;i<10;i++){
    const z=i*36,x=i*36
    line(g,'#3739364e',.69,x,0,x,h)
    line(g,'#3939354d',.69,0,z,w,z)
    for(let j=0;j<10;j++){
      const y=j*36
      g.globalAlpha=r()*.031
      fill(g,r()>.4?'#524e46':'#837966',x,y,36,36)
    }
    g.globalAlpha=1
  }
})

// Ten 12-inch squares to a repeat. End runs die just inside the base cove.
// The grout-scale seams stay off the concrete of the neighbouring bays.
export function archiveFinish(b:Kit){
  for(const s of side){
    const x=s*12.9
    for(let i=-4;i<=4;i++){
      for(let j=-2;j<=2;j++){
        const x0=x+i*3.048,z=-10.85+j*3.048
        const dx=i===0?0:Math.sign(i)*Math.max(0,Math.abs(x0-x)+1.524-12.773)
        const dz=j===0?0:Math.sign(j)*Math.max(0,Math.abs(z+10.85)+1.524-5.473)
        if(!dx&&!dz)b.print(x0,.00078,z,3.048,3.048,tile,up,dust)
        else{
          // Crop the perimeter cuts instead of shrinking a run of tiles.
          const w=3.048-Math.abs(dx),d=3.048-Math.abs(dz)
          const g=new T.PlaneGeometry(w,d),uv=g.attributes.uv
          for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)*w-Math.min(0,dx))/3.048,
            (uv.getY(k)*d+Math.max(0,dz))/3.048)
          b.mesh(g,x0-dx*.5,.00078,z-dz*.5,{...dust,mark:tile},up)
        }
      }
    }
    b.box(x,.062,-16.291,25.52,.124,.018,iron)
    b.box(x+s*12.739,.062,-10.85,.022,.124,10.91,iron)
    b.box(x-s*12.789,.062,-7.458,.023,.124,4.194,iron)
    b.box(x-s*12.789,.062,-14.171,.023,.124,4.199,iron)
  }
  b.box(12.876,.062,-5.36,25.489,.124,.021,iron)
  for(const x of [-19.953,-5.903])b.box(x,.062,-5.36,11.37,.124,.021,iron)

  b.group(25.65,0,-10.85,-pi/2,k=>{
    k.group(.05,2.511,0,0,t=>exhaust(t,1.655,7))
    k.box(.094,1.193,.027,5.719,.086,.054,housing)
    k.box(.094,1.193,.0546,5.706,.063,.008,dark)
    for(const x of [-1.777,-.624,1.461,2.516]){
      k.box(x,1.193,.061,.143,.108,.025,iron)
      k.box(x,1.193,.076,.132,.096,.007,cap)
      for(const t of side){
        const X=x+.024*t
        k.cyl(X,1.193,.081,.023,.008,small(a.abs),9,out)
        for(const j of side)k.box(X+j*.006,1.198,.086,.003,.011,.003,rubber)
        k.cyl(X,1.183,.086,.003,.003,rubber,7,out)
      }
    }
    k.box(2.134,2.061,.028,.056,1.687,.056,iron)
    k.box(2.134,1.193,.058,.122,.098,.024,housing)
    k.print(.413,.619,.0017,1.144,.233,sill,0,dust)
    k.print(-.176,1.588,.0019,.528,.231,abrasions,0,dust)
  })
}
