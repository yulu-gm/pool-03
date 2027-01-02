import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {graphic, fill, type, border, line, stain, circle} from '../../../print'
import {api as a, side, pi, up, out, skin, turned, ring, small, rng, paint, tube} from '../craft/shop'
import {trestle} from '../craft/office'
import {bronze,gold,dark,walnut,cherry} from './lamps'

const linen=paint('fabric',0xd5cab1,.81)
const claret=paint('fabric',0x793c35,.88)
const pillar=paint('ceramic',0xe6d8b8,.69)
const icing=paint('plaster',0xe6dac3,.54)
const jelly=paint('ceramic',0x782526,.37)
const berry=paint('ceramic',0x992c23,.32)
const crumb=paint('plaster',0xc59562,.76)
const steel=paint('steel',0xaeada0,.18)
const wine=paint('plaster',0x752831,.53)
const ink='#d8bb86'
const invitation=graphic('H:annual',608,153,(g,w,h)=>{
  fill(g,'#19352d',0,0,w,h)
  for(let y=0;y<h;y+=5)line(g,'#231c145e',1.4,0,y,w,y)
  border(g,'#ab8a56',6,6,w-12,h-12,2.5)
  border(g,'#9d8550',11,11,w-22,h-22,.86)
  line(g,'#ad925b',1.35,193,44,415,44)
  for(const s of side)for(const t of side)circle(g,'#c0ac81',w*.5+s*(w*.5-19),h*.5+t*(h*.5-19),2.6)
  for(const d of [1,0]){
    type(g,'P O R T    A L D E R',w/2+d,30+2*d,20,d?'#140d06':ink,289,'bold serif')
    type(g,'ANNUAL  BANQUET',w/2+d*1.5,80+d*3,55,d?'#0d120b':'#e8d8b4',526,'bold serif')
    type(g,'J U L Y    1 7 ,    1 9 9 8',w/2+d*1.5,124+d*2,18,d?'#120e09':ink,303,'bold serif')
  }
  for(const s of side)for(const j of [0,1]){
    g.save()
    g.translate(w*.5+s*181,29+98*j);g.scale(s,j?1:-1)
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(36,1,59,-7);g.lineWidth=1.5
    g.strokeStyle=ink;g.stroke()
    for(let n=0;n<6;n++){
      const x=n*8+5,y=-n*n*.18
      for(const t of side){
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y+7*t,x+13,y+6*t-3)
        g.quadraticCurveTo(x+7,y+2*t-2,x,y);g.fillStyle=ink;g.fill()
      }
    }
    g.restore()
  }
  stain(g,w,h,.131)
})

// The folds fan out as they drop away from the header tape. Explicit
// depth and self-shading stop the return of each pleat reading as a stripe.
function curtain(b:Kit,x:number,y:number,z:number,w:number,h:number,s:Surface,n:number,sag=0){
  const g=new T.PlaneGeometry(1,1,n*5,5),p=g.attributes.position,uv=g.attributes.uv
  const tint:number[]=[]
  const cloth=s===linen
  const depth=cloth?.012:.039
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=1-uv.getY(i)
    const f=pi*2*n*u+.31*Math.sin(x*17+v*4+pi*u*5)+.45*v*Math.sin(x*3+pi*u*3)
    const t=.57*Math.cos(f)-.23*Math.sin(2*f+.19*v)+.32*Math.sin(f*.5)
    const q=(.83+.25*v)*(t+.24*Math.cos(u*pi*8+v*2))
    const hem=(v===1||v===0||u===0||u===1)
    const shade=(.76+q*.23)*(hem?.83:1)*(1-.19*v)
    tint.push(shade,shade*.99,shade)
    p.setXYZ(i,w*(u-.5)*(1+.024*v),h*(.5-v)+depth*q*.45*v-sag*(.16+.84*v)*(1-(2*u-1)**2),
      q*depth+.005*Math.sin(u*13+x*11))
  }
  g.userData.lightFace=4
  g.computeVertexNormals()
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  b.mesh(g,x,y,z,{...s,density:13})
}
function backdrop(b:Kit){
  // Padded display board is mounted on battens with brass edge returns.
  b.box(0,1.90,-6.01,6.91,2.36,.11,dark)
  for(const s of side){
    b.box(2.75*s,1.9,-6.108,.111,2.213,.086,cherry)
    b.box(0,1.90+1.09*s,-5.916,6.693,.031,.052,bronze)
  }
  b.box(0,1.90,-5.944,6.63,2.08,.075,paint('fabric',0xbaa88a))
  b.box(0,2.38,-5.861,3.148,.826,.099,walnut)
  b.box(0,2.38,-5.821,3.074,.781,.056,bronze)
  b.print(0,2.38,-5.792,3.022,.752,invitation)
  for(const s of side){
    curtain(b,3.287*s,1.789,-5.797,1.303,2.805,claret,12)
    b.rod(3.925*s,3.222,-6.15,3.925*s,3.222,-5.71,.031,bronze)
    b.cyl(3.925*s,3.222,-6.141,.071,.023,bronze,17,out)
    b.ball(4.102*s,3.222,-5.743,.052,gold,12)
  }
  b.rod(-4.076,3.222,-5.743,4.076,3.222,-5.743,.027,bronze,11)
  curtain(b,0,3.076,-5.708,7.923,.229,claret,46,.093)
  b.box(0,3.179,-5.696,7.924,.048,.144,claret)
}

// One sector has been cut from the upper tier. All sponge and jam bands
// on the knife cuts use the same profile as the untouched slice on china.
const cut=.625,heading=.281
const filling=graphic('H:sponge',138,142,(g,w,h)=>{
  const rand=rng(31873)
  fill(g,'#edcf8e',0,0,w,h)
  for(let y=0;y<h;y++){
    const i=y/h
    if(i<.08||i>.94)fill(g,'#f7e5b7',0,y,w,1)
  }
  for(const t of [.36,.68]){
    for(let x=0;x<w;x++){
      const b=h*t+rand()*1.7+Math.sin(x*.213)*1.21
      fill(g,'#f8e8c1',x,b-3,1,12)
      fill(g,'#692922',x,b+2,1,3.3+rand()*2)
    }
  }
  for(let i=0;i<813;i++)circle(g,rand()>.45?'#d8b58195':'#8d542f63',rand()*w,rand()*h,rand()**2*1.79)
})
function crust(b:Kit,outline:number[][],whole:boolean){
  // Share the precise cut contour with the lathed side, including the
  // small bevels above and below the exposed sponge.
  for(const s of side)b.group(0,0,0,heading+s*cut*.5,k=>{
    const normal=(whole?-1:1)*s
    const silhouette=outline.map(([r,y])=>new T.Vector2(-normal*r,y))
    const g=new T.ShapeGeometry(new T.Shape(silhouette))
    const p=g.attributes.position,uv=g.attributes.uv
    for(let i=0;i<p.count;i++)uv.setXY(i,Math.abs(p.getX(i))/.20,p.getY(i)/.187)
    k.mesh(g,0,0,0,{mat:'paper',mark:filling,color:0xe8d3ae,density:13,shadow:false},normal*pi*.5)
  })
}
// Ridges along the extruded rope of buttercream. Low-frequency displacement
// follows the baker's wrist, finer fluting survives as the rim silhouette.
function borderIcing(b:Kit,r:number,y:number,angle:number,arc:number,n:number,t:number){
  const g=new T.CylinderGeometry(1,1,1,n*3,5,true),p=g.attributes.position,uv=g.attributes.uv
  const tint:number[]=[]
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),a=u*arc+angle,d=pi*2*uv.getY(i)
    const fold=pi*2*n*u+Math.sin(d)*.76
    const rad=t*(1+.17*Math.cos(fold)+.08*Math.cos(a*7))
    p.setXYZ(i,(r+rad*Math.cos(d))*Math.sin(a),rad*Math.sin(d)+t*.205*Math.sin(5*a),(r+rad*Math.cos(d))*Math.cos(a))
    const val=(.826+.16*Math.cos(fold))*(.88+.12*Math.sin(d))
    tint.push(val,val,val)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  g.userData.lightFace=2;g.computeVertexNormals()
  b.mesh(g,0,y,0,{...icing,shadow:false,density:34})
}
// The string of piped cream bites slightly into the red layer. Keep it
// close enough that no air appears when sighted along the tangent.
function swags(b:Kit,y:number,r:number){
  // Twelve outward-facing sections keep the irradiance samples clear of
  // the sponge behind them, including those at the lowest hanging loop.
  const g=new T.CylinderGeometry(1,1,1,15,5,true)
  const p=g.attributes.position,uv=g.attributes.uv,c=[]
  for(let i=0;i<p.count;i++){
    const f=2*pi*uv.getX(i),a=(f-pi)/12,d=2*pi*uv.getY(i)
    const rad=.0063*(1+.15*Math.cos(6*f+d)),R=r+.001+rad*Math.cos(d)
    const h=.143-.058*Math.sin(.5*f)
    p.setXYZ(i,R*Math.sin(a),h+rad*Math.sin(d),R*Math.cos(a))
    const val=(.86+.116*Math.sin(d))*(.921+.077*Math.cos(6*f))
    c.push(val,val,val)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.userData.lightFace=4
  g.computeVertexNormals()
  for(let i=0;i<12;i++){
    const a=(2*pi*i-.29)/12
    b.mesh(g,0,y,0,{...icing,density:22,shadow:false},a+pi/12)
    b.ball((r+.002)*Math.sin(a),y+.143,(r+.002)*Math.cos(a),.0097,small(icing),8)
  }
}
const spatula=graphic('H:buttercream',217,123,(g,w,h)=>{
  fill(g,'#fffcf7',0,0,w,h)
  const random=rng(8487)
  for(let j=0;j<188;j++){
    const y=64+29*random(),x=random()*w,u=28*random()
    line(g,'#ad774113',random()*2,x,y,x+u,y+1,x+2*u,y+.6)
  }
  for(let i=0;i<157;i++)circle(g,'#8b5a2521',random()*w,57+42*random(),1.15*random())
})
function tier(b:Kit,i:number,y:number,r:number,start:number,arc:number){
  const surface=i===1?wine:icing
  const outline=[[0,0],[r-.009,0],[r,.009],[r,.169],[r-.005,.18],[r-.013,.187],[0,.187]]
  const segments=61
  const shape=new T.LatheGeometry(outline.map(([u,v])=>new T.Vector2(u,v)),segments,start,arc)
  const p=shape.attributes.position,c=[]
  for(let j=0;j<p.count;j++){
    const row=j%outline.length,u=(j-row)/outline.length
    const a=start+arc*u/segments
    const scallop=1-.29*Math.cos(2*a)+.069*Math.sin(3*a)
    const s=[.42,.22,.43,.611,.74,.869,.975][row]*(row>0&&row<5?scallop:1)
    const val=row===6?.987:s*(.948+.049*Math.sin(a*19+.68*i)*Math.cos(1.095*u+row))
    c.push(val,val,val)
    if(u>0&&u<segments&&row>0&&row<6){
      const t=.0014*Math.sin(1.631*u+row)
      p.setXYZ(j,p.getX(j)+t*Math.sin(a),p.getY(j)+t,p.getZ(j)+t*Math.cos(a))
    }
  }
  shape.setAttribute('color',new T.Float32BufferAttribute(c,3))
  shape.computeVertexNormals()
  const normal=shape.attributes.normal
  for(let j=0;j<p.count;j+=outline.length){
    normal.setXYZ(j,0,-1,0)
    normal.setXYZ(j+outline.length-1,0,1,0)
  }
  shape.userData.lightFace=2
  b.mesh(shape,0,y,0,{...surface,density:32,mark:spatula})
  if(i===1)swags(b,y,r)
  if(i===2)b.group(0,y,0,0,q=>crust(q,outline,true))
  borderIcing(b,r-.007,y+.187,start,arc,48-8*i,.014)
  borderIcing(b,r,y+.012,start,arc,48-10*i,.0081)
  if(i!==1&&i!==2)return
  const droplets=i===2?7:15
  for(let j=0;j<droplets;j++){
    const t=start+(j+.5)*arc/droplets
    b.group((r-.043)*Math.sin(t),y+.188,(r-.043)*Math.cos(t),t,q=>{
      if(i===2){
        const p=new T.SphereGeometry(1,11,7)
        p.scale(.016,.018,.019)
        q.mesh(p,0,.013,0,berry,[.44,0,.34])
        for(const s of side)q.ball(.011*s,.004,.018,.009,small(icing),7)
      }else{
        q.ball(0,-.004,0,.013,small(jelly),8)
      }
    })
  }
}
function slice(b:Kit){
  turned(b,[0,0,0],[[0,.002],[.071,.002],[.078,.0001],[.089,.0001],[.095,.002],[.144,.021],[.148,.028],[.137,.028],[.104,.01],[0,.01]],a.crock,32)
  ring(b,[0,.029,0],.142,.0019,bronze,up,28)
  b.group(-.052,.0101,-.082,.211,q=>{
    const outline=[[0,0],[.189,0],[.197,.007],[.197,.179],[.188,.187],[0,.187]]
    const g=new T.LatheGeometry(outline.map(([u,v])=>new T.Vector2(u,v)),10,heading-cut/2,cut)
    g.userData.lightFace=2
    q.mesh(g,0,0,0,{...icing,density:29})
    crust(q,outline,false)
    borderIcing(q,.192,.187,heading-cut/2,cut,4,.013)
    q.ball(.043,.20,.151,.018,small(berry),9)
  })
}
const smear=graphic('H:server',54,138,(g,w,h)=>{
  const r=rng(881)
  for(let i=0;i<68;i++){
    const v=r(),u=r(),x=12+26*v+9*u
    const color=i%4===0?'#7b3225d4':'#f6e8b7da'
    line(g,color,1+3*u,x,v*105+5,x-6*r(),v*105+18+14*u)
  }
  for(let j=0;j<73;j++)circle(g,'#8a40188e',14+r()*26,r()*105+12,r()*2)
})
function cake(b:Kit){
  turned(b,[0,0,0],[[0,0],[.293,0],[.352,.012],[.362,.021],[.365,.028],[.345,.017],[0,.017]],
    {...steel,density:21},50)
  for(let i=0;i<3;i++)tier(b,i,.017+.187*i,.34-.07*i,i===2?heading+cut*.5:0,i===2?2*pi-cut:2*pi)
  b.group(.635,0,.104,-.711,slice)
  const r=rng(34615)
  for(let j=0;j<20;j++){
    const x=.36+.247*r(),z=.20+.102*r(),h=.001+.0021*r()
    b.ball(x,h+.0003,z,h,j%4===1?small(icing):small(crumb),5)
  }
  // Flat server, stained along one edge. The rolled handle touches the cloth.
  b.group(-.545,0,.088,.27,k=>{
    const blade=new T.Shape()
    blade.moveTo(-.028,.063);blade.quadraticCurveTo(0,.069,.03,.063)
    blade.bezierCurveTo(.039,.066,.036,.075,.031,.091)
    blade.lineTo(.004,.198);blade.quadraticCurveTo(0,.205,-.004,.198)
    blade.lineTo(-.031,.091);blade.quadraticCurveTo(-.041,.06,-.028,.063)
    const g=new T.ExtrudeGeometry(blade,{depth:.0016,bevelSegments:1,bevelThickness:.0006,bevelSize:.001,curveSegments:5})
    k.mesh(g,0,.001,0,steel,up)
    k.box(0,.004,-.047,.013,.006,.046,steel)
    skin(k,[0,.001,.045],[[.018,.136,.009,0],[.023,.155,.011,.006],[.018,.143,.008,.012]],dark)
    for(const z of [.010,.08])k.cyl(0,.0135,z,.003,.001,small(steel),9)
    k.print(.007,.0035,-.114,.029,.086,smear,up,{mat:'trace',color:0xffffff})
    for(let i=0;i<7;i++)k.ball(.015-r()*.012,.0048,-.082-r()*.058,.001+r()*.0016,small(crumb),5)
  })
}
function candle(b:Kit,x:number){
  const m=x<0?.122:.181
  b.group(x,0,0,0,k=>{
    turned(k,[0,0,0],[[0,0],[.107,0],[.113,.006],[.114,.015],[.1,.022],[.079,.024],[.065,.039],
      [.032,.05],[.027,.071],[.038,.087],[.039,.104],[.023,.119],[.018,.307],[.035,.329],[.038,.353],
      [.029,.365],[.048,.379],[.077,.382],[.082,.404],[.059,.393],[.051,.405],[.048,.447],
      [.051,.457],[.041,.457],[.038,.410]],bronze,22)
    for(const y of [.104,.34,.451])ring(k,[0,y,0],y===.451?.05:.037,.0029,gold)
    turned(k,[0,.412,0],[[.036,0],[.038,.054],[.039,m],[.034,m+.003],[.024,m-.003],[.013,m-.021],[0,m-.017]],pillar,24)
    k.rod(0,.412+m-.019,.002,.004,.412+m+.008,.006,.0023,a.ink,8)
    k.cyl(0,.412+m-.016,.014,.007,.004,small(icing),12)
    for(const [j,z] of [[0,.039],[1,.038],[2,.035]]){
      const u=.412+m
      k.group(0,0,0,j*.21,part=>{
        part.rod(0,u,z,0,u-.04-j*.009,z,.003,small(icing),6)
        part.ball(0,u-.041-j*.009,z,.004,small(icing),7)
      })
    }
  })
}
const capsule=graphic('H:microphone',97,48,(g,w,h)=>{
  fill(g,'#32302b',0,0,w,h)
  for(let x=-h;x<w+h;x+=3){
    line(g,'#968d7e',1.04,x,0,x+h,h)
    line(g,'#c6bfb1',.78,x,0,x-h,h)
  }
  stain(g,w,h,.119)
})
function microphone(b:Kit){
  const body=small(a.rim)
  b.cyl(0,.009,0,.103,.018,a.ink,22)
  turned(b,[0,.015,0],[[.104,0],[.103,.012],[.087,.022],[.038,.027],[.027,.046],[.019,.048]],a.rim,22)
  b.cyl(0,.134,0,.013,.157,body)
  for(let i=0;i<7;i++)b.cyl(0,.099+i*.005,0,.015,.002,small(a.iron),10)
  tube(b,[[0,.208,0],[0,.319,0],[0,.404,-.023],[0,.457,-.106]],.0083,small(steel),17,8)
  b.rod(0,.456,-.095,0,.489,-.178,.018,body)
  b.rod(0,.465,-.118,0,.466,-.121,.019,small(a.nickel),12)
  b.ball(0,.493,-.19,.028,{...small(a.steel),mark:capsule},16)
  b.rod(0,.492,-.187,0,.494,-.193,.029,body,16)
  tube(b,[[0,.019,-.099],[.02,.006,-.171],[.031,.008,-.244],[.041,.006,-.325],
    [.038,-.028,-.371],[.044,-.55,-.41],[.077,-.734,-.466],[.124,-.758,-.594],[.18,-.756,-.733],
    [.18,-.681,-.865]],.0051,small(a.ink),31,6)
}

// Stage and wings remain exactly where the V7H sweeps land, including the
// narrow 160 mm approach tread. The festoon hangs above a clear apron.
export function rostrum(b:Kit){
  const z=-4.99
  b.box(0,.164,z,8.32,.328,2.18,walnut)
  b.box(0,.08,z+1.265,4.6,.16,.35,cherry)
  b.walk(0,.328,z,8.32,2.18,'banquet-rostrum')
  b.walk(0,.16,z+1.265,4.6,.35,'banquet-step')
  b.box(0,.326,z+1.071,8.315,.011,.037,gold)
  b.box(0,.158,z+1.422,4.587,.011,.037,gold)
  for(const s of side)b.block(3.227*s,.15,z,1.866,.30,2.18,'rostrum-side')
  b.block(0,.146,z-.227,4.602,.292,1.72,'rostrum-underside')
  backdrop(b)
  b.group(0,.328,z+.06,0,q=>{
    trestle(q,4.64,.84,.765,linen)
    curtain(q,0,.401,.447,4.632,.657,linen,48)
    q.box(0,.721,.441,4.653,.087,.045,linen)
    q.box(0,.702,.466,4.644,.009,.004,claret)
    q.box(0,.718,.466,4.644,.006,.004,claret)
    for(const s of side){
      q.group(s*2.332,0,0,pi*.5*s,k=>curtain(k,0,.401,0,.865,.657,linen,11))
      q.group(0,.765,0,0,k=>candle(k,1.72*s))
    }
    q.group(0,.765,0,0,cake)
    q.group(-1.112,.765,-.074,0,microphone)
  })
  // Routed to a low-profile jack behind the table, not the fascia.
  b.box(-.932,.437,-6.014,.127,.19,.271,walnut)
  b.box(-.932,.437,-5.892,.101,.15,.027,bronze)
  b.cyl(-.932,.412,-5.867,.014,.031,a.ink,11,out)
}
