// Both incidents occupy the same floorplates as the normal scene. The dry
// wheel lanes and wet shoeprints make the routes legible with overlays off.
import * as T from 'three'
const tau=Math.PI*2
function rng(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function stroke(c,points,color,width){
 c.beginPath()
 for(const [x,z] of points)c.lineTo(x,z)
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function stain(c,x,z,w,h,ink){
 c.save();c.translate(x,z);c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function water(c,r){
 const rand=rng(3513),X=r.w/2,Z=r.d/2
 c.fillStyle='#283f46';c.fillRect(-X,-Z,r.w,r.d)
 for(let j=0;j<65;j++)stain(c,(rand()-.5)*r.w,(rand()-.5)*r.d,.8+rand()*4,.44+rand()*2,j%3?'#070d1a70':'#75a6a669')
 for(let j=0;j<470;j++){
  c.fillStyle=j%3?'#b2d6ce39':'#08152273'
  c.fillRect((rand()-.5)*r.w,(rand()-.5)*r.d,.1+rand()*.66,.02+rand()*.02)
 }
 if(r.id==='hall'){
  for(let i=0;i<6;i++){
   const x=8.75-r.x+2.02*i
   for(const s of [-1,1]){
    const z=s*.971
    stain(c,x,z,1.45,.68,'#fa4917ba')
    c.fillStyle='#ff7540';c.fillRect(x-.86,z-.038,1.72,.076)
    for(let j=0;j<22;j++){
     c.fillStyle='#ffa06680';c.fillRect(x+rand()*1.52-.84,z-s*rand()*.41,.16,.032)
    }
   }
  }
  for(const s of [-1,1]){
   const x=14-r.x+s*1.2
   stain(c,x,-3,.64,2.4,'#e8511e80')
   c.fillStyle='#ea6431';c.fillRect(x-.036,-4.78,.072,3.5)
  }
  for(let i=0;i<6;i++)stain(c,-X+2.35+4.33*i,-1.1,2,.75,'#000913bd')
 }else stain(c,14-r.x,Z,1.42,3.2,'#e494425e')
 // Heel then toe. The prints enter the wall rather than following the figure.
 for(let j=0;j<24;j++){
  const u=8.67+j*.552,side=j%2?1:-1
  const x=(u<14?u:14+side*.172)-r.x,z=(u<14?1.58+side*.13:1.58-(u-14))-r.z
  if(x<-X||x>X||z<-Z||z>Z)continue
  const a=u<14?-Math.PI/2:Math.PI
  c.save();c.translate(x,z);c.rotate(a+side*.115)
  if(j%3===1)for(const radius of [.38,.49,.67]){
   c.beginPath();c.arc(0,0,radius,rand(),tau-rand()*2)
   c.strokeStyle='#d3eee89c';c.lineWidth=.023;c.stroke()
  }
  c.fillStyle='#ffdfa4';c.fillRect(-.069,-.198,.14,.1)
  c.beginPath();c.ellipse(0,.062,.086,.126,0,0,tau);c.fill()
  c.restore()
 }
}
function pavement(c,r){
 const rand=rng(224),X=r.w/2,Z=r.d/2
 c.fillStyle='#998976';c.fillRect(-X,-Z,r.w,r.d)
 const step=1.33
 for(let i=-X;i<X;i+=step)for(let j=-Z;j<Z;j+=step){
  const d=rand()
  c.fillStyle=d<.058?'#463f34':d<.23?'#7a7462':d<.67?'#979386':'#aba697'
  c.fillRect(i+.018,j+.018,step-.036,step-.036)
  if(d<.125)c.fillRect(i,j,step,step)
 }
 for(let k=0;k<260;k++){
  const x=(rand()-.5)*r.w,z=(rand()-.5)*r.d
  stain(c,x,z,rand()*4+.3,rand()*2+.3,k%3?'#1f272bb0':'#693917ae')
 }
 for(let k=0;k<1900;k++){
  c.fillStyle=k%2?'#301f1a69':'#f8deac61'
  c.fillRect((rand()-.5)*r.w,(rand()-.5)*r.d,.022+rand()*.129,.044)
 }
 for(let k=0;k<35;k++){
  let x=(rand()-.5)*r.w,z=(rand()-.5)*r.d,a=rand()*tau
  const path=[[x,z]]
  for(let j=0;j<12;j++){
   x+=.34*Math.cos(a)+rand()*.22-.11;z+=.34*Math.sin(a)+rand()*.22-.11
   path.push([x,z]);a+=rand()*.86-.43
  }
  stroke(c,path,'#252525',.039)
 }
 if(r.id==='foam'){
  // The old wax is still visible where the casters scoured through the dirt.
  for(const side of [-1,1]){
   const x=11.3+side*.424
   c.fillStyle='#211e19';c.fillRect(x-.131,-8.56,.262,10.08)
   c.fillStyle='#e7c792';c.fillRect(x-.065,-8.56,.13,10.08)
   for(let j=0;j<37;j++){
    c.fillStyle='#62513b';c.fillRect(x-.1,-8.54+j*.269,.08+rand()*.092,.023+rand()*.041)
   }
  }
 }
}
// One deterministic, metre-scaled texture per incident room. It is generated
// only when that incident is first shown, and reused on every subsequent pass.
function finish(r,b,flood){
 const w=r.w-.016,d=r.d-.016,rate=flood?47:31
 let plane
 b.animate(flood?'phase':'weight',()=>{},(g,p)=>{
  g.visible=p>.045
  if(!g.visible||typeof document==='undefined')return
  if(!plane){
   const sheet=document.createElement('canvas')
   sheet.width=Math.ceil(r.w*rate);sheet.height=Math.ceil(r.d*rate)
   const c=sheet.getContext('2d')
   c.translate(sheet.width/2,sheet.height/2);c.scale(sheet.width/r.w,sheet.height/r.d)
   if(flood)water(c,r);else pavement(c,r)
   const map=new T.CanvasTexture(sheet)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
   const mat=new T.MeshStandardMaterial({map,transparent:true,roughness:flood?.32:.97,depthWrite:false})
   if(flood){mat.emissiveMap=map;mat.emissive.setScalar(.38)}
   plane=new T.Mesh(new T.PlaneGeometry(w,d),mat)
   plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;plane.renderOrder=1
   g.add(plane)
  }
  plane.position.y=flood?.046+p*.072:.043
  plane.material.opacity=Math.min(1,p*2.1)
 })
}
function sheet(c,x,z,angle,y){
 const u=Math.sin(angle),v=Math.cos(angle)
 c.box(x,y,z,.33,.016,.46,0xe8ddba,angle)
 c.box(x-.114*u,y+.011,z-.114*v,.254,.008,.053,0x6a6862,angle)
 c.box(x+.093*u+.074*v,y+.012,z+.093*v-.074*u,.088,.009,.074,0xb95032,angle)
}
function night(r,b){
 const X=r.w/2,Z=r.d/2,rand=rng(867)
 b.animate('phase',c=>{
  // A single high-water line across the cubicles, interrupted by the gap.
  function grime(x,z,width){
   c.box(x,.449,z,width,.882,.188,0x485357)
   c.box(x,.889,z,width,.103,.194,0x354345)
   for(let j=0;j<width*3;j++){
    const h=.14+rand()*.52
    c.box(x+rand()*(width-.14)-width/2+.07,.91-h*.34,z,.04+rand()*.091,h,.201,j%2?0x454138:0x675748)
   }
  }
  if(r.id==='hall'){
   const w=(r.w-.4)/6
   for(let i=0;i<6;i++)for(const s of [-1,1]){
    if(i===4&&s<0)continue
    const hole=(i===2&&s<0)||(i===3&&s>0)
    grime(-X+.2+w*(i+(hole?.17:.5)),1.2*s,w*(hole?.34:1)-.12)
   }
   const x=14-r.x
   for(const s of [-1,1]){
    c.box(x+2.16*s,.47,-2.94,.162,.94,3.48,0x445052)
    c.box(x+2.16*s,.923,-2.94,.18,.085,3.48,0x2d3534)
   }
  }else{
   for(let i=0;i<9;i++){
    const x=-X+1.03+1.444*i
    c.box(x,.362,-Z+1.095,1.325,.52,.045,0x566061)
    c.box(x,.852,-Z+1.103,1.307,.149,.04,0x645a4c)
    if(i===3||i===6){
     c.box(x,1.602,-Z+1.39,1.333,.458,.71,0xb2b3a9)
     for(let j=0;j<5;j++)c.box(x-.493+j*.234,1.883,-Z+1.322,.173,.173,.42,j%2?0xd4c9a5:0xcfc5af)
     c.box(x,1.635,-Z+1.78,.395,.057,.11,0x474e51)
    }
   }
  }
 },(g,p)=>{g.visible=p>.26;g.scale.y=Math.min(1,p*1.57)})
 b.animate('phase',c=>{
  if(r.id==='hall'){
   for(let i=0;i<10;i++)sheet(c,-10.56+i*2.39,i%2?-.595:.413,rand()*tau,.134)
   for(const [x,z] of [[-1.64,2.4],[.96,2.2],[-2.51,-2.88],[5.67,-1.54],[7.54,-2.83],[6.91,-4.4]])sheet(c,x,z,rand()*tau,.135)
  }else{
   for(let i=0;i<12;i++){
    const x=-4.59+Math.floor(i/3)*2.23+.37*(i%3)
    sheet(c,x,-1.50+rand()*2.52,rand()*tau,.135+i*.0008)
   }
   c.box(3.38,.167,.145,.811,.103,.487,0x88522e,.42)
   c.box(3.38,.218,.145,.665,.036,.421,0xc79462,.42)
  }
 },(g,p)=>{g.visible=p>.25;g.position.y=-(1-p)*.072})
}
const dark=0x322e2a,rust=0x904624,wire=0x161b20,enamel=0xd8d2b9
function cable(c,x,y,z,x1,y1,z1,drop){
 let p=[x,y,z]
 for(let i=1;i<=9;i++){
  const a=i/9
  const q=[x+(x1-x)*a,y+(y1-y)*a-4*a*(1-a)*drop,z+(z1-z)*a]
  c.rod(...p,...q,.037,wire);p=q
 }
}
function fallen(c,x,z,angle){
 const u=Math.sin(angle),v=Math.cos(angle)
 const at=(s,t,h)=>[x+v*s+u*t,h,z-u*s+v*t]
 const joint=(a,b,r)=>c.rod(...a,...b,r,enamel)
 c.ball(...at(0,.78,.174),.142,enamel)
 joint(at(0,.68,.166),at(0,.49,.164),.068)
 joint(at(0,.419,.208),at(0,.11,.199),.187)
 joint(at(0,.11,.19),at(0,-.095,.165),.136)
 for(const s of [-1,1]){
  const elbow=at(s*.365,s===1?.154:.527,.12)
  joint(at(s*.116,.427,.223),elbow,.063)
  joint(elbow,at(s*.429,s===1?-.081:.802,.114),.058)
  const knee=at(.169*s,-.443,.158)
  joint(at(.083*s,-.053,.167),knee,.089)
  joint(knee,at(.244*s,-.873,.113),.064)
 }
}
function fallenRack(c,x,z){
 for(const s of [-1,1]){
  c.rod(x+.45*s,.151,z+s*1.42,x+1.62+.45*s,.151,z-.38+s*1.42,.069,rust)
  c.rod(x+.45*s,.07,z+s*1.42,x+.45*s,.725,z+s*1.42,.087,dark)
 }
 c.rod(x-.45,.455,z-1.42,x+.45,.455,z+1.42,.069,rust)
 c.rod(x+1.17,.16,z-1.8,x+2.07,.16,z+1.04,.069,rust)
 for(let i=0;i<6;i++){
  c.box(x+.71+i*.119,.128+i*.032,z-1.13+i*.296,1.03,.075,.391,[0x576067,0x856751,0x9c9a83][i%3],.32-i*.03)
 }
}
function ruin(r,b){
 const rand=rng(701),X=r.w/2,Z=r.d/2
 b.animate('weight',c=>{
  if(r.id==='foam'){
   // Rust replaces the water. A strainer, stray plaster and old flyers rest inside.
   c.cyl(0,.602,0,2.758,.019,0x706454,8)
   c.cyl(0,1.214,0,.929,.018,0x6b5440,8)
   c.cyl(1.835,.629,.203,.384,.04,dark,12)
   for(let j=-2;j<=2;j++)c.box(1.835+j*.129,.657,.203,.048,.024,.52,rust)
   for(const s of [-1,1]){
    const x=X-1.04
    c.box(x,1.67,s*8.97,.19,3.24,8.46,0x4c5048)
    for(let j=0;j<18;j++)c.box(x-.118,.245+j*.169,s*8.97,.068,.048,8.46,j%5?0x716d60:0x574c3e)
    for(let j=0;j<16;j++){
     const h=.3+rand()*.83
     c.box(x-.158,.034+h*.5,s*(5+rand()*8.1),.028,h,.028+rand()*.213,0x663d26)
    }
    // Half the bones of the awning have fallen down with the shop sign.
    c.rod(x-.33,.273,s*4.86,x-.34,2.65,s*8.6,.106,rust)
    c.rod(x-.35,2.05,s*4.99,x-.36,.31,s*8.1,.097,0x977254)
    c.box(14.42,5.471,s*9.21,.174,.651,2.57,0x735444)
    for(let i=0;i<7;i++){
     const h=.12+rand()*.48
     c.box(14.298,5.8-h/2,s*(8.06+i*.32),.078,h,.113+rand()*.174,0x4e352d)
    }
    cable(c,14.5,5.19,s*7.67,16.41,3.28,s*4.91,1.92)
    cable(c,14.81,5.27,s*7.61,16.41,3.28,s*4.90,1.41)
    cable(c,14.6,5.2,s*9.75,10.58,5.2,s*10.74,2.16)
    cable(c,11.21,5.16,s*10.76,7.42,5.14,s*10.74,.94)
   }
   // Pedestrian crossing remains clear, including the diagonal behind the cart.
   fallen(c,14.33,-3.89,-1.09)
   fallen(c,7.54,5.48,.75)
   fallenRack(c,5.82,-4.25)
   for(const [x,z] of [[4.95,-2.18],[13.12,-5.66],[13.75,5.49],[8.07,4.73],[-3.72,-3.63],[-1.95,5.4]]){
    for(let i=0;i<11;i++){
     const w=.11+rand()*.51
     c.box(x+rand()*1.36-.68,.065+i*.019,z+rand()*1.52-.76,w,.047,w*.81,i%3?0xa9a08b:dark,rand()*tau)
    }
   }
   for(let j=0;j<32;j++){
    const a=rand()*tau,x=Math.cos(a),z=Math.sin(a)
    if(j%4===0)sheet(c,x*2.11,z*2.11,a,.643+j*.001)
    else c.box(x*2.26,.649+j*.002,z*2.26,.25,.072,.298,j%3?0x807765:0x41271e,a)
   }
   for(let j=0;j<35;j++){
    const x=rand()*28-14,z=rand()*17-8.5
    if(Math.hypot(x,z)<4.2||Math.abs(x-11.3)<1.52||Math.abs(z)<1.5)continue
    sheet(c,x,z,rand()*tau,.068+rand()*.011)
   }
  }else{
   fallen(c,-3.79,3.277,-.24);fallen(c,-1.227,-4.67,.27)
   for(const s of [-1,1]){
    for(let i=0;i<17;i++){
     const x=-X+1.66+rand()*(r.w-3.32),z=s*(2.36+rand()*(Z-3.5))
     c.box(x,.08+i*.01,z,.23+rand()*.66,.061,.25+rand()*.57,i%3?0x7d7464:0xbfb191,rand()*tau)
    }
    cable(c,-X+.15,4.78,s*5.65,-X+.267,4.77,s*9.74,2.25)
   }
  }
 },(g,p)=>{g.visible=p>.36})
}
export function haunt(r,b){
 const flood=r.id==='hall'||r.id==='ghost'
 if(!flood&&r.id!=='foam'&&r.id!=='store')return
 finish(r,b,flood)
 if(r.id==='ghost')b.animate('residue',c=>{
    for(let i=0;i<6;i++){
      let x=14-r.x-Math.max(0,i-2)*.36+((i%2)*2-1)*.095,z=r.d/2-.21-i*.47
      const a=i<3?.02:.51
      c.box(x,.034,z,.103,.01,.172,0x867960,a)
      c.box(x+Math.sin(a)*.137,.034,z+Math.cos(a)*.137,.081,.01,.072,0x94886b,a)
    }
    sheet(c,-.49,-.42,.69,.066)
 },(g,t)=>{g.visible=t>.43})
 if(flood)night(r,b)
 else ruin(r,b)
}
