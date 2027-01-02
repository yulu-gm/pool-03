import * as T from 'three'
import {collarScale} from './landings'
import { graphic } from '../../../print'
import { screw, small, turned } from '../craft/shop'
import { inlay } from './inlay'
import { soffit } from './vault'
import type { Kit, Surface, XYZ } from '../../shared/kit'
import {overhang} from './overhang'
import { impactRail, sunDir, drawdown, waters, type Tank } from './data'

export const pi=Math.PI, sides=[-1,1] as const
export const tile:Surface={mat:'poolTile',color:0xcadbdc,rough:.36,scale:1.5}
export const deck:Surface={mat:'tile',color:0xc4cac0,rough:.47,scale:.67}
export const lining:Surface={mat:'poolTile',color:0xb7d7d7,rough:.32}
export const overhead:Surface={mat:'plaster',color:0xc9cecd,rough:.77,density:8}
export const coping:Surface={mat:'ceramic',color:0xdddcd1,rough:.36,density:7,bevel:.004}
export const trim:Surface={mat:'poolTile',color:0x3a7379,rough:.27,density:5}
export const ink:Surface={mat:'ceramic',color:0x244e5a,rough:.4,density:5}
export const steel:Surface={mat:'steel',color:0xbcc1bc,rough:.212,density:3}
export const dull:Surface={mat:'steel',color:0x7a8683,rough:.38,density:2}
export const paint:Surface={mat:'enamel',color:0xd5d4bf,rough:.43,density:4}
export const black:Surface={mat:'rubber',color:0x293031,rough:.71,density:1,shadow:false}
export const orange:Surface={mat:'enamel',color:0xc16333,rough:.44,density:4}
export const brass:Surface={mat:'brass',color:0xb59967,rough:.34,density:2}
export const glass:Surface={mat:'glass',color:0xc3ddda,rough:.14,shadow:false}
export const sky:Surface={mat:'sky',color:0xdeeeff,circuit:8,emit:3.2}
export const up:XYZ=[-pi/2,0,0]
export {sunDir}

export function surface(b:Kit,id:Tank){
  const {l,r,t,b:back,level}=waters[id]
  const water=(f:Kit)=>f.mesh(new T.PlaneGeometry(r-l,back-t).rotateX(-pi/2),
    (r+l)/2,level,(t+back)/2,{mat:'water',color:id==='abyss'?0x377780:0x8cd5db})
  if(id==='well')b.motion({key:'drain',move:[0,-drawdown,0]},water)
  else water(b)
}

// The pool wall is structural. Below the top riser it also stops a swimmer.
// The remaining 224 mm is within the foot controller's support envelope.
export function slab(b:Kit,l:number,r:number,t:number,s:number,y:number,base:number,id:string,mat:Surface=deck){
  const x=(l+r)/2,z=(s+t)/2,w=r-l,d=s-t,h=y-base
  b.box(x,(y+base)/2,z,w,h,d,mat)
  b.walk(x,y,z,w,d,id)
  if(h>.23)b.block(x,(y+base-.224)/2,z,w,h-.224,d,id+'-riser')
}
export function solid(b:Kit,x:number,y:number,z:number,w:number,h:number,d:number,mat:Surface,id:string){
  b.box(x,y,z,w,h,d,mat)
  b.block(x,y,z,w,h,d,id)
}

// The low passage and tall windows retain the original opening measures.
export function arch(b:Kit,width:number,spring:number,rise:number,top:number,depth:number,mat:Surface=tile,id='vault'){
  const apex=spring+rise
  soffit(b,width/2,spring,rise,depth,mat)
  if(top>apex+.012)b.box(0,(top+apex+.012)/2,0,width,top-apex-.012,depth,mat)
  for(let i=-4;i<=4;i++){
    const low=spring+Math.sqrt(1-((Math.abs(i)+.5)/4.5)**2)*rise
    b.block(i*width/9,(low+top)/2,0,width/9,top-low,depth,id)
  }
}

export function portal(b:Kit,x:number,z:number,yaw:number,width:number,H:number,depth=.68){
  const w=width-.32
  b.group(x,0,z,yaw,f=>{
    for(const s of sides){
      solid(f,s*(w+.16)/2,H/2,0,.16,H,depth,tile,'pool-jamb')
      f.box(s*(w+.178)/2,.069,0,.18,.138,depth+.02,trim)
    }
    arch(f,w,1.72,w/2,H,depth)
    f.box(0,.003,0,w,.006,depth-.015,deck)
    for(const s of sides)f.box(0,.0035,s*(depth/2-.037),w-.01,.0075,.015,dull)
  })
}

// A bent tube with a constant section. Each 90° elbow is a circular quarter,
// not a mitred right angle. The elbow is tangent to both straight runs.
export function pipe(b:Kit,points:XYZ[],radius:number,mat:Surface=steel,bend=.085,segments=9,plane?:number){
  const path=new T.CurvePath<T.Vector3>()
  let p=new T.Vector3(...points[0])
  for(let i=1;i<points.length;i++){
    const v=new T.Vector3(...points[i])
    if(i===points.length-1){path.add(new T.LineCurve3(p,v));break}
    const a=p.clone().sub(v),c=new T.Vector3(...points[i+1]).sub(v)
    const d=Math.min(bend,a.length()*.45,c.length()*.45)
    const s=v.clone().addScaledVector(a.normalize(),d),t=v.clone().addScaledVector(c.normalize(),d)
    path.add(new T.LineCurve3(p,s))
    path.add(new T.CubicBezierCurve3(s,s.clone().lerp(v,.5523),t.clone().lerp(v,.5523),t))
    p=t
  }
  // CurvePath's distance sampling would erase a short bend on a long rail.
  const vertices:T.Vector3[]=[]
  for(const q of path.curves){
    const straight=q instanceof T.LineCurve3
    const n=straight?(plane===undefined?1:Math.min(10,Math.ceil(q.getLength()/.285))):segments>=13?10:6
    vertices.push(...q.getPoints(n).slice(0,-1))
  }
  vertices.push(new T.Vector3(...points[points.length-1]))
  const loop=new T.CatmullRomCurve3(vertices)
  loop.getPointAt=(u:number,p?:T.Vector3)=>loop.getPoint(u,p)
  // Match the tangent parameter to the non-uniform ring spacing.
  loop.getTangentAt=(u:number,p?:T.Vector3)=>loop.getTangent(u,p)
  const g=new T.TubeGeometry(loop,vertices.length-1,radius,segments)
  // A return arm is a planar sweep. Project its diffuse lighting onto
  // that plane. Otherwise the underside of a handgrip samples the chart
  // of the bottom bend, as much as five metres under the pool surface.
  // Its specular lobe and the triangle shadows still use the round tube.
  if(plane!==undefined)g.userData.lightFace=plane
  b.mesh(g,0,0,0,mat)
}
export function socket(b:Kit,x:number,y:number,z:number,r=.023){
  b.cyl(x,y+.004,z,r*2.34,.008,black,12)
  b.cyl(x,y+.014,z,r*2.21,.016,{...steel,density:22},16)
  b.cyl(x,y+.03,z,r*1.42,.026,dull,12)
  // Dry-side take-up collar and two opposed countersunk retainers.
  // The spun stair ends and ladder feet use concealed sockets instead.
  b.cyl(x,y+.043,z,r*1.124,.0035,small(black),12)
  for(const s of sides){
    const u=x+s*r*1.805
    b.cyl(u,y+.02249,z,.00562,.0013,small(dull),8)
    b.box(u,y+.02321,z,.0085,.00029,.0014,small(black),s*.87+z)
  }
}
// Smooth spun collars at either end keep the exposed foot and screw
// heads clear of bare heels. Other balusters use the cast socket above.
function stairEnd(b:Kit,x:number,y:number,z:number){
  collarScale(b,x,y,z)
  b.cyl(x,y+.004,z,.05382,.008,black,16)
  turned(b,[x,y,z],[[.051,.006],[.051,.012],[.045,.021],[.032,.031],[.029,.037],[.024,.037]],
    {...steel,rough:.268,density:34},18)
  b.cyl(x,y+.037,z,.025,.004,small(black),14)
}

export function guard(b:Kit,x:number,y:number,z:number,u:number,t:number,{seat=0,joined=false}={}){
  const h=.985
  const l=Math.hypot(u-x,t-z),n=Math.max(1,Math.ceil(l/1.68))
  b.group((x+u)/2,y,(t+z)/2,Math.atan2(z-t,u-x),f=>{
    f.block(0,h/2,0,l+.045,h,.062,'balustrade')
    for(let i=joined?1:0;i<=n;i++){
      const x=l*(i/n-.5)
      f.cyl(x,(h+.004)/2,0,.022,h-.028,steel,14)
      socket(f,x,seat,0)
    }
    for(const y of [h,.49*h]){
      const r=y===h?.024:.016
      f.rod(-l/2,y,0,l/2,y,0,r,steel,13)
      for(const s of sides)if(s>0||!joined)f.ball(s*l/2,y,0,r,dull,9)
    }
  })
}
export const ladderSpan=.616
export function ladder(b:Kit,x:number,z:number,yaw:number,n:number,back:number,seat:number){
  // Local +Z is the water side. A spun escutcheon covers the expansion
  // anchor. The top lip compresses an annular seal against the 46 mm rail.
  b.group(x,0,z,yaw,f=>{
    for(const side of sides){
      const x=side*ladderSpan*.5
      pipe(f,[[x,seat,-back],[x,.784,-back],[x,.862,.217],[x,-.282*n-.108,.217],[x,-.282*n-.108,.048]],.023,{...steel,density:9},.177,16,0)
      f.cyl(x,seat+.002,-back,.055,.004,black,18)
      turned(f,[x,seat,-back],[[.053,.004],[.053,.008],[.049,.011],[.032,.024],[.029,.029],[.024,.029]],
        {...steel,rough:.276,density:38},18)
      f.cyl(x,seat+.029,-back,.025,.005,small(black),15)
      f.rod(x,-.282*n-.108,.052,x,-.282*n-.108,0,.046,black,10)
      f.block(x,.36,(.217-back)/2,.063,.804,.251+back,'ladder-rail')
    }
    // The lower tubing and treads project 262 mm from the tile face.
    // Prevent a crouched eye or a submerged swimmer entering that gap.
    const depth=.282*n+.156
    f.block(0,-(depth+.159)/2,.131,.662,depth-.159,.262,'pool-rungs')
    for(let i=1;i<=n;i++){
      f.box(0,-.282*i,.217,.618,.044,.09,dull)
      f.box(0,-.282*i+.024,.217,.572,.007,.074,black)
    }
  })
}

// Ascend along +X. The 221 mm step search remains valid in either direction,
// including the flooded first riser and the end of the diving platform.
export function stairs(b:Kit,x:number,z:number,yaw:number,low:number,high:number,run:number,w:number,count:number,id:string){
  const pitch=run/count,rise=(high-low)/count
  // Two equal glazed courses per riser, including the tread and bullnose.
  // A fixed four-inch grid leaves narrow slivers at different heights on
  // each step. The dry flight starts at zero and the wet flights end there.
  const scale=rise/(2*.1016)
  const body={...lining,scale},nose={...trim,scale,bevel:.004}
  const rib={...ink,color:0x356768,rough:.61,bevel:.001,shadow:false}
  b.group(x,0,z,yaw,k=>{
    for(let i=0;i<count;i++){
      const y=low+(i+1)*rise
      slab(k,i*pitch,(i+1)*pitch,-w/2,w/2,y,low,id,body)
      k.box(i*pitch+.0325,y-.0075,0,.075,.021,w-.006,nose)
      for(const u of [.019,.034])k.box(i*pitch+u,y+.0034,0,.004,.001,w-.015,rib)
    }
    for(const side of sides){
      const z=side*(w/2-.078)
      const anchor=(i:number)=>[(i+.5)*pitch,low+(i+1)*rise,z] as XYZ
      const n=Math.ceil(run/1.22)
      for(let j=0;j<=n;j++){
        const [x,y]=anchor(Math.round(j/n*(count-1)))
        if(!j||j===n)stairEnd(k,x,y,z)
        else socket(k,x,y,z)
        if(j)k.cyl(x,y+.46,z,.022,.909,steel,14)
      }
      const x0=pitch*.5,x1=run-pitch*.5
      // Rise directly from the first collar, then return to the last
      // post. Both elbows are continuous at hand and sleeve height.
      pipe(k,[[x0,low+rise+.033,z],[x0,low+rise+.918,z],[x1,high+.918,z],[x1+.216,high+.918,z],
        [x1+.216,high+.48,z],[x1,high+.48,z]],.024,{...steel,rough:.176,density:6},.086,14,4)
      k.rod(x0,low+rise+.48,z,x1,high+.48,z,.016,steel,12)
      k.block(run/2+.045,(high+low+.933)/2,z,run+.084,high-low+.933,.047,'stair-rail')
    }
  })
}

export function paintText(b:Kit,x:number,y:number,z:number,w:number,h:number,text:string,yaw:number,color='#23444c'){
  if(h>.6&&/^0[12348]$/.test(text))return inlay(b,x,y,z,yaw,w,h,text)
  const width=Math.min(620,Math.max(92,Math.round(w*271))),height=Math.min(413,Math.max(54,Math.round(h*271)))
  const art=graphic('pool:wall:'+text+color+w+'x'+h,width,height,(c,u,v)=>{
    c.fillStyle=color
    c.font='bold '+Math.floor(v*1.2)+'px Arial, Helvetica, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.translate(u*.5,v*.536)
    c.scale(.962*u/c.measureText(text).width,1)
    c.fillText(text,0,0)
    // Small chips in the brush lettering belong to the ceramic joints.
    if(h>.6)for(let j=0;j<88;j++){
      const t=Math.sin(j*83.8)*.46*v, p=Math.cos(j*34.33)*.56*v
      c.clearRect(p,t,1+j%3,1+j%2)
    }
  })
  b.print(x,y,z,w,h,art,yaw,{mat:'paint',color:0xffffff,density:14})
}
export function notice(b:Kit,x:number,y:number,z:number,w:number,h:number,yaw:number,title:string,note='',red=false){
  const width=Math.max(145,Math.min(470,Math.round(w*354))),height=Math.max(55,Math.round(width*h/w))
  const art=graphic('pool:notice:'+title+'|'+note+'|'+red+'|'+width+'x'+height,width,height,(c,u,v)=>{
    const color=red?'#883c2e':'#254a50'
    c.fillStyle='#e0dbc4';c.fillRect(0,0,u,v)
    c.strokeStyle=color;c.lineWidth=v*.021;c.strokeRect(v*.064,v*.064,u-v*.128,v*.872)
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font='bold '+Math.round(v*(note?.43:.73))+'px Arial'
    c.fillText(title,u/2,v*(note?.37:.54),u-.27*v)
    if(note){
      c.font='bold '+Math.round(v*.206)+'px Arial'
      c.fillText(note,u/2,v*.754,u-.29*v)
    }
  })
  b.group(x,y,z,yaw,f=>{
    f.box(0,0,.008,w+.009,h+.009,.016,dull)
    f.print(0,0,.0175,w,h,art)
    for(const s of sides)f.rod(s*(w/2-h*.08),0,.017,s*(w/2-h*.08),0,.021,.0075,steel,7)
  })
}

// Damp-location strip with two end clamps, a pressed canopy, an opal lens
// and a separate light aperture immediately below the lens.
export function strip(b:Kit,x:number,y:number,z:number,yaw:number,id:string,power=1.0,circuit=0){
  const color=circuit===7?0xffcd91:0xedfff2
  b.group(x,y,z,yaw,f=>{
    f.box(0,-.038,0,.236,.076,1.314,paint)
    f.box(0,-.08,0,.22,.01,1.275,dull)
    f.box(0,-.108,0,.197,.048,1.222,power>0?{mat:'lamp',color,circuit,emit:power*5.24}:{...paint,color:0xbac2b7})
    for(const s of sides){
      f.box(0,-.103,s*.624,.218,.067,.038,paint)
      for(const a of sides)f.box(a*.11,-.067,s*.45,.011,.073,.038,dull)
    }
    if(power>0)f.light({x:0,y:-.136,z:0,w:.194,d:1.214,color,circuit,power,id,distribution:'strip'})
  })
}

// Set in the exterior wall plane. +Z points inside. A recessed, sealed
// pane exposes the luminous sky behind, with real mullions in the sun path.
export function windowBay(b:Kit,x:number,y:number,z:number,w:number,h:number,yaw:number,n:number,id:string,power:number,direct=false,throughWater?:typeof waters.sun){
  b.group(x,y,z,yaw,f=>{
    f.block(0,0,0,w,h,.172,'pool-window')
    f.box(0,0,-.119,w,h,.042,sky)
    const bottom=-h/2+.056,top=h/2-.056,rail=.157*h
    const finish={...paint,density:2,bevel:.0017}
    const stop={...paint,color:0xb6baa7,density:1,bevel:.0015}
    const seal={...black,color:0x333b38}
    const metal={...dull,density:1}
    const hand=h>2.4
    if(y-h*.5<.85&&direct){
      // The 13 mm lower lite is fixed. A stainless bumper runs across
      // it, bracketed to the jambs and the two intermediate uprights.
      const yc=impactRail-y,end=w*.5-.022
      const brushed={...metal,rough:.305,density:1}
      f.rod(-end,yc,.168,end,yc,.168,.019,brushed,12)
      f.block(0,yc,.168,2*end,.039,.039,'pool-bumper')
      for(let i=0;i<=n;i++){
        const x=i===0?-w/2+.03:i===n?w/2-.03:w*(i/n-.5)
        const back=i===0||i===n?.0765:.1035
        f.box(x,yc,back+.004,.034,.123,.008,metal)
        f.rod(x,yc,back+.008,x,yc,.16,.012,metal,9)
        for(const s of sides)screw(f,x,yc+.042*s,back+.008,.0049,metal)
      }
    }
    for(const side of sides){
      f.box(side*(w/2-.03),0,0,.06,h,.153,finish)
      f.box(0,side*(h/2-.028),0,w-.12,.056,.153,finish)
      f.box(side*(w/2-.057),0,.085,.022,h,.017,stop)
    }
    // The tiles finish below a stone sill. A return with a folded drip
    // projects beyond the grout line and a small channel catches condensate.
    f.box(0,-h/2+.017,.145,w+.005,.034,.137,coping)
    f.box(0,bottom-.013,.088,w-.123,.026,.024,stop)
    if(hand){
      f.box(0,bottom-.024,.119,w-.123,.004,.038,metal)
      f.box(0,bottom-.012,.139,w-.123,.024,.004,metal)
    }
    for(let i=1;i<n;i++){
      const u=w*(i/n-.5)
      f.box(u,0,.024,.064,h-.112,.15,finish)
      f.box(u,0,.101,.036,h-.114,.005,metal)
      if(hand)for(const y of [bottom+.086,rail-.064,top-.086])screw(f,u,y,.1035,.0058,metal)
    }
    for(let i=0;i<n;i++){
      const a=i?w*(i/n-.5)+.032:-w/2+.06
      const d=i<n-1?w*((i+1)/n-.5)-.032:w/2-.06
      const span=d-a,u=(a+d)/2
      f.box(u,rail,.006,span,.058,.14,finish)
      // Separate lites seated inside the rebates. No coplanar glass on
      // the edges of the mullions, and no horizontal bar through a post.
      for(const [v0,v1] of [[bottom,rail-.029],[rail+.029,top]]){
        const height=v1-v0,v=(v0+v1)/2
        f.box(u,v,-.047,span-.0012,height-.0012,.013,glass)
        for(const s of sides){
          f.box(u+s*(span*.5-.0105),v,-.035,.021,height,.011,seal)
          f.box(u,v+s*(height*.5-.0105),-.035,span-.042,.021,.011,seal)
          f.box(u+s*(span*.5-.007),v,-.018,.014,height,.023,stop)
          f.box(u,v+s*(height*.5-.007),-.018,span-.028,.014,.023,stop)
        }
      }
      if(!hand)continue
      // The upper vent opens inwards on two lower pin hinges. The lower
      // panes are fixed. Screws and drain slots face the pool attendant.
      const clear=top-rail-.093,mid=(top+rail+.029)*.5
      for(const y of [rail+.045,top-.016])f.box(u,y,.036,span-.001,.032,.085,finish)
      for(const s of sides){
        f.box(u+s*(span*.5-.0165),mid,.036,.032,clear,.085,finish)
        const pos=u+s*span*.342
        f.box(pos,bottom-.011,.1009,.043,.007,.002,seal)
        f.box(pos,rail,.079,.088,.043,.006,metal)
        f.rod(pos-.051,rail+.023,.087,pos+.051,rail+.023,.087,.007,metal,9)
        f.box(pos,rail+.048,.0815,.03,.041,.006,metal)
        for(const t of sides)screw(f,pos+.031*t,rail-.006,.082,.0044,metal)
      }
      f.box(u,top-.006,.0795,.089,.079,.006,metal)
      f.box(u,top-.021,.086,.039,.022,.009,stop)
      f.box(u,top+.013,.1,.022,.031,.037,metal)
      f.rod(u,top+.008,.119,u,top-.069,.123,.009,metal,9)
      for(const s of sides)screw(f,u+s*.029,top-.005,.0825,.0044,metal)
    }
    f.light({x:0,y:0,z:-.08,w:w-.118,d:h-.106,color:0xe0eeff,circuit:8,power,
      normal:[0,0,1],fixedSun:true,canopy:direct?overhang:undefined,throughWater,sunPower:throughWater?6.13:direct?4.67:undefined,
      sun:direct?[-sunDir[0],sunDir[1],-sunDir[2]]:undefined,id})
  })
}
