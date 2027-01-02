import * as T from 'three'
import type {Kit, Surface} from '../../shared/kit'
import {graphic, fill, border, line, circle, type, stain} from '../../../print'
import {rng, side} from '../craft/shop'

// One bay holds a double row of records. The adjacent sliding drawer
// mechanisms take up the front 467 mm of the original 4.3 m carriage.
export const pitch=.736, firstPost=-2.025
export const shelf=(i:number)=>.207+.493*i
export const tray=.038, lip=.408
const w=.678,h=.335,d=.334,hand=.161

// The die stops at the folded inner liner. Recess both the opening and
// the raw cut edge. No floating black plate, alpha test or facing decal.
// The solid volume behind the handhold still blocks the next aisle.
function kraft(sealed:boolean,depth=d,height=h){
  const xyz:number[]=[],uv:number[]=[],indices:number[]=[],color:number[]=[]
  function vertex(x:number,y:number,z:number,v=1,cut=false){
    xyz.push(x,y,z)
    if(cut)uv.push((213-z*18/.032)/234,.5+x*5.55+(y-hand)*.76)
    else{
      // Suppliers use the same die on both sizes. Match the wear band
      // to the fingers at 161 mm and trim only stock above the cut.
      const rim=hand+.023
      const band=y<=rim?y:rim+(y-rim)*(h-rim)/(height-rim)
      uv.push((.5+x/w)*(sealed?1:209/234),band/h)
    }
    color.push(v,v,v)
  }
  const mouth=[[-.068,-.023],[.068,-.023],[.081,-.010],[.081,.010],
    [.068,.023],[-.068,.023],[-.081,.010],[-.081,-.010]]
  for(const [x,y]of [[-1,0],[1,0],[1,1],[-1,1]])vertex(x*w/2,y*height,0)
  if(sealed)indices.push(0,1,2,0,2,3)
  else{
    for(const [x,y]of mouth)vertex(x,hand+y,0)
    for(let j=0;j<4;j++){
      const k=(j+1)%4,m=4+j*2
      indices.push(j,k,m,k,m+1,m,k,4+2*k,m+1)
    }
    // Separate the normals of the folded return from those of the face.
    for(const [x,y]of mouth)vertex(x,hand+y,0,y<0?.984:.516,true)
    for(const [x,y]of mouth)vertex(x*.978,hand+y*.885,-.032,y<0?.469:.271,true)
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      indices.push(12+j,12+k,20+j,12+k,20+k,20+j)
      if(j>1)indices.push(20,19+j,20+j)
    }
  }
  // Side returns and back. The lid and steel shelf close the other
  // two ends of this sleeve. All visible facets share a receiver.
  const left=xyz.length/3+1
  for(const s of side){
    const i=xyz.length/3,x=w*s/2
    vertex(x,0,0,.84);vertex(x,0,-depth,.11);vertex(x,height,-depth,.11);vertex(x,height,0,.84)
    if(s>0)indices.push(i,i+1,i+2,i,i+2,i+3)
    else indices.push(i,i+2,i+1,i,i+3,i+2)
  }
  indices.push(left,left+1,left+5,left,left+5,left+4)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(indices);g.computeVertexNormals()
  g.userData.lightFace=4
  return g
}
const sleeve=kraft(false),closed=kraft(true)

// Gummed cloth goes over the returning edge of a sealed carton. Keep its
// UV continuous around both creases and leave the end of the strip ragged.
const tape=graphic('N-seal-tape',24,171,(g,w,h)=>{
  fill(g,'#a98453',0,0,w,h-2)
  for(let j=0;j<w;j+=2)line(g,'#ffedc750',.75,j,0,j,h-j%3)
  for(let j=0;j<h;j+=1.5)line(g,'#76583955',.66,0,j,w,j)
  type(g,'RM',12,143,10,'#745f42',16,'monospace')
  stain(g,w,h,.232)
})
function sealingStrip(){
  const path=[[.133,.0014],[.331,.0014],[.335,.0072],[.386,.0072],[.3885,.0041],[.3885,-.316]]
  const p:number[]=[],uv:number[]=[],is:number[]=[]
  for(const [i,[y,z]]of path.entries()){
    const t=i<3?y-.133:y-.133-z
    for(const s of side){p.push(.024*s,y,z);uv.push(s>0?1:0,t/.573)}
    if(i){const v=2*i;is.push(v-2,v-1,v,v,v-1,v+1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(is)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  return g
}
const strip=sealingStrip()

// The same die is used by different suppliers. Place the most pronounced
// wear under the fingers, along the corner folds and at the sliding edge.
const board=Array.from({length:4},(_,i)=>graphic('N-kraft-'+i,i?234:209,103,(g,width,h)=>{
  const w=209,r=rng(i*73+534),p=w*.5,q=h*(1-hand/.335)
  fill(g,'#fffefb',0,0,w,h)
  for(let u=0;u<w;u+=1.26)line(g,'#92826b16',.48,u,0,u,h)
  for(const s of side){
    const x=p+s*(p-3-r())
    line(g,'#74684d49',1,x,0,x,h)
    for(let a=0;a<22;a++){
      const y=r()*h
      line(g,'#72634426',.82,x+s*(r()-.5)*3,y,x-s*r()*6,y+.33)
    }
  }
  for(let k=0;k<51;k++){
    const x=r()*w,y=h-10*r()**3
    line(g,'#66513836',r()+.18,x,y,x+r()*18,y-r()*1.65)
  }
  if(i===0){
    line(g,'#45362355',1.1,107,82,196,82)
    type(g,'RECORDS   /   R-3',151,77,7,'#3e332bb0',85,'bold monospace')
    type(g,'KEEP DRY',149,89,6.7,'#443a32a0',79,'bold monospace')
    return
  }
  // Hand-polished lower lip. Only the oldest stock has split at the cut.
  const scant=i===3
  for(let k=0;k<(scant?31:54);k++){
    const x=p+(scant?6:0)+(r()-.5)*(scant?26:39),y=q+7+r()**3*(scant?3:2+3*i)
    circle(g,'#80614222',x,y,r()*(scant?1.46:1.35+i*.44))
    if(i===2)line(g,'#573f2e22',r(),x,y,x-1.2*r(),y+r()*8)
  }
  // The strip beside the image runs down the inside of the die cut.
  // A laminated paper edge, the corrugations, then the dark inner liner.
  fill(g,'#ede3cb',w,0,width-w,h)
  fill(g,'#ad8455',214,0,3,h)
  for(let j=0;j<h;j+=4){
    line(g,'#735d3fb8',.94,214,j,216,j+1,215,j+3,214,j+4)
    line(g,'#f9e5b8',.88,213,j+2,215,j+1)
  }
  fill(g,'#8f7656',218,0,5,h)
  fill(g,'#493c2d',223,0,5,h)
  fill(g,'#241d18',228,0,width-228,h)
  if(i===2){
    // Pressure along a folded corner leaves a shallow crease. Narrow upper edges
    // catch light while the fold below them stays dark.
    for(const [x,y,u,v] of [[.18,.95,.02,.79],[.06,.72,.01,.59],[.77,.99,.94,.86],[.97,.88,.82,.96]]){
      const r=x*w,s=y*h,dx=(u-x)*w,dy=(v-y)*h
      line(g,'#65452755',1.03,r,s,r+.57*dx,s+dy*.48,r+dx,s+dy)
      line(g,'#fffff39a',.84,r,s-.79,r+.57*dx,s+dy*.48-.79,r+dx,s+dy-.79)
    }
    line(g,'#7c5a3794',1.22,p+21,q+4,p+26,q+9,p+25,q+16,p+28,q+22)
    line(g,'#fffbf488',.81,p+21,q+5,p+25,q+9,p+24,q+16,p+27,q+20)
  }
}))
const titles=['CLAIMS','INCIDENTS','RECEIPTS','CLOSED']
export const quarters=['JAN – MAR','APR – JUN','JUL – SEP','OCT – DEC']
// Compose the filing category and quarter independently. Four rows of
// stock type cover all sixteen combinations without sixteen atlas cells.
// Each side of the ink rule samples its own half of the same printed stock.
const cards=graphic('N-record-stock',152,200,(g,w,h)=>{
  fill(g,'#fbf6e6',0,0,w,h)
  const code=['#883c2b','#4b655d','#414039','#a98047'],ink='#443329'
  for(let j=0;j<4;j++){
    const y=50*j+4
    border(g,'#766750',2.5,y+2.5,w-5,37,1.13)
    for(let k=0;k<=j;k++)fill(g,code[j],11+6*k,y+7,4.5,12)
    type(g,titles[j],90,y+13,14,ink,99,'bold monospace')
    line(g,'#8a7b60',.82,10,y+22,w-10,y+22)
    type(g,quarters[j],76,y+31,11,ink,113,'monospace')
  }
  stain(g,w,h,.138)
})
function indexCard(i:number){
  const y=(i>>2)*50+4,t=(i%4)*50+4
  const g=new T.BufferGeometry(),p:number[]=[],uv:number[]=[]
  for(const [base,a,b]of [[y,22,42],[t,0,22]]){
    for(const j of [b,a])for(const s of side){
      p.push(.127*s,(21-j)*.0017,0)
      uv.push(s>0?1:0,1-(base+j)/200)
    }
  }
  g.setIndex([0,1,2,1,3,2,4,5,6,5,7,6])
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals();g.userData.lightFace=4
  return g
}
const inserts=Array.from({length:16},(_,i)=>indexCard(i))
const tints=[0xae916d,0xc6aa80,0xbca080,0xa69e8a,0xcfba95,0xc3b49d]
const lids:Surface[]=tints.map(color=>({mat:'paper',color,rough:.832,bevel:.0026,density:5}))

// A crushed tab occasionally stops the lid seating all the way. Ends
// remain in contact on the opposite rail. Keep the deformation in the
// surveyed mesh so its shadow follows the small change in profile.
function bowed(sign:number,depth=d){
  const g=new T.BoxGeometry(.69,.052,depth+.012,7,1,3)
  const p=g.attributes.position,c=[]
  for(let i=0;i<p.count;i++){
    const u=Math.max(0,.5+p.getX(i)*sign/.69),v=Math.max(0,.5+p.getZ(i)/(depth+.012))
    const f=u**2.5*v**2
    p.setY(i,p.getY(i)+.024*f)
    p.setZ(i,p.getZ(i)-.009*f)
    const a=1-.228*f
    c.push(a,a*.994,a*.983)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
  return g
}
// Shallow boxes take the thin incident jackets. Both stock sizes
// seat on the same rails. The finger opening and the file card use the
// same die, the back fold and the upper rim move with the depth.
const shallow=.261,low=.291
const transfer=kraft(false,shallow,low)
const creases=side.map(s=>bowed(s)),liner=new T.PlaneGeometry(w,d)
const shortCreases=side.map(s=>bowed(s,shallow)),shortLiner=new T.PlaneGeometry(w,shallow)

// A dog-eared routing slip is trapped under the lid. The return at
// the lower edge catches the aisle light. The writing and the faded
// double rule identify the ordinary checkout process.
const slips=['#ead0a3','#df9d81'].map((paper,i)=>graphic('N-routing-slip-'+i,62,142,(g,w,h)=>{
  fill(g,paper,0,0,w,h)
  border(g,'#715840',4,8,w-8,h-17,1)
  type(g,'ROUTING',31,23,9,'#773c2c',48,'bold monospace')
  type(g,'R - 9',31,35,8,'#553f34',43,'monospace')
  const pen=rng(i*17+512)
  for(let n=0;n<6;n++){
    const y=46+13*n
    line(g,'#755146',.58,5,y+9,w-6,y+9)
    if(n>i+1)continue
    for(let j=0;j<8;j++)line(g,'#47434dbb',.92,9+j*4,y+8-pen()*5,13+j*4,y+7-pen()*9,16+j*4,y+8-pen()*2)
  }
  line(g,'#62352299',1,5,h-28,27,h-24,57,h-25)
  stain(g,w,h,.21)
}))

function fold(s:number){
  const edges=[[0,.0007],[.021,.0022],[.085,.0021],[.121,.0039],[.147,.0111]]
  const g=new T.PlaneGeometry(1,1,1,edges.length-1)
  const {position:p,uv}=g.attributes,c=[]
  for(let j=0;j<edges.length;j++)for(let k=0;k<2;k++){
    const [v,z]=edges[j],a=2*j+k,sag=k===s&&j===4?.004:0
    p.setXYZ(a,(k-.5)*.064+v*(s?.025:-.038),-v+sag,z+sag*1.36)
    uv.setXY(a,k,1-v/.147)
    const value=j===0?.41:j===1?.827:1
    c.push(value,value,value)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals()
  g.userData.lightFace=4
  return g
}
const forms=[fold(0),fold(1)]
export function carton(k:Kit,bank:number,row:number,col:number,s:number){
  const id=bank*40+10*(s+1)+5*row+col,rand=rng(Math.imul(id+113,54319))
  // Numbering is annual. The 1998 boxes grouped at the end of the
  // upper shelf have been prepared but not yet assigned to a file.
  const spare=bank===11&&row===3
  const tone=spare?4:Math.min(5,Math.floor(rand()*5.4))
  const sealed=!spare&&rand()<(bank<4?.412:bank<10?.273:.085)
  const split=!sealed&&!spare&&rand()<.16
  const worn=sealed?0:split?2:spare||(row+col+bank)%2?3:1
  // Files just returned to the two outer racks remain near the front
  // edge. Short stock at the back has room to slide in by up to 96 mm.
  // Keep the two current transfers at elbow height in the open aisles.
  const recent=row===2&&col===3&&((bank===6&&s<0)||(bank===9&&s>0))
  const short=!sealed&&!spare&&(((id*179+11)%257)%7<=1||recent)
  const length=short?shallow:d,height=short?low:h
  const depth=short?.298+.054*rand():.367+.027*rand()
  const z=firstPost+(col+.5)*pitch+(rand()-.5)*.003
  k.group(s*depth,shelf(row)+tray/2,z,s*Math.PI/2+.014*(rand()-.5),b=>{
    b.mesh(short?transfer:sealed?closed:sleeve,0,0,0,{mat:'paper',color:tints[tone],rough:.837,mark:board[worn],density:6,shadow:true})
    const lid=lids[rand()<.24?2:tone]
    const offset=sealed?0:.0036*Math.sin(id*1.134)
    if(split&&id%3===2){
      b.mesh((short?shortCreases:creases)[id%2],0,height+.026,-length/2+offset,lid)
      b.mesh(short?shortLiner:liner,0,height-.002,-length/2,{...lid,color:0x8f7857,shadow:false},[-Math.PI/2,0,0])
    }else b.box(0,height+.026,-length/2+offset,.69,.052,length+.012,lid)
    if(sealed)b.mesh(strip,-.218+.013*(rand()-.5),0,0,{mat:'paper',color:0xffffff,mark:tape,shadow:false,density:4})
    if(!spare){
      const label=inserts[4*row+(col+bank+(s===1?1:0))%4]
      const color=id%3===1?0xe6dfca:id%2?0xe3d2a6:0xd8cfb2
      b.mesh(label,(rand()-.5)*.102,(short?.2395:.263)+(short?.006:.022)*(rand()-.5),.0012,
        {mat:'paper',color,mark:cards,shadow:false,density:3},[0,0,.069*(rand()-.5)])
    }
    if(!spare&&!sealed&&(id%43===6||recent)){
      const i=id%2
      b.mesh(forms[i],i?.249:-.231,height+.0005,.0001,{mat:'paper',color:0xffffee,density:11,mark:slips[i],shadow:true})
    }
  })
}
