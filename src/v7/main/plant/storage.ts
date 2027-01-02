// Filing banks in the V7H footprints. Local +Z faces the working aisle.
// The wear seed never advances the layout seed, including the stacked boxes.
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Kit} from '../../shared/kit'
import {graphic,type,fill,border,line,barcode,stain} from '../../../print'
import {api as a,pi,out,small,side,paint,rng,screw} from '../craft/shop'
import {zinc} from './fixtures'
import {dust,rub,spray,scour} from './wear'

const iron=small(a.iron),rubber=small(a.ink),clip=small(paint('steel',0xa7a598,.42))
const lacquer=paint('enamel',0x687775,.52)
const bank=[paint('enamel',0x899181,.62),paint('enamel',0xabb2a2,.54),paint('enamel',0xa9a891,.55),paint('enamel',0x778486,.49)]
const slips=['06 / 85','07 / 89','03 / 95','11 / 96','01 / 98','06 / 98','07 / 98','05 / 98']
export const card=(i:number)=>graphic('B1:drawer'+i,126,36,(g,w,h)=>{
  const ink='#383832',red='#924d38'
  fill(g,['#bca36d','#d4c7a5','#cec6b3','#dfd4ac','#b9ad8c','#ddd6ba','#d7d4bc','#cec9b1'][i],0,0,w,h)
  border(g,'#928467',1,1,w-2,h-2,1)
  line(g,'#867e61',1,34,2,34,h-2)
  type(g,'B'+(i%3+1),17,18,17,i%4?red:ink,26,'bold monospace')
  type(g,slips[i],78,18,17,ink,w-43,'bold monospace')
  stain(g,w,h,.21)
})
const maker=graphic('B1:R4 maker',129,54,(g,w,h)=>{
  const ink='#4c493b'
  fill(g,'#c6b994',0,0,w,h)
  border(g,ink,2,2,w-4,h-4,1)
  type(g,'S T O R E S',w*.5,12,12,ink,109,'bold monospace')
  barcode(g,8,22,57,15,2315,ink)
  type(g,'R4    1984',95,31,11,ink,55,'bold monospace')
  line(g,ink,1,8,42,121,42)
  stain(g,w,h,.21)
})
const row=(j:number)=>graphic('B1:row'+j,56,40,(g,w,h)=>{
  const ink='#e8e1cb'
  fill(g,['#574e3d','#3c534c','#6c3327','#30444f','#49443c'][j],0,0,w,h)
  type(g,'INDEX',w*.5,8,10,ink,w-8,'bold monospace')
  type(g,['A–E','F–J','K–O','P–T','U–Z'][j],w*.5,26,23,ink,w-7)
  stain(g,w,h,.18)
})

// Contact band below the pull. Slightly burnished centre, grey primer and
// fingernail crescents, with much less wear on rows beyond reach.
const grip=graphic('B1:pull',98,53,(g,w,h)=>{
  const r=rng(397)
  const patina=g.createRadialGradient(49,22,1,49,22,40)
  patina.addColorStop(0,'#463a2b85');patina.addColorStop(.63,'#45362633');patina.addColorStop(1,'#251a1500')
  g.save();g.translate(0,9);g.scale(1,.57);g.fillStyle=patina;g.fillRect(0,-14,w,89);g.restore()
  for(let i=0;i<128;i++){
    const x=15+66*r(),y=17+19*r()
    g.globalAlpha=.18+r()*.49
    g.strokeStyle=i%5===0?'#e5dcc2':i%3?'#514431':'#888775'
    g.lineWidth=.23+r()**3
    g.beginPath();g.arc(x,y,2+r()*8,.33+r(),2+r());g.stroke()
  }
  scour(g,w,h,r,237)
})

// The gummy outline left by a torn inventory strip. A second pass of
// adhesive is only visible on the units whose slips were re-sorted.
const tab=graphic('B1:torn strip',93,39,(g,w,h)=>{
  const r=rng(616)
  fill(g,'#8054275a',4,3,w-9,h-7)
  for(let i=0;i<64;i++){
    const x=8+r()*71,y=5+r()*28
    line(g,i%5?'#7453323b':'#cdba8355',.37+r(),x,y,x+2+r()*8,y+.7)
  }
  for(let y=5;y<h-6;y++){
    const x=55+Math.sin(y*.36)*4+r()*9
    line(g,'#d5c398b2',1,x,y,w-7-r(),y)
    line(g,'#e5dcc8',.86,x-3*r(),y,x+r()*5,y)
  }
  scour(g,w,h,r,216)
})

// Folded sheet in section. The vertical leg seats on the enamel. The
// return is hollow below the lip and the inside of the bend is in shadow.
function pull(){
  const profile=[[0,.069],[.003,.069],[.003,.052],[.036,.052],[.042,.046],[.042,.014],
    [.038,.014],[.038,.045],[.034,.048],[0,.048]]
  const section=new T.Shape(profile.map(([z,y])=>new T.Vector2(z,y)))
  const g=new T.ExtrudeGeometry(section,{depth:.269,bevelEnabled:false})
  g.translate(0,0,-.1345).rotateY(-pi/2)
  const l=g.attributes.normal,rgb=[]
  for(let i=0;i<l.count;i++){
    const value=l.getY(i)<-.5||l.getZ(i)<-.5?.34:l.getZ(i)>.99?.67:1
    rgb.push(value,value,value)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  return mergeVertices(g.deleteAttribute('uv'))
}

// Card carrier pressed from one blank. Two angled ears cover the ends of
// the paper. A return along the base stops a slip falling through.
function holder(){
  const points:number[]=[],col:number[]=[],index:number[]=[]
  function quad(x:number,z:number,u:number,v:number,y:number,h:number,c:number){
    const n=points.length/3
    points.push(x,y,z,u,y,v,u,h,v,x,h,z)
    for(let i=0;i<4;i++)col.push(c,c,c)
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  quad(-.106,.003,.106,.003,-.034,.034,.25)
  for(const s of side){
    const p=[[.106,0],[.106,.009],[.101,.012],[.089,.012]]
    if(s>0)p.reverse()
    for(let i=0;i<3;i++)quad(p[i][0]*s,p[i][1],p[i+1][0]*s,p[i+1][1],-.034,.034,i===1?.79:.57)
  }
  quad(-.089,.01,.089,.01,-.034,-.023,.53)
  // The two horizontal flanges and ear returns are visible from above
  // on low units, and from underneath the topmost video row.
  for(const s of side){
    const y=.034*s,n=points.length/3,z=s<0?.01:.003
    points.push(-.106*s,y,0,-.106*s,y,z,.106*s,y,z,.106*s,y,0)
    for(let j=0;j<4;j++)col.push(.54,.54,.54)
    index.push(n,n+1,n+2,n,n+2,n+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(index);g.computeVertexNormals()
  return g
}

function carton(k:Kit,w:number,dye:boolean,date:number){
  const kraft=paint('paper',dye?0x987c58:0xb18f63,.8)
  const gum=small(paint('paper',0x97704a,.57))
  // A real hand hole in each end. Stop the sight line at the contents,
  // inset from the folded edge rather than a black rectangle on the wall.
  const panel=new T.Shape()
  panel.moveTo(-w*.5,0);panel.lineTo(w*.5,0);panel.lineTo(w*.5,.257);panel.lineTo(-w*.5,.257)
  const opening=new T.Path()
  opening.moveTo(-.076,.133);opening.lineTo(-.069,.125);opening.lineTo(.069,.125);opening.lineTo(.076,.133)
  opening.lineTo(.076,.154);opening.lineTo(.069,.161);opening.lineTo(-.069,.161);opening.lineTo(-.076,.154)
  panel.holes.push(opening)
  const g=new T.ExtrudeGeometry(panel,{depth:.469,bevelEnabled:false})
  k.mesh(mergeVertices(g.deleteAttribute('uv')),0,0,-.2345,{...kraft,density:8})
  k.box(0,.143,0,.155,.041,.434,rubber)
  k.box(0,.278,0,w+.023,.043,.488,a.manila)
  for(const s of side)k.group(0,0,.2345*s,s<0?pi:0,t=>{
    t.print(0,.101,.001,.172,.043,grip,0,dust)
    const edge=-.34*w*s
    t.box(edge,.225,.0005,.043,.063,.001,gum)
    t.box(edge,.256,.005,.043,.001,.01,gum)
    t.box(edge,.278,.01,.043,.043,.001,gum)
    t.print(.026*s,.213,.001,.166,.047,card(date))
  })
  k.box(-.34*w,.300,0,.043,.001,.487,gum)
  k.block(0,.15,0,w+.025,.3,.492,'storage:carton')
}

export function cabinets(b:Kit,tv:boolean){
  const rand=rng(tv?701:168),age=rng(tv?263:873),h=tv?2.22:1.76,span=(h-.122)*.25,cx=tv?12.9:-12.9
  const handle=pull(),pocket=holder()
  for(const s of side)for(let j=0;j<5;j++)for(let i=0;i<3;i++){
    const x=cx-10+4.56*j+1.18*i,z=-10.85+s*3.67
    const hue=bank[(j+(tv?3:1)+(i===1&&rand()<.22?1:0))%4]
    const busy=tv?j===3:j===2
    b.group(x,0,z,s>0?pi:0,k=>{
      k.box(0,.046,0,1.097,.092,.607,a.rim)
      k.box(0,h*.5+.027,-.011,1.158,h-.116,.637,lacquer)
      k.box(0,h-.017,.012,1.165,.034,.699,hue)
      k.block(0,h/2,.035,1.162,h,.752,tv?'cabinet:video':'cabinet:files')
      // Join the backs of each run in pairs above the back panel. Leave
      // the original centre gap and the orange service lead clear.
      k.group(0,0,-.3295,pi,u=>{
        for(const t of side){
          u.box(t*.529,h*.5+.013,.003,.031,h-.144,.006,small(hue))
          u.box(0,h*.5+.021+t*(h*.5-.104),.003,1.027,.037,.006,small(hue))
          if(busy)screw(u,.526*t,.128,.006,.006)
          if((s<0?2-i:i)===2||t<0)continue
          u.box(.59,h-.184,.0085,.183,.054,.005,iron)
          for(const p of side)u.cyl(.59+p*.061,h-.184,.013,.007,.004,zinc,6,out)
        }
        if(i===0)u.print(.312,h-.267,.0012,.171,.072,maker)
        if((busy&&i===1)||(!busy&&age()<.18))
          u.print((age()-.5)*.46,.41+age()*.48,.0015,.43+age()*.31,.09+age()*.097,rub,[0,0,age()*.14-.07],dust)
        if(busy&&i!==1)u.print(0,.242+age()*.018,.0014,1.02,i===0?.194:.236,spray(i===0?1:0),0,dust)
      })
      const end=(1-i)*s
      if(end)k.group(end*.579,0,-.011,end*pi/2,u=>{
        u.box(0,1.473,.003,.142,.106,.006,iron)
        u.print(0,1.473,.007,.128,.092,row(j))
        if(busy||age()<.41)u.print(0,.558+age()*.178,.0012,.515,.172,rub,0,dust)
      })
      // The return closes the runner channel beside each drawer.
      for(const t of side)k.box(t*.5715,h*.5+.027,.328,.015,h-.122,.041,lacquer)
      let grazed=false
      for(let n=0;n<4;n++){
        const y=.088+(n+.5)*span
        const front=.3545+rand()*.004
        const handled=busy&&y<1.78||age()<.29
        const face=age()<.04?bank[(j+2)%4]:hue
        k.box(0,y,(front+.3075)*.5,1.123,span-.007,front-.3075,{...face,bevel:.0027})
        k.mesh(handle,0,y,front,clip)
        k.mesh(pocket,0,y-.053,front,clip)
        if(rand()<.826){
          const slip=Math.floor(rand()*8)
          k.print(0,y-.053+age()*.002,front+.0038,.183,.05,card(slip),[0,0,(age()-.5)*.029])
        }
        if(handled){
          k.print((age()-.5)*.037,y+.025,front+.001,.3+age()*.081,.161,grip,0,
            paint('trace',age()<.6?0xc6bba5:0xf5f4f0,.45))
          if(!grazed&&n<2&&age()<.28){
            const sign=age()<.5?-1:1
            k.print(sign*(.281+.09*age()),y-span*(.14+age()*.23),front+.0012,
              .21+age()*.15,.068+age()*.05,rub,[0,0,(sign<0?pi:0)+age()*.17-.07],dust)
            grazed=true
          }
        }
        if(busy&&i===(s>0?1:0)&&n===2)
          k.print(s*.258,y+.096,front+.001,.168,.068,tab,[0,0,-s*.081],dust)
        if(busy&&n>0&&y<1.81){
          for(const t of side)k.cyl(t*.113,y+.061,front+.004,.0055,.002,zinc,6,out)
          if(age()<.43)k.box((age()-.5)*.15,y+.015,front+.0422,.022+age()*.046,.0014,.0006,zinc)
        }
        if(i!==0||n!==3)continue
        k.cyl(.472,y+.088,front+.005,.014,.01,zinc,9,out)
        k.box(.472,y+.088,front+.011,.004,.014,.002,rubber)
      }
      if(rand()<.367){
        const w=.36+rand()*.21,dx=(rand()-.5)*.528
        k.group(dx,h,0,(rand()-.5)*.2,t=>carton(t,w,age()<.45,Math.floor(age()*8)))
      }
    })
  }
}
