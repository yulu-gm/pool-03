// The public phone has a dented pressed base and one sloping moulding.
// All dimensions, including the cable clips and feet, are measured from
// the upper skin of the registration counter. +Z faces the visitor.
import * as T from 'three'
import type {Kit,XYZ} from '../../shared/kit'
import {graphic,fill,type,line,stain} from '../../../print'
import {api as a,pi,side,up,out,round,small,skin,turned,ring,paint,rng} from './shop'
const casing={...paint('plastic',0x393a37,.33),density:20}
const handle={...paint('plastic',0x303330,.242),density:24}
const edge=small(paint('plastic',0x444743,.382))
const rubber=small(paint('rubber',0x282720,.66))
const seat=small(paint('plastic',0x43423c,.364))
const plate=small(paint('enamel',0x736f64,.485))
const slope=.237,c=Math.cos(slope),s=Math.sin(slope)
const z0=.023,y0=.074
const slopeAt=(z:number)=>y0-(z-z0)*s/c
const tilt:XYZ=[slope-pi/2,0,0]

// Sections in clockwise order from the back. The lower return is level,
// the bezel and all twelve switches sit on a common inclined datum.
function shell(b:Kit){
  for(const i of side)for(const j of side)
    b.cyl(.079*i,.003,.075*j,.012,.006,a.ink,9)
  skin(b,[0,0,0],[[.208,.196,.019,.006],[.216,.204,.018,.009],
    [.218,.206,.019,.013]],a.iron,up,4)
  skin(b,[0,0,0],[[.218,.206,.019,.013],[.219,.207,.019,.015]],a.ink,up,4,false)
  const v:number[]=[],ix:number[]=[],rgb:number[]=[]
  const rows=[
    [.219,.207,.019,.015,0],[.224,.212,.021,.017,0],
    [.227,.215,.022,.022,0],[.226,.214,.022,.037,0],
    [.224,.212,.021,.04,0],[.218,.206,.021,-.016,1],
    [.213,.201,.019,-.007,1],[.209,.197,.018,-.003,1],
    [.204,.192,.017,-.0007,1],[.199,.187,.016,0,1],
    [.181,.173,.012,0,1]
  ]
  const steps=5,count=4*(steps+1),rand=rng(418)
  for(const [j,[w,d,r,h,slanted]] of rows.entries()){
    const start=v.length/3
    for(let i=0;i<count;i++){
      const k=Math.floor(i/(steps+1)),a=(k+(i%(steps+1))/steps)*pi/2
      const x=(k===0||k===3?1:-1)*(w/2-r)+r*Math.cos(a)
      const z=(k<2?-1:1)*(d/2-r)-r*Math.sin(a)
      const y=slanted?slopeAt(z)+h:h
      v.push(x,y,z)
      const q=(j<2?.45:j===4?.75:.82)+rand()*.13
      rgb.push(q,q*.98,q*.95)
      const u=start+i,t=start+(i+1)%count
      if(start)ix.push(u-count,t-count,u,t-count,t,u)
      if(j===rows.length-1&&i>1)ix.push(start,u-1,u)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ix);g.computeVertexNormals()
  b.mesh(g,0,0,0,casing)
  b.box(0,.024,.104,.136,.005,.002,rubber)
  for(let i=-5;i<=5;i++)b.box(i*.007,.028,.1074,.0021,.008,.0008,rubber)
}

const ext=graphic('visitor-ext-041',117,28,(g,w,h)=>{
  fill(g,'#e2d8b7',0,0,w,h)
  type(g,'FRONT',26,14,12,'#513b2d',40,'bold monospace')
  line(g,'#9b5a42',1.4,51,3,51,25)
  type(g,'041',82,14,20,'#282c2a',44,'bold monospace')
  stain(g,w,h,.197)
})
const legends=[...'123456789*0#'].map((letter,i)=>graphic('visitor-key-'+letter,37,34,(g,w,h)=>{
  const sub=['','ABC','DEF','GHI','JKL','MNO','PRS','TUV','WXY','','OPER',''][i]
  const base=['#dacfb2','#e0d7bd','#ddd4b3','#dfd5b7'][i%4]
  fill(g,base,0,0,w,h)
  type(g,letter,w/2,sub?12:17,sub?20:23,i===10?'#665e4e':'#343732',25)
  if(sub)type(g,sub,w/2,27,9,'#565145',28,'bold sans-serif')
  stain(g,w,h,i===10?.22:.115)
}))
function keyboard(b:Kit){
  // y is normal distance from the bezel, v runs down its face.
  function pt(x:number,y:number,v:number):XYZ{return [x,y0+c*y-s*v,z0+s*y+c*v]}
  skin(b,pt(0,0,0),[[.116,.137,.009,-.0002],[.115,.136,.008,.003],
    [.112,.133,.007,.0041],[.106,.128,.005,.0041],[.104,.126,.005,.0023]],plate,tilt,3,'last')
  b.box(...pt(0,.003,0),.103,.001,.124,seat,[slope,0,0])
  for(let i=0;i<12;i++){
    const x=(i%3-1)*.0298,v=(Math.floor(i/3)-1.5)*.0239-.012
    const key=paint('plastic',i===10?0xc4b592:0xd8cbb0,i===10?.29:.461)
    b.box(...pt(x,.0036,v),.0285,.0008,.0228,small(a.black),[slope,0,0])
    skin(b,pt(x,.004,v),[[.0257,.0202,.003,0],[.025,.0195,.0026,.0056],
      [.0236,.0185,.0024,.0066],[.022,.017,.0022,.0069]],small(key),tilt,2,'last')
    b.print(...pt(x,.0112,v),.0208,.0163,legends[i],tilt)
    if(i===4)b.box(...pt(x,.01165,v+.0082),.0044,.0011,.0014,small(key),[slope,0,0])
  }
  b.box(...pt(0,.0043,.048),.088,.002,.022,edge,[slope,0,0])
  b.print(...pt(0,.0056,.048),.084,.019,ext,tilt)
  b.box(...pt(0,.0061,.048),.085,.0006,.0197,small(a.glass),[slope,0,0])
  for(const i of side){
    b.box(...pt(i*.0429,.006,.048),.0023,.0023,.0209,small(a.nickel),[slope,0,0])
    for(const j of side)b.cyl(...pt(.054*i,.004,j*.055),.00145,.0013,small(a.iron),7,[slope,0,0])
  }
}

// The bridge is a changing oval. The grip thickens and flares into the
// transmitter and receiver before the screw-on collars begin.
function handset(b:Kit){
  const points:number[]=[],indices:number[]=[],color:number[]=[]
  const n=14
  const sections=[
    [0,.152,.0123,.0176],[.033,.151,.0127,.0182],[.057,.148,.014,.0195],
    [.072,.144,.0157,.0213],[.084,.141,.0188,.024],
    [.096,.135,.015,.024],[.109,.132,.012,.021],[.118,.128,.008,.014]
  ]
  const rows=sections.slice(1).reverse().map(([x,...p])=>[-x,...p]).concat(sections)
  for(const [j,[x,y,h,d]] of rows.entries())for(let i=0;i<n;i++){
    const t=i*2*pi/n
    points.push(x,y+h*Math.cos(t),-.071+d*Math.sin(t))
    const q=Math.abs(x)<.057?.965:.824
    color.push(q,q,q)
    const u=j*n+i,v=j*n+(i+1)%n
    if(j)indices.push(u-n,v-n,u,v-n,v,u)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(indices);g.computeVertexNormals()
  b.mesh(g,0,0,0,handle)
  for(const sign of side){
    const x=sign*.107,spin:XYZ=[0,0,-.138*sign]
    // The mouths of both pieces turn slightly toward the caller's jaw.
    turned(b,[x,.128,-.071],[[.036,-.009],[.0368,-.004],[.0368,.004],[.035,.01],
      [.031,.016],[.025,.021],[.016,.024],[.006,.024],[0,.023]],handle,24,spin)
    turned(b,[x,.128,-.071],[[.024,-.02],[.034,-.019],[.038,-.017],
      [.0383,-.014],[.038,-.011],[.036,-.009]],edge,24,spin)
    turned(b,[x,.128,-.071],[[0,-.019],[.024,-.019],[.024,-.02]],rubber,20,spin)
    for(const y of [-.0102,-.0156])ring(b,[x+Math.sin(.138)*sign*y,.128+Math.cos(.138)*y,-.071],y>-.012?.0367:.0383,.00068,a.black,[-pi/2,.138*sign,0],24)
    const k=.057*sign
    const base=slopeAt(-.071)
    b.box(k,(base+.131)/2,-.071,.022,.131-base+.006,.059,round(casing,.005))
    b.box(k,.1317,-.071,.02,.0034,.036,small(a.ink))
    b.cyl(k,.1314,-.071,.006,.006,seat,10)
    for(const t of side)b.box(k,.119,-.071+t*.029,.019,.043,.012,round(casing,.004))
  }
}

// Turn-to-turn spacing follows the natural length, then flatten only
// the compressed 0.25 mm at contact. Include these turns in the bake,
// so their contact shadows follow the cord rather than the phone base.
function cable(b:Kit,points:XYZ[],radius:number,n:number){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  const g=new T.TubeGeometry(path,n,radius,5)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)<.00022)p.setY(i,.00003+.26*Math.max(0,p.getY(i)))
  b.mesh(g,0,0,0,{...a.ink,density:0})
}
function cords(b:Kit){
  const x=-.154,z=-.069
  b.rod(-.14,.132,z,x,.132,z,.0056,seat,9)
  for(let j=0;j<3;j++)b.cyl(x+.003*j,.132,z,.0062,.0012,edge,10,[0,0,pi/2])
  b.box(-.113,.026,.014,.003,.014,.018,edge)
  b.rod(-.114,.026,.014,-.128,.026,.014,.0046,rubber,8)
  // The free turns rest on the desk. Radius dies out under both boots.
  const path=new T.CatmullRomCurve3([
    [x,.132,z],[-.173,.129,-.067],[-.192,.089,-.058],[-.207,.023,-.053],
    [-.222,.0093,-.045],[-.244,.0092,-.019],[-.239,.0092,.027],
    [-.223,.0092,.063],[-.183,.0092,.068],[-.167,.0092,.03],[-.148,.018,.015],
    [-.128,.026,.014]
  ].map(v=>new T.Vector3(...v)))
  const n=240,{normals,binormals}=path.computeFrenetFrames(n,false)
  const curve:XYZ[]=[]
  for(let i=0;i<=n;i++){
    const t=i/n,a=t*2*pi*27,r=.00736*Math.min(1,15*t,14*(1-t))
    const p=path.getPointAt(t).addScaledVector(normals[i],r*Math.cos(a)).addScaledVector(binormals[i],r*Math.sin(a))
    p.y=Math.max(.00197,p.y)
    curve.push(p.toArray())
  }
  cable(b,curve,.00195,294)
  // The station lead runs through an eyelet, not across the public edge.
  b.box(.032,.024,-.107,.015,.011,.005,rubber)
  b.rod(.032,.024,-.108,.032,.024,-.124,.0049,seat,8)
  cable(b,[[.032,.024,-.124],[.04,.006,-.136],[.061,.003,-.151],[.098,.0029,-.148],
    [.121,.005,-.151],[.136,.012,-.157],[.142,.010,-.16],[.144,.006,-.161],[.144,.0019,-.161]],.00262,31)
  b.cyl(.144,.001,-.161,.014,.002,a.iron,14)
  b.cyl(.144,.002,-.161,.0085,.001,rubber,14)
  ring(b,[.144,.002,-.161],.012,.0014,a.steel,up,16)
}
export function visitorPhone(b:Kit){
  shell(b)
  keyboard(b)
  handset(b)
  cords(b)
}
