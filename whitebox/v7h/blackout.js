import * as T from 'three'

// Fixed camera reconstruction. Local +X faces the typing rooms. Depth d
// maps to L0 x = -5.7 + d and the theatre is 26.4 m long.
const lamps=[2.58,6.71,10.96,15.23,19.66,24.12]
export const cuts=[
  {at:0,name:'东廊常态'}, {at:3.4,name:'逐盏熄灭'}, {at:5.74,name:'停电'},
  {at:7.24,name:'异常复亮'}, {at:8.93,name:'实体迫近'}, {at:10.72,name:'恢复'}
]
const sin=Math.sin,cos=Math.cos,mix=T.MathUtils.lerp,ease=T.MathUtils.smoothstep
function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const tint=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
function texture(w,h,draw) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const m=new T.CanvasTexture(c)
  m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4
  return m
}
// Packed, seamless fibre and smudged grime fields. Neither the video nor
// the textures depend on a network connection or a prerendered image.
function materialNoise(){
 const r=rand(36)
 return texture(512,512,(c,w,h)=>{
   const im=c.createImageData(w,h)
   for(let i=0;i<w*h;i++){
     const v=(r()+r())*127
     im.data.set([v,r()*255,255-v,255],4*i)
   }
   c.putImageData(im,0,0)
 })
}
function incidentMap(){
 const r=rand(456)
 return texture(2048,1024,c=>{
   c.fillStyle='#000';c.fillRect(0,0,2048,1024)
   function dot(x,y,a,b,v,rot=0){
    c.fillStyle='rgba(255,255,255,'+v+')'
    c.beginPath();c.ellipse(x,y,Math.max(a,.08),Math.max(b,.08),rot,0,Math.PI*2);c.fill()
   }
   function stain(x,y,w,h,wall){
    const n=wall?835:410
    for(let i=0;i<n;i++){
      const t=r()*Math.PI*2,d=r()**1.5,U=x+cos(t)*w*d,V=y+sin(t)*h*d+(wall?cos(t)*d*h*.38:0)
      const s=(1-d)*r()**3*(wall?17:11)+.56
      dot(U,V,s,s*(.6+r()),.16+r()*.67)
      if(wall&&r()<.095&&s>1.7){
         const l=(.1+r()**3)*105
         dot(U,V+l/2,s*.16,l*.55,.49+r()*.4)
         dot(U,V+l,s*.26,s*.39,.67)
      }
    }
   }
   // Top half is a vertical projection. Bottom half is the floor.
   c.save();c.beginPath();c.rect(0,0,2048,509);c.clip()
   for(const xy of [[207,231,192,76],[455,401,96,68],[678,168,254,94],[1129,318,172,108],[1884,96,199,60]])stain(...xy,true)
   for(let i=0;i<9;i++){
      const x=65+r()*1940,y=85+r()*320
      for(let j=0;j<6;j++)for(let k=0;k<88;k++){
         dot(x+k*1.86,y+j*6+sin(k*.046)*14+k*.47+r()*4,3+r()*6,1+r()*2,.23*r())
      }
   }
   for(let i=0;i<780;i++)dot(r()*2048,70+405*r(),.5+2*r()**3,.63+2.65*r()**3,.7)
   c.restore()
   c.save();c.beginPath();c.rect(0,512,2048,512);c.clip()
   for(let i=0;i<165;i++){
     const x=r()*1810,zz=880-32*sin(x*.017)
     for(let j=0;j<9;j++)dot(x+r()*40,zz+48*(r()-.5),r()*12,r()*2,r()*.4)
   }
   for(const xy of [[202,977,179,76],[306,605,214,57],[672,713,140,68],[1628,691,200,92],[1935,833,144,42]])stain(...xy,false)
   // Heel/toe impressions gradually turn right, into the fourth opening.
   for(let i=0;i<29;i++){
     c.save();c.translate(80+68*i,796+i*1.53+Math.max(0,i-24)**2*12+(i%2?21:-21))
     c.rotate((i%2?.12:-.14)+Math.max(0,i-24)*.22)
     const v=.62+.36*r()
     dot(-10,0,4.3,8.5,v);dot(3,0,8.2,9.1,v);dot(9,1,6.8,8.7,v)
     for(let j=0;j<23;j++)dot(-15+r()*33,-11+r()*20,.3+r()*1.5,.25+r()*1.02,r()*.74)
     c.restore()
   }
   c.restore()
 })
}
function signs(){
 return texture(1024,512,c=>{
   const strip=(n,text,sub,bg)=>{
     c.fillStyle=bg;c.fillRect(0,n*128,1024,128)
     c.fillStyle='#eff2e7';c.font='bold 91px Arial, sans-serif';c.textAlign='center'
     c.fillText(text,512,n*128+97)
     if(sub){c.fillStyle='#d5b476';c.fillRect(0,n*128+115,1024,5)}
   }
   strip(0,'TYPING     →',true,'#1b383a')
   strip(1,'←    LINEN',true,'#163034')
   strip(2,'STAIR   C',false,'#195343')
   strip(3,'STAFF   ONLY',false,'#4a4335')
 })
}

// Baked box transforms and a single, statically bounded lighting pass.
// All fixture centres match the ceiling geometry. The lights share one
// material so the chase never recompiles shaders to vary the light count.
const vertex=`
attribute vec3 pigment;
attribute float role;
varying vec3 P,N,C;
varying float kind;
varying vec2 UV;
void main(){
 vec4 actual=modelMatrix*vec4(position,1.);
 P=actual.xyz;N=normalize(mat3(modelMatrix)*normal);C=pigment;kind=role;UV=uv;
 gl_Position=projectionMatrix*viewMatrix*actual;
}`
const fragment=`
uniform float lamp[6],at[6],changed,t,vis,gate;
uniform sampler2D paper,grain,bruise;
varying vec3 P,N,C;
varying float kind;
varying vec2 UV;
float sat(float x){return clamp(x,0.,1.);}
void main(){
 float d=-P.z,x=abs(P.x),h=P.y,k=floor(kind+.5);
 if(k==9.&&changed>.49)discard;
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 vec2 pp=abs(n.y)>.5?vec2(d,P.x):abs(n.x)>.5?vec2(d,h):vec2(P.x,h);
 vec3 tex=texture2D(grain,pp*.195).rgb;
 float grainy=tex.r-.5;
 float dust=texture2D(grain,pp*.015).g-.5;
 float grunge=texture2D(grain,pp*.004).r-.5;
 float dirt=dust*.13+grunge*.12;
 vec3 col=C;
 float shine=0.,base=0.,environment=0.,spec=0.,strong=0.;
 float spot=0.;
 for(int i=0;i<6;i++){
   vec3 q=vec3(-P.x,2.83-h,d-at[i]);
   float dz=q.z;
   vec3 l=normalize(q);
   float reach=exp(-.252*dz*dz);
   float incidence=max(dot(l,n),0.);
   float lt=lamp[i]*reach;
   float attenuation=1./(1.+x*x*.155);
   base+=lt*(.39+incidence*.74)*attenuation;
   environment+=lt;
   float fence=exp(-.46*dz*dz);
   strong+=lamp[i]*fence;
   float gloss=sat(dot(normalize(l+v),n));
   spec+=lt*pow(gloss,19.);
   spot+=lt*pow(gloss,51.);
 }
 float ao=1.-.47*exp(-h*8.)-.45*exp(-max(0.,3.14-h)*9.);
 float leak=1.-.34*smoothstep(1.23,1.82,x);
 float ambient=.023+.197*environment;
 float light=(.63*base+ambient+.078*strong)*leak;
 float lit=sat(light);
 float rim=0.;
 float pigmentMask=0.;
 if(k==1.){ // carpet
   vec2 seam=abs(fract(pp/.61)-.5);
   float yarn=sin(pp.y*529.+tex.g)*.013+sin(pp.x*521.)*.009;
   col*=1.+grainy*.52+dirt+yarn;
   col*=1.-.093*smoothstep(.494,.499,max(seam.x,seam.y));
   col*=.91+.088*sin(pp.y*6.1+tex.b*.21)-.18*exp(-abs(P.x)*3.);
   ao=1.-.61*exp(-abs(1.12-x)*7.)-.28*exp(-abs(1.13-x)*2.);
   shine=.046;
   pigmentMask=texture2D(bruise,vec2(d/17.,.25-P.x*.144)).r;
   float feet=distance(P.xz,vec2(-.145,-gate));
   float foot=0.;
   for(int j=0;j<2;j++){
     float cycle=mod(2.*(5.08-gate)/1.31+float(j)+.38,2.);
     float stride=(cycle<1.?cycle:1.-smoothstep(1.,2.,cycle))-.5;
     float dz=d-gate+.063-.655*stride;
     float dx=P.x+.145-(float(j)*2.-1.)*.191;
     foot+=.91*exp(-length(vec2(dx*12.,dz*6.4)));
   }
   ao*=1.-changed*sat(.6*exp(-feet*1.42)+.21*exp(-abs(P.x+.145)*4.)*exp(-abs(d-gate)*.43)+foot);
 }else if(k==2.){ // wool partitions and walls
   col*=1.+grainy*.27+dirt+sin(h*178.)*.013+sin(d*119.)*.017;
   ao*=1.-.38*exp(-abs(2.625-h)*13.);
   pigmentMask=texture2D(bruise,vec2((d+(P.x>0.?2.05:0.))/17.,.5+h*.15)).r;
   shine=.019;
 }else if(k==3.){ // acoustic mineral fibre
   vec2 f=fract((pp+vec2(.19,.3))/.61);
   float u=min(min(f.x,f.y),min(1.-f.x,1.-f.y));
   col*=1.+grainy*.46+dirt;
   col*=.65+.35*smoothstep(0.,.023,u);
   col+=vec3(.125*(1.-smoothstep(.009,.013,u)));
   ao=(1.-.43*exp(-abs(1.17-x)*5.));
   light=.022+.417*environment+.32*strong;
 }else if(k==4.){
   shine=.37;col*=1.+grainy*.19+dirt;
 }else if(k>=20.&&k<24.){
   vec3 sign=texture2D(paper,vec2(UV.x,(3.-k+20.+UV.y)*.25)).rgb;
   col=sign;ao=1.;shine=.027;
   if(k==20.)light+=changed*.43;
   if(k==22.)light+=.43;
 }else if(k==5.){
   float edge=pow(1.-max(0.,dot(n,v)),2.3);
   col=vec3(.088,.073,.065)*(1.+grainy*.53);
   shine=.059;
   rim=edge*.166*sat(.3+environment);
 }else{
   col*=1.+grainy*.13+dirt*.56;
 }
 float wet=sat((pigmentMask-.17+grainy*.34+dust*.26)*2.4)*changed;
 vec3 rust=vec3(.69,.051,.025)*(.87+grainy*.34+grunge*.25);
 col=mix(col,rust,wet);shine+=wet*.36;
 vec3 tone=mix(vec3(1.,.96,.825),vec3(1.03,.78,.69),changed);
 tone=mix(tone,vec3(.73,.87,.88),sat(d*.019));
 vec3 pixel=ao*col*light*tone+vec3(shine*(.58*spec+.5*spot))+vec3(rim);
 if(k>=10.&&k<16.){
   float fl=0.;
   for(int j=0;j<6;j++)if(k==10.+float(j))fl=lamp[j];
   pixel=mix(vec3(.123,.136,.124)*environment, mix(vec3(1.09,1.16,.991),vec3(1.1,.91,.8),changed),fl);
   pixel+=fl*vec3(.025*grainy+sin(388.*P.x)*.035);
 }
 if(k==8.)pixel=mix(vec3(.06,.039,.024),vec3(1.,.43,.07),changed);
 if(k==6.)pixel=vec3(.75,.18,.03)*(.87+.13*sin(t*2.4));
 if(k==7.)pixel=vec3(.035,.13,.078)*(.69+.18*sin(t*.82));
 pixel+=vec3(.086,.003,.001)*wet*min(1.,environment);
 pixel=mix(pixel,vec3(.148,.17,.156)*(1.-changed*.34)*min(environment,1.),sat(d*.007));
 gl_FragColor=vec4(pixel*vis,1.);
}`
function corridor(material,r){
 const unit=new T.BoxGeometry(1,1,1).toNonIndexed(),uv=unit.attributes.uv
 const p=[],n=[],c=[],f=[],coords=[]
 function box(x,y,d,w,h,l,color,kind=0){
   const rgb=tint(color)
   for(let i=0;i<36;i++){
     const a=unit.attributes.position,b=unit.attributes.normal
     p.push(x+a.getX(i)*w,y+a.getY(i)*h,-d+a.getZ(i)*l)
     c.push(...rgb);n.push(b.getX(i),b.getY(i),b.getZ(i));f.push(kind)
     coords.push(uv.getX(i),uv.getY(i))
   }
 }
 const trim=0x6c695d,chrome=0x9c9c8f,edging=0x383931
 box(0,-.06,13.3,9.6,.12,30,0x847862,1)
 box(0,3.19,13.3,9.6,.09,30,0xd6d3c3,3)
 box(0,1.58,26.5,9.6,3.16,.25,0xb4a888,2)
 box(0,1.17,26.33,1.56,2.34,.16,0x36342d)
 box(0,1.13,26.234,1.44,2.26,.036,0x625540,2)
 box(.53,1.09,26.16,.18,.058,.13,chrome,4)
 box(0,2.59,26.19,1.27,.31,.13,0x000000,22)
 for(const s of [-1,1]){
   box(s*4.81,1.58,13.3,.14,3.18,30,0x928967,2)
   for(let i=0;i<6;i++){
     const left=s<0,base=.2+4.333*i,m=base+2.166,end=base+4.333
     const hole=left?(i===2||i===4):i===3
     const H=left?2.62:1.16
     box(s*2.967,H*.5,base,3.594,H,.123,0xb9ac88,2)
     // Fabric panels and rolled trim. The gap in bay 5 remains closed
     // until the last fluorescent bank goes out.
     const open=hole
     const span=open?1.10:4.33,z=base+span*.5
     box(s*1.2,H*.5,z,.149,H,span,left?0xc5b695:0x918d75,2)
     box(s*1.194,.082,z,.185,.16,span,0x47453a)
     box(s*1.191,.164,z,.189,.012,span,edging)
     box(s*1.194,H-.006,z,.194,.055,span,trim,4)
     for(let j=0;j<=(open?1:4);j++){
       box(s*1.118,H/2,base+span*j/(open?1:4),.016,H,.022,0x6f715e,4)
       box(s*1.108,H/2,base+span*j/(open?1:4)+.004,.007,H,.006,0x454a41)
     }
     if(!left||!open){
       box(s*1.104,.912,z,.052,.092,span,0x555143)
       box(s*1.075,.933,z,.012,.036,span,0x8b826a,4)
     }
     if(!open&&left){
       // Dark wired glazing over a laminated counter.
       const u=base+2.67
       box(-1.106,1.838,u,.044,1.043,1.92,0x554e3d)
       box(-1.079,1.842,u,.018,.933,1.82,0x292e2b,4)
       for(let k=0;k<13;k++)
          box(-1.063,1.4+k*.071,u,.011,.022,1.815,k%2?0x575741:0x525144)
       for(let k=0;k<3;k++)box(-1.046,1.858,u+(.756*(k-1)),.019,.942,.016,trim)
       box(-1.013,1.303,u,.263,.044,2.022,chrome,4)
       // curling notice and two thumbtacks
       if(i<3){
         box(-1.101,1.55,base+1.23,.013,.466,.338,0xe1d6bb)
         for(let k=0;k<12;k++)box(-1.093,1.69-.025*k,base+1.23,.005,k?.006:.021,.171+r()*.118,0x676056)
         box(-1.091,1.755,base+1.23,.014,.022,.022,0xb65225)
       }
     }
     if(!left&&!open){
       // Cubicle shelves, binders, CRT silhouettes and beige tin cabinets.
       const u=base+1.24
       box(2.02,.823,u,1.14,.08,1.98,0xc4bfa8)
       if(i%2===0){
          box(1.59,1.149,u,.57,.521,.56,0xaeac96)
          box(1.59,1.149,u-.29,.454,.39,.06,0x27302b,4)
          box(1.48,1.149,u-.326,.094,.003,.008,0x586e63,7)
          for(let j=0;j<6;j++)box(1.294,1.31,u+.09-j*.021,.012,.14,.009,0x54534b)
       }
       for(let j=0;j<2;j++){
          const zd=base+2.4+j*.819
          box(2.56,1,zd,.77,2,.805,0x989482)
          for(let k=0;k<5;k++){
            box(2.159,.213+k*.393,zd,.046,.37,.772,0xbdb7a2)
            box(2.115,.246+k*.393,zd,.027,.041,.226,edging,4)
            box(2.123,.342+k*.393,zd,.019,.086,.153,0xd8d0bd)
          }
       }
       if(i%2===1){
         box(1.78,1.78,u,.51,.037,1.36,trim)
         for(let j=0;j<11;j++){
           box(1.69,1.538,u-.565+j*.084,.294,.397+r()*.044,.077,[0x384440,0x7b604a,0x747365][Math.floor(r()*3)])
           box(1.54,1.647,u-.565+j*.084,.008,.101,.053,0xcac3a9)
         }
       }
     }
     if(open){
       box(s*1.173,1.27,base+1.08,.214,2.55,.107,edging)
       box(s*1.173,1.27,end-.1,.214,2.55,.107,edging)
       box(s*1.173,2.79,m+.52,.214,.582,3.33,trim)
       const door=s===1?16.26:i===4?19.7:9.98
       box(s*4.661,1.154,door,.076,2.313,2.08,0x433c31)
       box(s*4.61,1.111,door,.069,2.224,1.989,0x8a7355)
       if(left&&i===4)box(-4.502,1.167,door,.192,2.334,2.132,0xb5a88a,9)
     }
   }
 }
 // Legible bearings at the two real turns of the chase loop.
 for(const [x,d,k] of [[.82,15.1,20],[-.85,9.98,21]]){
   for(const s of [-1,1])box(x+s*.42,2.932,d,.013,.448,.013,edging,4)
   box(x,2.547,d,1.265,.331,.096,edging)
   box(x,2.547,d-.052,1.193,.266,.01,0xffffff,k)
 }
 // The close directory is legible even when the anomaly blocks the far turn.
 box(1.419,1.486,2.58,.047,.872,.078,trim,4)
 box(1.527,1.987,2.58,1.074,.292,.067,edging,4)
 box(1.527,1.987,2.538,1.035,.215,.035,0xffffff,20)
 box(1.527,1.828,2.58,1.064,.033,.041,0x836e48,8)
 for(let i=0;i<lamps.length;i++){
   const d=lamps[i]
   box(0,3.135,d,1.31,.021,.706,edging)
   box(0,3.109,d,1.281,.033,.667,0xa9a699,4)
   box(0,3.086,d,1.228,.023,.621,0x38382f)
   box(0,3.068,d,1.19,.015,.574,0xffffff,10+i)
   for(const s of [-1,1])box(s*.581,3.054,d,.011,.018,.541,0xc8c7bb)
   for(let j=0;j<3;j++)box(0,3.052,d+.145*(j-1),1.169,.015,.006,0x727163,4)
   for(const s of [-1,1])box(.39*s,3.054,d,.005,.023,.548,0xb8b5ac)
   if(i%2){
      box(.514,3.123,d-1.21,.506,.04,.44,trim,4)
      for(let j=0;j<10;j++)box(.514,3.094,d-1.39+.039*j,.488,.018,.011,0x3d3e34)
   }
   box(-1.037,2.443,d,.123,.226,.231,trim)
   box(-1.024,2.438,d-.125,.058,.045,.028,0xc52f1a,6)
 }
 for(let i=0;i<14;i++){
   const x=(i%2?1:-1)*(.78+r()*.23)
   box(x,.004,2.13+r()*21,.082+r()*.121,.003,.145+r()*.142,0xb6ab92)
 }
 const geo=new T.BufferGeometry()
 for(const [key,arr,num] of [['position',p,3],['normal',n,3],['pigment',c,3],['uv',coords,2],['role',f,1]])
   geo.setAttribute(key,new T.Float32BufferAttribute(arr,num))
 unit.dispose()
 return new T.Mesh(geo,material)
}

function figure(mat,r){
 const root=new T.Group(),head=new T.Group(),torso=new T.Group()
 root.add(torso);torso.add(head)
 // Elliptical profiles give the head and torso asymmetrical silhouettes.
 function profile(parent,rings,rough=.013){
   const p=[],indices=[],N=18
   for(let j=0;j<rings.length;j++){
     const [x,y,z,w,d]=rings[j]
     for(let i=0;i<N;i++){
       const a=i*2*Math.PI/N,u=(.5-r())*rough
       p.push(x+cos(a)*(w+u),y+u,z+sin(a)*(d+u))
       if(j>0){
          const k=j*N+i,m=j*N+(i+1)%N
          indices.push(k-N,k,m,m,m-N,k-N)
       }
     }
   }
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.Float32BufferAttribute(p,3))
   geom.setIndex(indices);geom.computeVertexNormals()
   geom.setAttribute('pigment',new T.BufferAttribute(new Float32Array(p.length),3))
   geom.setAttribute('role',new T.BufferAttribute(new Float32Array(p.length/3).fill(5),1))
   geom.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*p.length/3),2))
   const mesh=new T.Mesh(geom,mat);parent.add(mesh)
   return mesh
 }
 profile(torso,[[0,1.15,0,.014,.02],[0,1.22,0,.128,.094],[0,1.31,-.03,.15,.113],[-.01,1.45,-.068,.1,.086],[-.03,1.64,-.074,.093,.111],[-.04,1.84,-.057,.136,.142],[-.06,2.04,-.011,.196,.165],[-.051,2.15,.04,.268,.173],[-.037,2.21,.05,.31,.149],[-.037,2.29,.034,.204,.122],[-.029,2.36,.094,.084,.088],[-.036,2.41,.149,.065,.067],[-.048,2.47,.212,.064,.052],[-.048,2.49,.226,0,0]])
 head.position.set(-.047,2.418,.179)
 profile(head,[[.014,-.112,.184,.003,.01],[.012,-.073,.159,.067,.064],[.012,.018,.124,.091,.092],[0,.067,.103,.112,.107],[0,.155,.088,.12,.143],[.005,.235,.065,.132,.136],[0,.284,.063,.107,.119],[0,.324,.061,.052,.05],[0,.334,.063,0,0]],.008)
 // Several irregular strands from the damp nape, no facial paint.
 for(let j=0;j<14;j++){
   const x=(j%2?1:-1)*(.059+r()*.045)
   profile(head,[[x*.74,-.17-r()*.17,.14+r()*.07,.001,.001],[x,-.01,.102+r()*.04,.012,.013],[x,.16,.1,.022,.02]],.001)
 }
 const legs=[],arms=[]
 for(const s of [-1,1]){
    const arm=new T.Group();arm.position.set(s*.281-.04,2.204+s*.031,.065);arms.push(arm);torso.add(arm)
    profile(arm,[
      [s*.13,-1.735,.082,0,0],[s*.145,-1.62,.079,.049,.047],[s*.14,-1.529,.066,.036,.044],
      [s*.165,-1.128,-.045,.044,.052],[s*.154,-.98,-.086,.064,.072],[s*.175,-.808,-.139,.05,.05],[s*.153,-.772,-.158,.066,.063],
      [s*.119,-.562,-.137,.062,.052],[s*.067,-.252,-.09,.073,.076],[s*.007,-.082,0,.095,.087],[0,.038,0,.094,.086],[-s*.044,.082,0,.054,.065],[-s*.053,.105,0,0,0]])
    for(let j=-2;j<=2;j++){
      const u=s*.134+j*.019,z=.075+j*.014
      const y=-1.927+.045*Math.abs(j)+r()*.034
      profile(arm,[[u+j*.036,y,.145,.002,.004],[u+j*.036,y+.05,.131,.009,.011],[u+j*.022,-1.723,z,.013,.015],[u,-1.635,z,.015,.014]],.001)
    }
    const leg=new T.Group();leg.position.set(.1*s,1.286,0);legs.push(leg);root.add(leg)
    profile(leg,[[.025*s,-1.29,.061,.022,.073],[.023*s,-1.276,.058,.069,.15],[.019*s,-1.228,.067,.066,.146],[.016*s,-1.184,.006,.042,.079],[.016*s,-1.123,-.063,.041,.048],[.026*s,-.898,-.046,.042,.059],[.047*s,-.716,.029,.065,.063],[.033*s,-.604,.057,.057,.072],[.032*s,-.38,.028,.076,.072],[.018*s,-.116,.009,.088,.098],[.004*s,-.016,.002,.083,.083],[0,.067,0,.027,.052]])
 }
 function pose(t,d) {
   const u=ease(t,6.15,9.42)
   const walking=2*Math.PI*(5.08-d)/1.31
   root.position.set(-.145+sin(walking)*.06,.018+.017*cos(walking*2),-d)
   torso.rotation.z=-.092+.044*cos(walking)
   torso.rotation.y=.213*cos(walking-.7)
   torso.rotation.x=.027+.074*ease(t,8.2,9.41)
   torso.position.z=-1.25*torso.rotation.x
   head.rotation.z=.264+.113*sin(t*2.4)+.204*ease(t,8.41,8.88)
   head.rotation.y=-.178*cos(walking)+.18*ease(t,7.4,8.2)
   head.rotation.x=.13+.33*u
   for(let i=0;i<2;i++){
     const s=i?1:-1
     const leg=legs[i]
     const cycle=(walking/Math.PI+i+.38)%2, support=cycle<1
     const stride=(support?cycle:1-ease(cycle,1,2))-.5
     leg.rotation.x=Math.asin(.655*stride/1.279)
     leg.rotation.z=s*.055
     leg.position.x=s*.102-root.position.x-.145
     leg.position.y=1.289*cos(leg.rotation.x)-root.position.y+(support?0:.076*sin((cycle-1)*Math.PI))
     arms[i].rotation.x=s*.174*cos(walking+.49)-.105
     arms[i].rotation.z=s*(.05+.036*sin(walking))-.095
     arms[i].position.y=2.2+s*(.069+.023*cos(walking))
   }
 }
 return {root,pose}
}
function optics(){
 const uniforms={t:{value:0},pulse:{value:0},power:{value:1}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 xy;
    void main(){xy=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 xy;
    uniform float t,pulse,power;
    void main(){
      vec2 p=xy-.5;
      vec2 point=floor(gl_FragCoord.xy);
      float r=fract(52.982*fract(dot(point,vec2(.06711056,.00583715))+floor(t*24.)*.113));
      float v=dot(p,p);
      float stripe=cos(gl_FragCoord.y*2.094)*.011;
      float a=clamp(.08+r*.084+v*v*1.62+stripe+(.055-.055*power),.01,.84);
      vec3 color=vec3(.013,.026,.034)+r*.201;
      float bleed=pulse*.56*(.76+.22*sin(xy.y*34.+t*2.));
      gl_FragColor=vec4(mix(color,vec3(.49,.55,.52),bleed),a+bleed);
    }`})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 plane.frustumCulled=false;plane.renderOrder=100
 return {plane,uniforms}
}
function glare(scene){
 const tex=texture(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'rgba(255,246,205,.73)');g.addColorStop(.22,'rgba(255,255,202,.30)')
   g.addColorStop(.65,'rgba(245,255,224,.072)');g.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 return lamps.map(d=>{
   const m=new T.SpriteMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false})
   const s=new T.Sprite(m);s.position.set(0,3.04,-d+.339);s.scale.set(2.83,1.61,1)
   scene.add(s);return m
 })
}
export function blackout(){
 const r=rand(464)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.049,46)
 const uniforms={t:{value:0},at:{value:lamps},lamp:{value:lamps.map(()=>1)},vis:{value:1},
   paper:{value:signs()},grain:{value:materialNoise()},bruise:{value:incidentMap()},gate:{value:3},changed:{value:0}}
 const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms})
 const body=figure(mat,r),film=optics(),halo=glare(scene)
 scene.background=new T.Color(0x121414)
 scene.add(corridor(mat,r),body.root,film.plane)
 const stage=t=>t<1.65?'登记处 · 东廊':t<5.36?'灯光逐段中断':t<6.22?'最后一盏熄灭':t<8?'右侧出现拖痕':t<9.4?'脚步近在眼前':t<9.9?'画面失稳':'走廊恢复'
 function seek(t,aspect){
   t=T.MathUtils.clamp(t,0,12)
   const changed=ease(t,6.17,6.31)*(1-ease(t,9.44,9.54)),turn=ease(t,9.15,9.43)*(1-ease(t,9.58,10.05))
   const restart=ease(t,6.23,6.54)
   const pulse=turn*.91,now=uniforms.lamp.value
   for(let i=0;i<6;i++){
     const cut=1.65+.69*(5-i)
     const drop=1-ease(t,cut,cut+.238)
     const intensity=mix(drop,(1-.13*changed)*restart,restart)
     now[i]=intensity*(.993+.007*sin(i*3.6+t*11.9))*(1-.78*turn)
     if(i===0)now[i]*=1-.26*changed
     halo[i].opacity=now[i]*.53
   }
   uniforms.t.value=film.uniforms.t.value=t
   uniforms.vis.value=1-.32*pulse
   uniforms.changed.value=changed
   film.uniforms.power.value=now[0]
   film.uniforms.pulse.value=pulse
   const d=mix(5.08,2.23,ease(t,6.05,9.4))
   uniforms.gate.value=d
   body.root.visible=t>6.18&&t<9.475
   body.pose(t,d)
   camera.position.set(-.134,1.575,.74)
   camera.aspect=Math.max(.2,aspect||1)
   camera.fov=Math.min(82,Math.max(57,Math.atan(1.07/camera.aspect)*114.59156))+turn*2.1
   camera.rotation.set(.004+turn*.004,-.009+.003*sin(t*40)*pulse,.004-.016*pulse)
   camera.updateProjectionMatrix()
 }
 seek(0,4/3)
 return {scene,camera,duration:12,seek,stage}
}
