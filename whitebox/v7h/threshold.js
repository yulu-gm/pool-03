import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const thresholdCuts=[
 {at:0,name:'门的两侧'},{at:1.2,name:'接近门槛'},
 {at:2.03,name:'跨过门槛'},{at:3.6,name:'抵达对侧'}
]

// Local z=0 is the threshold. Only the opening is replaced. The telephone,
// skirting and wall plaque stay fixed when the player checks behind them.
const vertexShader=`
attribute vec4 ink;
varying vec4 tint;
varying vec3 N,P;
void main(){
  N=normal; P=position; tint=ink;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const fragmentShader=`
varying vec4 tint;
varying vec3 N,P;
uniform sampler2D fibre;
uniform float tide,clock;
float sat(float x){return clamp(x,0.,1.);}
float grid(vec2 p){
 vec2 w=fwidth(p)+.0001;
 vec2 d=abs(fract(p+.5)-.5);
 vec2 l=(1.-smoothstep(vec2(.003),w+.007,d))*(1.-smoothstep(.1,.4,w));
 return max(l.x,l.y);
}
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 float kind=floor(tint.w+.5);
 vec2 uv=abs(n.x)>.5?P.zy:abs(n.y)>.5?P.xz:P.xy;
 vec2 grain=texture2D(fibre,uv*.19).rg-.5;
 vec2 smudge=texture2D(fibre,uv*.012).rg-.5;
 vec3 c=tint.rgb*(1.+grain.x*.093+smudge.x*.098);
 float s=.03,ao=1.,dest=step(.0,-P.z);
 vec3 a=mix(vec3(1.,.88,.63),vec3(.52,.84,1.),tide);
 vec3 b=mix(vec3(.68,.91,.90),vec3(1.,.81,.59),tide);
 vec3 tone=mix(a,b,dest);
 if(kind==1.||kind==2.){
   float interval=kind==2.?.21:.61;
   c*=1.-.27*grid(uv/interval);
   s=kind==2.?.21:.073;
 }else if(kind==3.){
   c*=1.-.22*grid(uv/vec2(.63,2.1));
 }else if(kind==4.){
   s=.35;
 }else if(kind==5.){
   float t=clock*.58;
   float rip=sin(uv.x*13.+smudge.y+t)*cos(uv.y*32.+cos(uv.x*3.)+t);
   c+=vec3(.17,.26,.29)*pow(sat(rip+.15),4.);
   c+=vec3(.14,.22,.25)*pow(1.-sat(dot(n,v)),3.);
   s=.55;
 }else if(kind==6.){
   c*=.9+.18*grain.y+.075*sin(uv.y*270.);
 }
 float diffuse=.253,spec=0.;
 for(int i=0;i<4;i++){
   float x=i==0?0.:i==1?-2.85:i==2?2.85:0.;
   float z=i==0?1.72:i==3?7.0:4.27;
   vec3 delta=vec3(x,3.02,mix(z,-z,dest))-P;
   float atten=1./(1.+.19*dot(delta,delta));
   vec3 L=normalize(delta);
   diffuse+=(.30+.82*sat(dot(L,n)))*atten;
   spec+=pow(sat(dot(normalize(L+v),n)),30.)*atten;
 }
 if(abs(n.y)<.5){
    ao*=1.-.51*exp(-max(P.y,0.)*7.)-.4*exp(-max(3.2-P.y,0.)*7.);
    ao*=1.-.38*exp(-max(4.9-abs(P.x),0.)*4.);
 }
 if(abs(n.y)>.5){
    ao*=1.-.58*exp(-max(4.9-abs(P.x),0.)*4.);
    ao*=1.-.58*exp(-max(abs(P.z)-.13,0.)*5.)*smoothstep(.9,1.08,abs(P.x));
 }
 if(P.y<.009&&P.z<0.){
    vec2 d=max(abs(P.xz-vec2(3.,-3.9))-vec2(.52,1.26),vec2(0.));
    ao*=1.-.54*exp(-length(d)*5.);
    ao*=1.-.65*exp(-max(.0,abs(P.x+4.32)-.47)*7.);
 }
 vec3 col=(diffuse*c+s*spec)*tone*ao;
 // Slight falloff towards the corners of the chamber.
 col*=1.-.095*smoothstep(3.25,5.0,abs(P.x));
 if(kind==7.)col=c*(.91+.09*tone);
 gl_FragColor=vec4(col,1.);
}`
export function threshold(kind='night'){
 const tide=kind==='tide',scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.036,48)
 const base=new T.Group(),door=new T.Group(),wall=new T.Group()
 door.name='passage';wall.name='infill'
 scene.add(base,door,wall)
 const clock={value:0}
 let seed=9241
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pixels=new Uint8Array(256*256*4)
 for(let i=0;i<pixels.length;i++)pixels[i]=rand()*255
 const fibre=new T.DataTexture(pixels,256,256)
 fibre.generateMipmaps=true;fibre.wrapS=fibre.wrapT=T.RepeatWrapping
 fibre.minFilter=T.LinearMipmapLinearFilter;fibre.magFilter=T.LinearFilter;fibre.needsUpdate=true
 const shader=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{fibre:{value:fibre},clock,tide:{value:+tide}}})
 const geos=new Map([[base,[]],[door,[]],[wall,[]]])
 let group=base
 function mesh(g,x,y,z,c,k=0){
   const count=g.attributes.position.count,ink=new Float32Array(count*4)
   for(let i=0;i<count;i++)ink.set([(c>>16&255)/255,(c>>8&255)/255,(c&255)/255,k],4*i)
   g.setAttribute('ink',new T.BufferAttribute(ink,4))
   g.translate(x,y,z)
   geos.get(group).push(g)
 }
 const box=(x,y,z,w,h,d,c,k,ry=0,rz=0)=>mesh(new T.BoxGeometry(w,h,d).rotateY(ry).rotateZ(rz),x,y,z,c,k)
 const rod=(x,y,z,r,l,c,axis='y')=>mesh(new T.CylinderGeometry(r,r,l,16).rotateX(axis==='z'?Math.PI/2:0).rotateZ(axis==='x'?Math.PI/2:0),x,y,z,c,4)
 function sign(x,y,z,w,h,txt,sub,bg,rot=0){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=Math.round(768*h/w)
   const g=canvas.getContext('2d'),height=canvas.height
   g.fillStyle=bg;g.fillRect(0,0,768,height)
   g.strokeStyle='#e8dfc477';g.lineWidth=4;g.strokeRect(11,11,746,height-22)
   g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f1ecdc'
   g.font='bold '+Math.round(height*(sub?.52:.6))+'px Helvetica,Arial,sans-serif'
   g.fillText(txt,384,height*(sub?.38:.53),677)
   if(sub){g.font='bold '+Math.min(60,height*.225)+'px Arial,sans-serif';g.fillText(sub,384,height*.78,681)}
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
   m.rotation.y=rot;m.position.set(x,y,z);group.add(m)
 }
 const ink=0x253639,metal=0x626b66,brass=0xb18b49,paper=0xefe8d7,wood=0x774630
 const inside=tide?0x721f20:0x356361,outer=tide?0x4e939e:0x9e8458
 // True wall return. The closed portion has the same material coordinates as
 // the surviving parts on each side of the opening.
 function panel(x,w){
   for(const d of [-1,1]){
     const color=d<0?inside:outer,face=d<0?(tide?0xe0d2b7:0xb8c6c1):(tide?0xd7e2db:0xe3d9bc)
     box(x,1.6,d*.06,w,3.2,.12,face,d>0&&tide?2:0)
     box(x,.505,d*.131,w,1.01,.022,color,d>0&&tide?2:0)
     for(const y of [.06,1.02])box(x,y,d*.153,w,y>.2?.055:.12,.04,d<0&&tide?wood:ink,4)
     box(x,1.075,d*.146,w,.014,.02,d<0&&tide?brass:color)
   }
 }
 for(const d of [-1,1])panel(d*3,4)
 group=wall
 // Single insertion, with matching cornice, baseboard and paint.
 panel(0,2)
 group=door
 box(0,2.86,0,2,.68,.24,tide?0xe0d2b7:0xb8c6c1)
 for(const d of [-1,1]){
   box(d*.955,1.26,0,.09,2.52,.39,ink,4)
   box(d*1.048,1.26,0,.097,2.52,.37,metal,4)
   box(d*.909,1.26,0,.019,2.52,.31,brass,4)
 }
 box(0,2.48,0,2.194,.105,.4,ink,4)
 box(0,.009,0,1.828,.018,.392,metal,4)
 for(let i=-3;i<=3;i++)box(0,.022,i*.047,1.77,.008,.014,ink)
 // The folded leaf on the departure side is occluded with its frame.
 box(-.932,1.18,.99,.067,2.36,1.59,outer)
 box(-.887,.19,.99,.027,.33,1.56,metal)
 box(-.886,1.6,.99,.024,.66,.48,ink)
 rod(-.84,1,1.54,.026,.16,brass,'x');rod(-.76,1,1.43,.021,.27,brass,'z')
 sign(0,2.75,.129,1.74,.3,tide?'08    /    SERVICE':'STAFF   ONLY','',tide?'#244f58':'#523c27')
 group=base
 for(const d of [-1,1]){
   const pool=tide&&d>0,hotel=tide&&d<0
   const cream=pool?0xc1dcdb:hotel?0xe0d2b7:0xd1c9b6
   box(0,-.08,d*4.84,10,.16,9.68,hotel?0x944338:pool?0xc0e0d9:d>0?0x8e856e:0x8e9a99,hotel||d>0&&!tide?6:pool?2:1)
   box(0,3.28,d*4.84,10,.16,9.68,cream,1)
   box(0,1.6,d*9.62,10,3.2,.12,cream,pool?2:0)
   for(const side of [-1,1]){
     box(side*5,1.6,d*4.84,.18,3.2,9.68,cream,pool?2:0)
     box(side*4.89,.53,d*4.84,.04,1.06,9.68,d>0?outer:inside,pool?2:0)
   }
   for(const [x,z] of [[0,1.72],[-2.85,4.27],[2.85,4.27],[0,7]]){
     box(x,3.115,d*z,1.57,.135,.43,metal)
     box(x,3.049,d*z,1.43,.052,.343,hotel?0xffe6b4:0xf7fffd,7)
   }
 }
 // Fixed controls let the player compare the same wall before and after.
 sign(1.754,1.79,-.134,1.08,.68,tide?'188':'M−1',tide?'LINEN':'PARCELS',tide?'#60362a':'#204a44',Math.PI)
 box(-1.43,1.41,-.2,.29,.51,.16,ink)
 box(-1.43,1.39,-.292,.24,.44,.035,metal)
 for(let i=-1;i<=1;i++)for(let j=0;j<4;j++)box(-1.46+i*.044,1.48-j*.049,-.317,.029,.028,.021,paper)
 box(-1.308,1.39,-.353,.074,.395,.085,tide?0xd1af74:0xbf492a)
 rod(-1.43,2.42,-.186,.019,1.55,metal)
 for(const y of [1.85,2.32,2.9])box(-1.43,y,-.19,.073,.04,.053,ink)
 // Shelving common to both the overnight dispatch and hotel laundry.
 function rack(x,z,angle,linen=false){
   const c=Math.cos(angle),s=Math.sin(angle)
   const b=(u,y,v,w,h,d,color,k)=>box(x+c*u+s*v,y,z-s*u+c*v,w,h,d,color,k,angle)
   for(let u of [-1.03,1.03])for(let v of [-.35,.35])b(u,1.16,v,.05,2.32,.05,metal,4)
   for(let j=0;j<5;j++){
     const y=.12+j*.48
     b(0,y,0,2.16,.067,.789,linen?wood:metal)
     for(let i=-1;i<=1;i++){
       if(rand()<.19)continue
       const u=i*.641+(rand()-.5)*.038
       if(linen){
         for(let k=0,n=2+Math.floor(rand()*3);k<n;k++)
           b(u+.023*rand(),y+.08+k*.09,.01,.589,.087,.55+.05*rand(),rand()<.31?0xd3c6af:paper,6)
       }else{
         const h=.19+.195*rand()
         b(u,y+.035+h/2,.02,.56,h,.61,rand()<.55?0xad8052:0xc19f72)
         b(u,y+.035+h/2,.329,.071,h,.009,0x927044)
         b(u-.14,y+.05+h*.53,.331,.14,.075,.013,paper)
       }
     }
   }
 }
 for(let z of [-1.55,-4,-6.45])rack(-4.4,z,Math.PI/2,tide)
 for(let x of [-2.58,2.58])rack(x,-8.92,0,tide)
 if(!tide){
   for(let x of [-2.72,2.72])rack(x,3.55,-Math.sign(x)*Math.PI/2)
   for(let x of [-1.61,1.61])rack(x,8.88,Math.PI)
   sign(0,1.68,9.539,.85,.42,'L0','NIGHT SHIFT','#61442f',Math.PI)
   for(const x of [-1.73,1.73]){
     box(x,1.6,-6.4,.49,3.2,.49,0xc7c3ad)
     box(x,.52,-6.4,.51,1.04,.51,inside)
     for(let i=0;i<3;i++)box(x,1.04+i*.1,-6.4,.53,.06,.53,brass)
   }
   for(let i=0;i<30;i++)box(0,.048+i*.087,-9.45,2.47,.081,.1,metal)
   sign(0,2.85,-9.49,1.87,.28,'M−1    /    RECEIVING','','#19403b')
 }else{
   box(0,.025,6.74,9.6,.05,5.6,0x277481,5)
   for(let x of [-3,-1,1,3]){
     box(x,1.63,7.97,.74,3.26,.74,0xb4cdcf,2)
     box(x,.57,7.97,.754,1.14,.754,outer,2)
   }
   for(let x of [-2.88,-.95,.95,2.88])rod(x,.52,3.78,.032,1.04,metal)
   rod(0,1.04,3.78,.039,8.35,metal,'x')
   sign(0,1.82,9.538,1.19,.8,'08','24 M','#244f58',Math.PI)
   box(0,1.18,-9.45,1.95,2.36,.15,wood)
   sign(0,1.72,-9.365,.54,.25,'188','','#654125')
   for(const x of [-1.43,1.43])for(const dx of [-.03,.03])box(x+dx,.004,-4.9,.025,.007,9.39,brass)
 }
 // Work table in the receiving room.
 box(3,.92,-3.9,2.6,.12,1.08,metal,4,Math.PI/2)
 for(const dz of [-1.18,1.18])for(const dx of [-.44,.44])box(3+dx,.43,-3.9+dz,.078,.86,.078,ink)
 for(let i=-1;i<=1;i++){
    box(2.93,1.06,-3.97+i*.65,.61,.16,.55,tide?paper:0xb18e64)
    box(2.62,1.05,-3.97+i*.65,.015,.075,.19,paper)
 }
 sign(4.884,1.88,-4.47,2.4,.53,tide?'H+2    /    LINEN':'M−1    /    SORTING','',tide?'#60362a':'#204a44',-Math.PI/2)
 sign(0,2.63,-4.32,2.82,.39,tide?'188     /     LINEN':'PARCELS     /     M−1','',tide?'#60362a':'#204a44')
 for(let x of [-1.325,1.325])box(x,2.98,-4.345,.024,.49,.024,metal)
 box(0,2.63,-4.346,2.87,.42,.043,ink)
 for(const [g,parts] of geos){
   const mesh=new T.Mesh(mergeGeometries(parts),shader)
   g.add(mesh);for(const p of parts)p.dispose()
 }
 geos.clear()
 const duration=thresholdCuts.at(-1).at
 const changed=new T.Box3().setFromObject(door).expandByObject(wall)
 const frustum=new T.Frustum(),viewProjection=new T.Matrix4()
 let sealed=false
 function seek(time,aspect,behind=false){
   const t=T.MathUtils.clamp(time,0,duration)
   clock.value=t
   const stride=T.MathUtils.smoothstep(t,.1,duration)
   camera.position.set(.43*(1-stride),1.474+.019*Math.sin(stride*38)*Math.sin(stride*Math.PI),3.43-6.83*stride)
   camera.lookAt(camera.position.x,camera.position.y-.067,camera.position.z+(behind?1:-1))
   camera.aspect=aspect
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.min(1.04/aspect,Math.max(.569,.733/aspect))))
   camera.updateProjectionMatrix()
   camera.updateMatrixWorld()
   // Rewinding the standalone preview before the threshold resets the take.
   // Otherwise latch on the first off-screen frame past the jamb. Never
   // swap a visible edge, or reopen the passage on a subsequent glance.
   if(camera.position.z>=0)sealed=false
   if(!sealed&&camera.position.z<changed.min.z){
     frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
     sealed=!frustum.intersectsBox(changed)
   }
   wall.visible=sealed;door.visible=!sealed
   return sealed
 }
 function dispose(){
   const mats=new Set()
   scene.traverse(n=>{if(n.isMesh){n.geometry.dispose();mats.add(n.material)}})
   for(const m of mats){m.map?.dispose();m.dispose()}
   fibre.dispose()
 }
 seek(0,1)
 return {scene,camera,seek,dispose,duration}
}
