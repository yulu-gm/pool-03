import * as T from 'three'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import { graphic, fill, type, line, border, stain } from '../../../print'
import { api as a, pi, side, paint, small, round, screw, rng } from '../craft/shop'

export const limestone=paint('stone',0xe1dfcd,.43)
export const white=paint('tile',0xd3d8cc,.33)
export const glaze=paint('poolTile',0xbdd0c7,.24)
export const deep=paint('poolTile',0x346460,.28)
export const faience=paint('ceramic',0x456159,.23)
export const wet=paint('marble',0x9cafa2,.23)
export const iron=paint('steel',0x778483,.32)
export const gilded=paint('brass',0xb69660,.33)
export const black=paint('enamel',0x273338,.38)
export const frame=paint('enamel',0x525c53,.54)
export const pin=small(a.steel)
export const aged=small(paint('rust',0x705338))
export const seam=small(paint('grout',0x777e73))
export const lens=(color:number,emit:number,circuit=9):Surface=>
  ({mat:'lamp',color,circuit,emit,shadow:false,density:0})

// Centre and edge transmission are part of the shade. The areas that
// light the room are independent of that finish. No additive halos.
export function opal(k:Kit,p:XYZ,rows:[number,number,number][],tint:number,flux:number){
  const shell=new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),24)
  const n=shell.attributes.position.count,c=new Float32Array(3*n)
  for(let i=0;i<n;i++){
    const strength=rows[i%rows.length][2]
    c.set([strength,strength**1.12,strength**1.32],i*3)
  }
  shell.setAttribute('color',new T.BufferAttribute(c,3))
  k.mesh(shell,...p,lens(tint,flux))
}

// An IP-rated surface fitting. The warm light emerges from the opal
// cylinder in front of the back plate. Its top and base are opaque.
export function lantern(b:Kit,x:number,z:number,yaw:number,power=.249,y=1.936){
  b.group(x,y,z,yaw,k=>{
    k.box(0,0,.031,.202,.467,.062,round(black,.011))
    k.box(0,0,.061,.147,.418,.025,gilded)
    opal(k,[0,0,.148],[
      [.074,-.16,.09],[.08,-.148,.22],[.083,-.112,.53],[.083,.026,.996],
      [.083,.108,.694],[.08,.147,.214],[.074,.16,.092]
    ],0xffd3a3,1.9)
    for(const s of side){
      k.cyl(0,s*.184,.148,.097,.048,black,20)
      k.cyl(0,s*.164,.148,.1,.014,gilded,20)
      k.cyl(0,s*.214,.148,.043,.025,gilded,14)
      k.box(0,s*.184,.086,.106,.037,.115,black)
      screw(k,s*.082,0,.064,.007)
    }
    for(const i of [-1,0,1]){
      const t=i*1.061
      k.cyl(.091*Math.sin(t),0,.148+.091*Math.cos(t),.004,.362,small(gilded),8)
    }
    k.block(0,0,.126,.203,.449,.248,'lamp:cage')
    // Behind the central bar, two sectors of the cylinder illuminate the
    // ceramic surround. Both caps shade the return and the opposite wall.
    const sector={y:0,color:0xffca90,circuit:9,d:.286}
    k.light({...sector,x:0,z:.236,w:.14,normal:[0,0,1],power:power*.81})
    for(const s of side)k.light({...sector,x:s*.084,z:.141,w:.087,
      normal:[s,0,-.376],power:power*.21,transfer:true})
  })
}
export function globe(b:Kit,x:number,z:number,power=.48,colour=0xffedc7,y=3.6){
  b.cyl(x,y-.036,z,.229,.072,frame,26)
  b.cyl(x,y-.081,z,.21,.027,gilded,26)
  opal(b,[x,y,z],[
    [0,-.179,.86],[.091,-.171,.989],[.144,-.157,.712],
    [.181,-.136,.361],[.19,-.116,.238],[.19,-.094,.1]
  ],colour,2.81)
  b.cyl(x,y-.18,z,.027,.007,gilded,16)
  b.cyl(x,y-.188,z,.011,.01,pin,8)
  b.light({x,y:y-.194,z,w:.336,d:.336,color:colour,power,circuit:9,distribution:'prism'})
}

const enamel=(mark:string,caption:string)=>graphic('00:sign:'+mark+caption,321,87,(g,w,h)=>{
  fill(g,'#234448',0,0,w,h)
  border(g,'#becdb4',4,4,w-8,h-8,1.8)
  type(g,mark,w*.5,h*(caption?.368:.5),caption?34:42,'#ede4cd',w-37,'bold serif')
  if(caption)type(g,caption,w*.5,h*.738,17,'#c7c4a8',w-37,'bold monospace')
  stain(g,w,h,.152)
})
export function plaque(b:Kit,x:number,y:number,z:number,yaw:number,title:string,below='',w=1.128){
  b.group(x,y,z,yaw,k=>{
    k.box(0,0,.018,w+.034,w*.263+.033,.036,round(gilded,.007))
    k.print(0,0,.037,w,w*.263,enamel(title,below))
    for(const s of side)screw(k,s*(w*.5-.023),0,.039,.008,gilded)
  })
}

// Wind carries spray onto the pier caps. The first streaks form just
// under the return, split on a buried joint and taper out as they dry.
// Sparse, unglazed salt crystals collect at the edges of the run.
function deposit(key:number,cropped:boolean){
  return graphic('00:salt:'+key+(cropped?':short':''),cropped?132:106,cropped?104:338,(g,w,h)=>{
    const r=rng(21687+key*174)
    for(let run=0;run<3;run++){
      const from=.13+.72*r(),end=h*(.29+r()*.69)
      const tide=(r()-.5)*.076
      for(let hair=0;hair<27;hair++){
        const base=(from+(r()-.5)*.121)*w
        let x=base
        const finish=end*(.222+r()*.776),scale=.43+r()**3*1.35
        const ink=hair%7===0?'#dad9c8':hair%9===0?'#827350':'#727557'
        for(let j=0;j<finish;j++){
          const k=j/finish
          x+=.293*(r()-.48)-.086*(x-base)+tide
          g.fillStyle=ink
          g.globalAlpha=(.065+r()**2*.273)*(1-k**2)
          g.fillRect(x,j,scale*(1-k*.63),1.21)
          if(r()<.117){
            g.fillStyle=r()>.21?'#c7c4b4':'#858059'
            g.globalAlpha=.121+.362*r()
            g.fillRect(x+scale+3*(r()-.5),j,.41+r(),.51+r())
          }
        }
      }
    }
    g.globalAlpha=1
  })
}
export function bloom(b:Kit,x:number,y:number,z:number,yaw:number,w:number,h:number,key=0){
  b.print(x,y-h*.5,z,w,h,deposit(key,h<.8),yaw,{mat:'trace',color:0xffffff,rough:.96,density:9})
}

// Local +Z faces the room. The glazed dado stops short of both returns.
// A paler glazed toe below the green wall tile. A rounded shoulder
// catches the apron reflection without a floating white bead.
const plinth={...round(paint('ceramic',0x81958a,.209),.004),density:21}
export function dado(b:Kit,x:number,z:number,yaw:number,w:number,h=.897){
  b.group(x,0,z,yaw,k=>{
    k.box(0,h*.5,.012,w,h,.024,deep)
    k.box(0,h+.036,.018,w,.071,.036,faience)
    k.box(0,h+.076,.015,w,.011,.031,small(white))
    k.box(0,.061,.023,w,.121,.047,plinth)
    k.box(0,.016,.031,w,.032,.066,frame)
    for(let i=0;i<Math.floor(w/.6096);i++)
      k.box((i+.5)*.6096-w/2,h+.034,.0368,.0025,.067,.002,seam)
  })
}

// Wood or tubular rail mounted to floor flanges with exposed bolt heads.
// Tube centres, top and clearances stay in the V7H coordinates.
export function railFoot(b:Kit,x:number,y:number,z:number,finish:Surface=iron,smallBase=false){
  const r=smallBase?.065:.09
  b.cyl(x,y+.012,z,r,.024,finish,14)
  b.cyl(x,y+.037,z,r*.66,.027,finish,14)
  for(const s of side)b.cyl(x+r*s*.782,y+.028,z,.008,.009,pin,6)
}
export function rail(b:Kit,x:number,z:number,u:number,t:number,y=0,upper=1.02,finish:Surface=iron,
  begin=true,end=true,key='rail'){
  const dx=u-x,dz=t-z,len=Math.hypot(dx,dz),n=Math.ceil(len/1.65)
  for(let i=begin?0:1;i<=(end?n:n-1);i++){
    const X=x+i*dx/n,Z=z+i*dz/n
    railFoot(b,X,y,Z,finish)
    b.cyl(X,y+upper*.5,Z,.032,upper-.023,finish,14)
    b.cyl(X,y+.462,Z,.041,.072,finish,14)
    b.cyl(X,y+upper-.043,Z,.041,.045,finish,14)
  }
  for(const h of [.48,upper])b.rod(x,h+y,z,u,h+y,t,h===upper?.042:.026,finish,16)
  b.block((x+u)*.5,y+upper*.5,(z+t)*.5,len+.083,upper+.079,.091,key,-Math.atan2(dz,dx))
}
