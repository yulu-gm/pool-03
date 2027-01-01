import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Metres, P−1 plan coordinates. The entire tank sits north of the basement.
// Keep the original plan origin so neither of the two existing stairs moves.
const x0=-20.9,z0=-37.08,level=-.19,bottom=level-24
const at=(x,y,z)=>[x+x0,y,z+z0]
export const poolShots={
 gauge:{eye:at(13.68,1.52,1.26),target:at(14.14,1.13,-2.9),fov:54},
 rim:{eye:at(1.8,1.59,16.95),target:at(-.8,-1.6,-5),fov:65},
 dive:{eye:at(3.8,-9.4,10.7),target:at(-1.6,-5.3,-4.6),fov:65},
 cut:{eye:at(-27,-3.5,48),target:at(0,-11.96,0),fov:50},
 top:{eye:at(0,43,.04),target:at(0,-9,0),fov:52}
}
const controls={power:{value:0},phase:{value:0},mode:{value:0}}
let shell,front,shaft,seam
export function setDeepPool({view='plan',light=0,time=0,threshold=false}={}){
 const above=view==='rim'||view==='gauge',below=view==='dive',active=above||below
 controls.power.value=light;controls.phase.value=time
 controls.mode.value=active?1:view==='cut'?2:0
 if(shell)shell.visible=active
 if(seam)seam.visible=threshold&&above
 if(front)front.visible=view!=='cut'
 if(shaft)shaft.visible=below
}


const vertex=`
#include <clipping_planes_pars_vertex>
attribute vec4 paint;
varying vec4 tone;
varying vec3 P,N,E;
uniform float mode;
void main(){
 tone=paint;P=position;N=normal;
 vec4 eye=inverse(modelMatrix)*vec4(cameraPosition,1.);
 E=eye.xyz;
 vec4 mvPosition=modelViewMatrix*vec4(P,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <clipping_planes_vertex>
}`
const common=`
#include <clipping_planes_pars_fragment>
varying vec4 tone;
varying vec3 P,N,E;
uniform float phase,power,mode;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
 vec3 t=fract(p.xyx*vec3(.103,.121,.179));
 t+=dot(t,t.yzx+32.32);return fract((t.x+t.y)*t.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float edge(float x,float w){float m=fwidth(x)+.00001;return 1.-smoothstep(w,w+m,abs(fract(x+.5)-.5));}
float seam(float x,float w){return edge(x,w)*(1.-smoothstep(.09,.43,fwidth(x)));}
float glaze(vec2 p){
 float t=phase*.37;
 vec2 q=p+vec2(noise(p+t*.3),noise(p.yx-t*.26))*.65;
 float a=sin(q.x*3.2+sin(q.y*1.7+t)*1.35+t)+cos(q.y*2.9+q.x+t*.55);
 return exp(-14.*a*a);
}
vec3 waterMist(vec3 v){
 float a=pow(sat(.5+.5*v.y),3.);
 return vec3(.016,.041,.071)+vec3(.038,.215,.23)*a;
}
`
const surf=common+`
void main(){
 #include <clipping_planes_fragment>
 vec3 v=normalize(P-E),n=normalize(N);
 if(dot(n,v)>0.)n=-n;
 vec3 base=tone.rgb;float kind=tone.a;
 if(mode>1.5&&((P.y>-.72&&P.x< -13.)||(P.y>-6.2&&P.z>15.95)))discard;
 vec2 uv=abs(n.y)>.6?P.xz:abs(n.x)>.6?P.zy:P.xy;
 float h=hash(floor(uv*2.)),m=noise(uv*1.26),a=noise(uv*8.9);
 float grain=hash(floor(gl_FragCoord.xy));
 bool under=P.y<-.19;
 float dark=under?(-P.y-.19):0.;
 vec3 color=base;
 if(kind<.5){
   vec2 t=uv*2.;
   float grout=max(seam(t.x,.007),seam(t.y,.007));
   color*=.937+.062*h+.022*a-.38*grout;
   if(under&&abs(n.y)<.6){
     float tick=(1.-smoothstep(.072,.095,abs(fract(P.y+.19)-.5)))*(1.-step(.3,mod(uv.x+40.,4.)));
     color=mix(color,vec3(.13,.33,.36),tick);
     if(abs(P.y+12.19)<.18||abs(P.y+6.19)<.18||abs(P.y+18.19)<.18)color*=.42;
   }
 }else if(kind<1.5){
   vec2 grit=P.xy+P.z*vec2(.59,.41);
   color*=.69+.32*noise(grit*1.4)+.17*noise(grit*9.)+.13*noise(grit*40.);
   color*=1.-.41*smoothstep(.66,.95,noise(grit*3.7)*.69+noise(grit*33.)*.31);
   n=normalize(n+.073*vec3(noise(grit*8.),noise(grit.yx*2.15),noise(grit*.45)));
   color*=1.-.23*(1.-smoothstep(.018,.097,mod(P.y+24.22,1.56)));
 }
 float d=length(P-E);
\x20
 float sky=sat(.48+.52*dot(n,normalize(vec3(-.4,.86,.32))));
 if(under){
   float k=exp(-dark*.081);
   vec3 mist=waterMist(v);
   float glimmer=glaze(P.xz*.56+P.y*.26);
   vec3 dir=normalize(vec3(-.34,1.,-.3));
   float dif=sat(dot(n,dir));
   float focused=sat(dot(n,normalize(vec3(3.8,-1.4,10.)-P)));
   float spot=exp(-sq((P.x+1.8)*.1)-sq((P.z+3.)*.092)-sq((P.y+6.)*.096));
   float tilt=P.x-.23*P.y;
   float stripe=.48+.52*noise(vec2(tilt*.5,P.z*.21+phase*.065));
   vec3 bed=vec3(.033,.115,.134)*(.08+.62*k);
   vec3 ambience=(.12+.85*dif)*k*(.67+.34*stripe)*vec3(.35,.71,.77);
   vec3 beam=power*(.073+.94*focused)*spot*vec3(.91,1.01,.98);
   beam*=.47+.53*smoothstep(-12.,-4.,P.y);
   color=color*(ambience+beam)*(.87+.48*glimmer*k)+bed;
   if(kind>1.5&&kind<2.5)color+=vec3(.19,.38,.43)*pow(sat(dot(reflect(v,n),dir)),17.);
   if(kind>2.5)color=base*(.16+1.04*power)*(.88-.64*smoothstep(7.,20.,dark));
   if(kind>3.5)color=base*(.52+.32*power);
   if(mode>.5&&mode<1.5){
      float travel=E.y<-.19?d:min(d,d*dark/max(E.y-P.y,.1));
      float glow=pow(sat(dot(v,normalize(vec3(-.32,.74,-.35)))),4.);
      mist+=vec3(.035,.19,.195)*glow*(.25+stripe);
      color=mix(mist,color,exp(-travel*(.059-.021*power)));
      if(E.y<-.19){
        vec3 ray=P-E;
        float u=E.x+.412*E.y+((2.-E.z)/(ray.z-.0001))*(ray.x+.412*ray.y);
        float beam=exp(-sq((u+3.)*.24))*(.15+.85*noise(vec2(u*.722+phase*.061,1.17)));
        color+=vec3(.085,.163,.19)*beam*sat(-ray.z*.12)*sat(v.y+.56)*(.45+.55*power);
      }
      color*=1.-.49*smoothstep(12.,25.,dark);
   }else color=mix(color,color*1.23+vec3(.028,.071,.09),.75);
 }else{
   color*=.75+.35*sky;
   if(mode>.5&&mode<1.5){
     float range=length(vec2(P.x*.07,P.z*.053));
     float glow=exp(-sq((P.y-5.3)*.31)-sq((P.z+18.6)*.4));
     float fall=.225+.56*glow+.39*sky;
     float stain=1.225+.085*noise(uv*vec2(.52,2.8))+.008*grain;
     if(abs(n.y)<.5&&kind<2.5&&P.y<stain){
       float tint=exp((P.y-stain)*5.5);
       color=mix(color,color*vec3(.36,.56,.45),.4+.6*tint);
     }
     fall*=.88+.12*cos(P.z*.95+.22);
     fall+=.15*pow(sat(dot(n,normalize(vec3(.02,.4,-1.)))),4.);
     float rim=exp(-abs(P.y-.4)*1.25);
     color=color*vec3(.81,.96,.99)*fall*(1.-.26*range)+vec3(.045,.13,.14)*rim;
     color*=.89+.08*m+.04*a;
     if(kind>1.5&&kind<2.5)color+=vec3(.49,.55,.59)*pow(sat(dot(reflect(v,n),normalize(vec3(0.,.5,-1.)))),7.);
     if(kind>2.5)color=base*(.88+.12*sat(P.y*.23));
     else if(P.y>.1)color+=vec3(.11,.194,.217)*glow*.67;
     if(kind>4.5)color=mix(base*1.53,vec3(.042,.094,.095),power);
     if(E.y<-.19){
       float travel=d*min(1.,(-.19-E.y)/(P.y-E.y));
       color=mix(waterMist(v),color*vec3(.55,.95,1.),exp(-travel*.072));
     }else color=mix(color,vec3(.64,.79,.81),1.-exp(-d*.008));
   }else if(kind>2.5)color=base;
 }
 color+=(grain-.5)*.016;
 gl_FragColor=vec4(color,1.);
}`
const ripple=common+`
void main(){
 #include <clipping_planes_fragment>
 vec3 I=normalize(P-E);
 vec2 uv=P.xz;
 float t=phase*.34;
 vec2 wr=vec2(noise(uv*1.31+t),noise(uv.yx*1.91-t))-.5;
 vec2 r=vec2(noise(uv*.55+wr+t*.54),noise(uv.yx*.46-wr-t*.94))-.5;
 vec3 normal=normalize(vec3(r.x*.17+wr.x*.05,1.,r.y*.18+wr.y*.055));
 vec3 R=reflect(I,normal);
 bool above=E.y>-.19;
 float F=pow(1.-sat(abs(dot(I,normal))),4.);
 // Intersect reflected rays with the hall bounds, then reuse the
 // clerestory spacing, sill height and mullion intervals from atmosphere.
 vec2 dist=(vec2(16.2,19.42)-sign(R.xz)*P.xz)/max(abs(R.xz),vec2(.0001));
 vec3 wall=P+R*min(dist.x,dist.y);
 float bay=clamp(floor(wall.x/6.36+.5),-2.,2.);
 float w=bay==0.?3.36:2.74,h=bay==0.?4.57:3.59;
 vec2 arch=wall.xy-vec2(bay*6.36,1.36);
 float spread=clamp(length(fwidth(wall.xy))*.44,.15,1.45);
 float win=1.-smoothstep(w-spread,w+spread,length(vec2(arch.x,max(0.,arch.y-h))));
 float rib=1.-max(seam(arch.x*4./w,.04),seam(arch.y*6./(h+w),.032));
 float halo=exp(-sq(wall.x*.107)-sq((wall.y-4.)*.2));
 float daylight=(1.-smoothstep(-19.42,-19.05,wall.z))*smoothstep(-spread,spread,arch.y);
 vec3 reflection=vec3(.1,.25,.28)+vec3(.23,.39,.44)*halo+vec3(.52,.57,.57)*win*daylight*(.3+.7*rib);
 float glint=glaze(uv*1.12);
 float strength=.263+.66*F;
 float glimmer=pow(sat(dot(R,normalize(vec3(.1,.124,-1.)))),80.);
 reflection+=vec3(.14,.2,.22)*glimmer;
 if(!above){
   reflection=vec3(.19,.59,.65)+vec3(.25,.32,.33)*r.x;
   strength=.77+.1*glint;
 }else{
   reflection+=vec3(.11,.19,.19)*glint*.34;
   reflection*=.87+.12*wr.x;
 }
 if(mode<.5||mode>1.5){
   reflection=vec3(.16,.56,.61)+(.09*glint+.1*r.y);
   strength=mode<.5?.47:.21;
 }
 gl_FragColor=vec4(reflection,strength);
}`


const V=T.Vector3,PI=Math.PI
const rock=0xd4d0b8,worn=0x918d78,shadow=0x2b3636
const metal=0x78918c,tile=0xdce2d7,teal=0x538887
function buildAssembly(root,material,builder,kind=0){
 const chunks=[]
 function mesh(g,c,k=kind){
   if(!g.attributes.normal)g.computeVertexNormals()
   const h=g.index?g.toNonIndexed():g
   h.deleteAttribute('uv')
   const color=new T.Color(c).convertLinearToSRGB()
   const tone=new Float32Array(h.attributes.position.count*4)
   for(let i=0;i<tone.length;i+=4){tone[i]=color.r;tone[i+1]=color.g;tone[i+2]=color.b;tone[i+3]=k}
   h.setAttribute('paint',new T.BufferAttribute(tone,4))
   chunks.push(h)
 }
 function box(x,y,z,w,h,l,c,k=kind,a=0){mesh(new T.BoxGeometry(w,h,l).rotateY(a).translate(x,y,z),c,k)}
 function orb(x,y,z,w,h,l,c,a=0,k=kind){mesh(new T.SphereGeometry(1,13,9).scale(w,h,l).rotateZ(a).translate(x,y,z),c,k)}
 function tube(points,r,c,k=kind,segments=10){
   const line=points.map(p=>new V(...p))
   mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line),segments,r,8,false),c,k)
 }
 const post=(a,b,r,c,k=kind,end=r,sides=10)=>{
   const from=new V(...a),to=new V(...b),delta=to.clone().sub(from)
   mesh(new T.CylinderGeometry(end,r,delta.length(),sides).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),delta.normalize())).translate(...from.lerp(to,.5).toArray()),c,k)
 }
 function grid(nx,ny,fn,c,k=kind,flat=false){
   const pos=[],idx=[]
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
     pos.push(...fn(i/nx,j/ny))
     if(i&&j){
       const a=j*(nx+1)+i,l=a-1,m=a-nx-1,n=m-1
       idx.push(n,m,a,n,a,l)
     }
   }
   const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
   mesh(flat?g.toNonIndexed():g,c,k)
 }
 builder({mesh,post,orb,box,tube,grid})
 const merged=mergeGeometries(chunks)
 const m=new T.Mesh(merged,material);root.add(m)
 return m
}
function fragments({orb,box,tube,post,mesh,grid}){
 // The head and the broken hand are separate pieces of an oversized
 // effigy. Nothing anatomical continues beneath the fracture plane.
 const fracture=(x,z)=>.19*Math.sin(x*5+z*.9)+.13*Math.sin(x*7.1+z*3.3)
 const f=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.176,.23,-.155,'YXZ')).setPosition(-2.5,-6.32,-4.25)
 const point=(x,y,z)=>new V(x,y,z).applyMatrix4(f).toArray()
 const patch=(nx,ny,fn,c=rock,flat=false)=>grid(nx,ny,(u,v)=>point(...fn(u,v)),c,1,flat)
 const lip=(pts,r,c)=>tube(pts.map(p=>point(...p)),r,c)
 const bulb=(x,y,z,w,h,l,c,a=0)=>mesh(new T.SphereGeometry(1,21,15).scale(w,h,l).rotateZ(a).translate(x,y,z).applyMatrix4(f),c)
 function tri(t){return Math.max(0,1-Math.abs(t))}
 // Cross-sections run from the damaged jaw to the sheared crown.
 const prof=[[-4.38,.85,1.45,.75],[-4.05,1.62,2.32,.5],[-3.4,2.15,2.66,.28],[-2.4,2.73,2.8,.11],[-1.6,2.98,2.96,.1],[-.81,3.3,3.13,.05],[0,3.51,3.35,0],[.65,3.55,3.23,0],[1.12,3.51,3.18,0],[1.6,3.46,3.36,0],[2.12,3.4,3.38,0],[3.48,3.18,3.22,-.21],[4.58,2.74,2.82,-.35],[4.86,.65,1.3,-.67]]
 const face=(u,v)=>{
   const q=v*(prof.length-1),i=Math.min(prof.length-2,Math.floor(q)),a=u*2*PI-PI
   let [y,w,d,c]=prof[i].map((n,j)=>n+(prof[i+1][j]-n)*(q-i))
   let x=w*Math.sin(a),z=d*Math.cos(a)+c
   const front=Math.max(0,Math.cos(a))
   z+=front*(.48*tri((y+.24)/1.4)*tri((Math.abs(x)-1.65)/1.7)-.47*tri((y-.82)/.85)*tri((Math.abs(x)-1.38)/1.44)+.24*tri((y+2.35)/1.35)*tri(x/1.8))
   const cut=3.44+.9*Math.cos(a-.31)+.53*Math.cos(2*a)+fracture(x,z)-2.1*tri((a+.66)/.53)
   if(y>cut){x*=.91;z*=.91;y=cut+.02*(v-.95)}
   return [x,y,z]
 }
 patch(58,33,face)
 patch(58,4,(u,v)=>{const [x,y,z]=face(u,1);return [x*v,2.61+(y-2.61)*v+fracture(x*v,z*v),z*v]},worn,true)
 for(const s of [-1,1]){
   // Recessed stone eyes with uncarved irises. One brow has split away.
   bulb(s*1.35,.76,2.85,1.15,.601,.34,worn,.07*s)
   bulb(s*1.36,.69,3.01,.96,.433,.36,rock,.031*s)
   lip([[s*.43,.66,3.41],[s*.97,.992,3.51],[s*1.66,1.064,3.28],[s*2.43,.71,2.64]],.132,rock)
   lip([[s*.43,.62,3.38],[s*1.14,.926,3.39],[s*1.76,.862,3.19],[s*2.41,.65,2.61]],.067,shadow)
   lip([[s*.55,.56,3.39],[s*1.16,.321,3.34],[s*1.69,.314,3.13],[s*2.36,.638,2.64]],.082,rock)
   lip([[s*.1,1.19,3.18],[s*.82,1.59,3.23],[s*1.73,1.63,2.89],[s*2.76,1.3,2.14]],.29,rock)
   bulb(s*3.37,.01,-.01,.56,1.03,.5,rock,-s*.18)
   bulb(s*3.52,.03,.32,.32,.64,.29,worn,-s*.18)
   bulb(s*.405,-1.24,3.103,.41,.293,.31,rock,s*.14)
   bulb(s*.387,-1.392,3.27,.195,.094,.179,shadow)
   bulb(s*.16,-1.77,3.09,.163,.427,.188,rock,s*.15)
   bulb(s*.51,-2.171,3.05,.713,.164,.265,rock,-s*.088)
   lip([[s*1.22,-2.259,2.856],[s*.72,-2.277,3.17],[s*.33,-2.296,3.22],[0,-2.362,3.27]],.073,shadow)
 }
 bulb(0,-2.565,3.03,1,.252,.375,rock)
 bulb(.03,-3.27,2.52,1.21,.721,.358,rock)
 // A fractured bridge and alternating fractures across the forehead.
 patch(14,12,(u,v)=>{
   const a=(u-.5)*PI,x=(.373+.17*v)*Math.sin(a)
   return [x,1.49-2.91*v+v**6*(.19+fracture(x,v)*.59),2.861+.23*(1-v)+(.33+.69*v)*Math.cos(a)]
 },rock,true)
 bulb(0,-1.18,3.29,.398,.291,.487,rock)
 lip([[-1.98,3.1,2.47],[-1.08,2.54,3.17],[-1.211,2.24,3.14],[-.78,1.57,3.49],[-1.32,1.15,3.32]],.038,shadow)
 lip([[-1.21,2.28,3.14],[-1.68,2.14,2.96],[-1.92,1.88,2.87]],.025,shadow)
 lip([[1.4,.12,3.32],[1.66,-.26,3.21],[1.45,-.42,3.29],[1.54,-.72,3.22],[1,-1.62,2.94]],.058,worn)
 for(let i=-9;i<=9;i++){
   const a=i*.313
   if(a<-.2&&a>-1.1)continue
   const x=Math.sin(a)*3.29,z=Math.cos(a)*3.18
   const y=2.96+.37*Math.sin(a*5.4)+.31*Math.sin(i*4.54)
   bulb(x,y,z,.72,.86,.482,rock,a)
   lip([[x*.89,y+.49,z*.82],[x+.29,y+.11,z+.14],[x+.04,y-.54,z+.27],[x-.32,y-.19,z+.27]],.195,rock)
 }
 // Broken, encrusted support. Thin ribs give the sculpture a readable
 // fluted profile beneath the almost featureless drop.
 for(let i=0;i<19;i++){
   const a=2*PI*i/19,w=2.97+.19*Math.sin(i*21.8)
   post([-2.52+w*Math.cos(a),-24.2,-5.08+w*Math.sin(a)],[-2.54+2.4*Math.cos(a),-9.88+fracture(i,3),-5.15+2.27*Math.sin(a)],.49,rock,1,.412,9)
 }
 post([-2.53,-24,-5.13],[-2.53,-8.52,-5.13],2.71,worn,1,2.36,25)
 for(let i=0;i<4;i++)post([-2.52,-24.24+i*.46,-5.2],[-2.52,-23.8+i*.46,-5.2],5-i*.345,rock,1,5-i*.345,12)
 // Chipped armature, tapered joints, one surviving pair of fingers
 // just above the water. The knuckle holds a faded lane marker.
 const hand=[[4.01,-17.3,-4.7],[4.4,-12.7,-3.65],[5.73,-6.55,-1.1],[5.49,-4.14,-.94]]
 for(let i=0;i<3;i++)post(hand[i],hand[i+1],[2.41,2.26,1.55][i],rock,1,[2.26,1.55,1.67][i],17)
 post([3,-24,-5.3],[4.01,-17.18,-4.7],3.11,rock,1,2.41,16)
 for(let i=0;i<3;i++)post([3,-24.24+i*.48,-5.3],[3,-23.755+i*.48,-5.3],4-i*.37,rock,1,4-i*.37,12)
 orb(4.01,-17.3,-4.7,2.43,1.78,2.41,rock)
 orb(4.4,-12.7,-3.65,2.26,1.57,2.26,rock)
 orb(5.73,-6.55,-1.1,1.57,1.16,1.62,rock)
 orb(5.56,-5.03,-.83,1.97,2.09,1.17,rock,-.2)
 const fingers=[
   [[4.14,-5.14,-.53],[3.29,-4.313,.91],[2.86,-3.872,1.777],[3.15,-3.56,2.33]],
   [[4.29,-4.24,-.46],[3.94,-2.2,.46],[3.98,-.46,1.21],[4.31,.324,1.88]],
   [[5.26,-4.1,-.67],[5.1,-1.89,-.14],[5.47,-.18,.57],[6.154,.64,1.38]],
   [[6.24,-4.26,-.9],[6.58,-2.19,-.68],[6.86,-1.76,-.43]],
   [[7.02,-4.6,-1.09],[7.63,-3.29,-.98]]
 ]
 for(const [i,digits] of fingers.entries())for(let j=1;j<digits.length;j++){
   const r=.685-.084*j-(i*.018)
   post(digits[j-1],digits[j],r,rock,1,r-.076)
   if(j<digits.length-1||i<3)orb(...digits[j],r-.06,r-.042,r-.076,rock)
 }
 for(let i=0;i<36;i++){
    const a=i*2.41,r=4.4+Math.sin(i*23.13)*2.2
    mesh(new T.DodecahedronGeometry(.19+.073*(i%8)).scale(1,.53,1.29).rotateY(i).translate(1.64+Math.sin(a)*r,bottom+.2,-3.45+Math.cos(a)*r),rock)
 }
}


function atmosphere({box,post,orb,grid}){
 // Stand the clerestory and the curved lining behind the pool-edge deck.
 box(0,11.35,0,33,.36,39.6,0xa7b7b4)
 box(-8.4,5.68,19.65,16.2,11.35,.29,tile)
 box(9.3,5.68,19.65,14.4,11.35,.29,tile)
 box(.9,6.87,19.65,2.4,8.94,.29,tile)
 for(const s of [-1,1]){
   box(s*16.36,5.68,0,.22,11.35,39.6,tile)
   box(s*13.35,8.92,0,6.02,.68,39.21,0xc8cec9)
   box(s*10.48,8.55,0,.28,.18,39.11,teal)
   for(let i=0;i<6;i++){
      const z=16.5-i*6.6
      box(s*16.13,4.4,z,.114,8.8,6.49,0x98b5ad)
      box(s*16.04,3.66,z,.17,6.7,4.74,0x3a5357)
      box(s*16.02,3.87,z,.27,6.19,4.4,0x1d353c)
      for(let j=-2;j<=2;j++)box(s*15.83,3.75,z+j*.865,.083,6.52,.05,teal)
      box(s*15.69,4.25,z,.046,.16,4.48,0xd8fff7,3)
      const pillar=Math.max(-19.12,z-3.24)
      box(s*15.61,2.87,pillar,1.2,5.74,1.1,tile)
      box(s*15.61,.455,pillar,1.36,.91,1.3,teal)
      box(s*15.61,5.81,pillar,1.34,.28,1.29,tile)
      box(s*15.61,6.57,pillar,1.43,1.33,1.31,tile)
      grid(23,1,(u,v)=>{
        const a=PI*u,r=2.72
        return [s*15.12,5.48+Math.sin(a)*r+v*(3.18-r*Math.sin(a)),z+r*Math.cos(a)]
      },tile)
      box(s*15.1,8.31,z,.19,.39,6.57,0xc8d3ce)
   }
 }
 for(let i=-2;i<=2;i++){
   const x=i*6.36,w=i===0?3.36:2.74,h=i===0?4.57:3.59
   box(x,5.65,-19.67,w*2+.862,11.3,.21,tile)
   box(x,h*.5+1.36,-19.48,w*2,h, .084,0xd7fbff,3)
   grid(30,1,(u,v)=>[x+w*Math.cos(u*PI),h+1.36+v*w*Math.sin(u*PI),-19.42],0xd7fbff,3)
   for(let j=-4;j<=4;j++){
     const a=j*w/4,l=h+Math.sqrt(w*w-a*a)
     box(x+a,l/2+1.36,-19.33,.103,l,.15,metal,2)
   }
   for(let j=0;j<=5;j++){
     const z=j*(h+w)/6
     const size=Math.sqrt(w*w-(Math.max(z-h,0)**2))
     box(x,1.36+z,-19.32,size*2,.098,.114,metal,2)
   }
   for(let j=0;j<16;j++){
     const point=k=>[x+(w+.09)*Math.cos(PI*k/16),h+1.36+Math.sin(PI*k/16)*(w+.09),-19.36]
     post(point(j),point(j+1),.136,metal,2)
   }
   for(const s of [-1,1])box(x+s*(w+.08),.5*h+1.36,-19.36,.18,h,.26,metal,2)
   box(x,1.28,-19.37,2*w+.52,.16,.51,0xb2d1c5)
 }
 // The high-water line on the ceramic lining crosses the mouth of the
 // hall. A recessed ceramic "08" is legible above the middle arch.
 const plaque=0x183d42
 box(0,10.01,-19.46,2.94,1.44,.116,0xaebcb9)
 for(const [x,h] of [[.58,false],[-.58,true]]){
   for(const s of [-1,1]){
     box(x+s*.351,10.01,-19.389,.117,1.04,.046,plaque)
     box(x,10.01+s*.53,-19.39,.706,.121,.04,plaque)
   }
   if(h)box(x,10.01,-19.39,.716,.102,.04,plaque)
 }
 for(let i=-3;i<=3;i++){
   const z=i*6.32
   box(0,10.79,z,32.85,.89,.46,0xb4c0be)
   if(i===3)continue
   for(const s of [-1,1]){
     box(s*7,11.08,z+2.67,2.91,.18,4.41,0xdffcff,3)
     for(let j=-1;j<=1;j++)box(s*7,10.98,z+2.67+j*1.11,3.01,.056,.14,teal)
   }
 }
}
function deck({post,box,orb,tube}){
 for(const s of [-1,1]){
   box(0,-.29,s*18.05,33,.58,3.49,tile)
   box(s*14.75,-.29,0,3.49,.58,32.6,tile)
   box(0,-.62,s*18.05,33,.12,3.49,metal,2)
   box(s*14.75,-.62,0,3.49,.12,32.6,metal,2)
   box(0,.035,s*16.41,26.4,.067,.23,0xf1edd9)
   box(s*13.11,.035,0,.23,.067,32.59,0xf1edd9)
   box(0,.012,s*16.75,26.76,.018,.12,teal)
   box(s*13.46,.012,0,.12,.018,33.48,teal)
   for(let i=-6;i<=6;i++)box(i*1.96,.081,s*16.42,.087,.018,.18,s===-1?teal:0xb47734)
   for(let j=-7;j<=7;j++)box(s*13.1,.081,j*2,.16,.018,.098,teal)
 }
 // A stainless ladder and carried depth scale. The lower run ends in water.
 for(const [x,s] of [[-2.49,1],[8.6,-1]])for(const a of [-1,1]){
   const q=x+a*.39
   tube([[q,0,17.19*s],[q,.89,17.19*s],[q,.96,16.55*s],[q,.64,16.04*s],[q,-.43,16.04*s]],.041,metal,2,26)
   post([q,0,17.19*s],[q,.065,17.19*s],.102,metal,2)
   post([q,-.42,16.04*s],[q,-5.91,16.04*s],.04,metal,2)
   if(a===-1)for(let j=1;j<18;j++)
     box(x,-.32*j,16.04*s,.83,.08,.144,metal,2)
 }
 // The abandoned lane rope has no anchor on the opposite deck.
 const knots=[[12.98,.03,10.3],[11.86,-.19,9.8],[8.13,-.162,7.62],[5.73,-.16,4.44],[5.08,-.14,2.37],[5.46,-.09,.69],[4.96,-.37,.14],[4.73,-1.78,-.32],[4.63,-2.7,-1.59]]
 tube(knots,.037,0xbc7833,1,52)
 const line=new T.CatmullRomCurve3(knots.map(p=>new V(...p)))
 for(let j=0;j<36;j++){
   const t=.061+j*.0196
   post(line.getPointAt(t).toArray(),line.getPointAt(t+.0148).toArray(),.106,Math.floor(j/3)%2?0xede4cd:0xdd6927,2)
 }
 post([12.95,0,10.3],[12.95,.141,10.3],.16,metal,2)
}
function depthGauge({box,post}){
 // An oversized ceramic staff gauge, 20 cm ticks grouped by metre.
 // The oxidised band is visibly higher than the current deck.
 const x=12.65,z=-2.28
 const white=0xdbedde,dark=0x214a4b
 box(x,-11.12,z,.106,26.12,1.17,dark,4)
 box(x-.066,-11.12,z,.028,26.08,1.06,white,4)
 for(let i=-1;i<=24;i++){
    const y=level-i
    if(i%3===0&&i>0)box(x+.187,y+.1,z,.35,.17,.57,metal,2)
    box(x-.09,y+.04,z,.024,.084,1.10,dark,4)
    if(i<24)for(let j=1;j<5;j++){
      const l=j%2?.17:.32
      box(x-.09,y-.2*j,z+.526-l/2,.024,.049,l,dark,4)
    }
    if(i%6===0&&i>0){
      for(let j=0;j<2;j++){
        const digit=j?i%10:Math.floor(i/10),p=z+.071-j*.36
        const parts=['012456','25','02346','','1235','','013456','','0123456'][digit]
        for(const index of parts){
          const n=+index,k=n===0||n===3||n===6
          box(x-.088,y+.52+(k?.28-n*.093333:n<3?.14:-.14),p+(k?0:n===1||n===4?.1025:-.1025),.021,k?.055:.279,k?.254:.055,dark,4)
        }
      }
    }
 }
 box(x-.097,1.27,z,.041,.075,1.15,0xb55926,4)
 box(x-.094,1.196,z,.038,.04,.945,0x9b552e,4)
 box(x-.10,level,z,.05,.088,1.15,0x138f9e,4)
 post([x+.048,1.61,z],[13.46,1.61,z],.074,metal,2)
 post([13.46,1.61,z],[13.46,.04,z],.074,metal,2)
}
function sides({box,post},near){
 const s=near?-1:1
 box(13.13*s,bottom/2,0,.26,-bottom,32.62,0x6eaaaa)
 box(0,bottom/2,-16.43*s,26.52,-bottom,.26,0x6eaaaa)
 for(let k=0;k<4;k++){
   const y=-.61-k*6
   box(s*12.98,y,0,.046,.092,32.47,0xe8ddd4)
   box(0,y,-s*16.28,26,.092,.046,0xe8ddd4)
   for(let i=-3;i<=3;i++){
     box(s*12.97,y,.01+4.16*i,.054,.24,.116,0xd8d3b4)
     box(i*3.56,y,-s*16.27,.14,.24,.051,0xd8d3b4)
   }
   for(let i=-2;i<=2;i++){
     const z=i*6,x=i*5.5
     post([s*12.94,y-1.78,z],[s*12.84,y-1.78,z],.283,metal,2)
     post([s*12.839,y-1.78,z],[s*12.81,y-1.78,z],.232,0x80ebdf,3)
     post([x,y-1.78,-s*16.22],[x,y-1.78,-s*16.13],.282,metal,2)
     post([x,y-1.78,-s*16.128],[x,y-1.78,-s*16.11],.233,0x80ebdf,3)
   }
 }
}
function particles(root){
 let seed=888
 const random=()=>((seed=(seed*16807)%2147483647)/2147483647)
 const g=new T.BufferGeometry(),pos=[]
 for(let i=0;i<1500;i++)pos.push((random()-.5)*25.5,-.35-random()*19,(random()-.5)*32.34)
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:controls,vertexShader:`
   uniform float phase;
   varying float opacity;
   void main(){
      vec3 p=position;
      p.x+=sin(phase*.11+p.z)*.205;
      p.y+=cos(p.z*5.+phase*.17)*.133;
      vec4 a=modelViewMatrix*vec4(p,1.);
      opacity=.54*exp(-abs(a.z)*.14);
      gl_Position=projectionMatrix*a;
      gl_PointSize=clamp(24./max(1.,-a.z),1.,6.);
   }`,fragmentShader:`
   varying float opacity;
   void main(){gl_FragColor=vec4(.75,.96,.99,opacity*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`})
 const debris=new T.Points(g,m);debris.renderOrder=3;root.add(debris)
 return debris
}
export function deepPool(body,r){
 const root=new T.Group()
 root.position.set(r.x,0,r.z)
 body.add(root)
 const solid=new T.ShaderMaterial({uniforms:controls,vertexShader:vertex,fragmentShader:surf,clipping:true,side:T.DoubleSide})
 const wet=new T.ShaderMaterial({uniforms:controls,vertexShader:vertex,fragmentShader:ripple,side:T.DoubleSide,clipping:true,depthWrite:false,transparent:true})
 wet.forceSinglePass=true
 buildAssembly(root,solid,b=>{deck(b);depthGauge(b)})
 buildAssembly(root,solid,b=>{sides(b,false);b.box(0,bottom-.18,0,26.49,.36,33.01,tile)})
 front=buildAssembly(root,solid,b=>sides(b,true))
 buildAssembly(root,solid,fragments,1)
 shell=buildAssembly(root,solid,atmosphere)
 // One tile course over the flooded wainscot is only a seam in work light.
 // Extinguishing the lamp lets the warm backlight trace the entire sill.
 seam=buildAssembly(root,solid,({box})=>{
    const x=15.66,z=-3.58,w=1.32
    box(x,1.21,z,.17,2.42,w+.19,metal,2)
    box(x-.106,1.19,z,.062,2.32,w,0x53928c)
    box(x-.151,1.26,z,.04,.064,w,0x765231)
    for(const sign of [-1,1])box(x-.169,1.22,z+sign*w*.5,.03,2.37,.028,0xffc580,5)
    box(x-.17,2.41,z,.03,.024,w+.02,0xffc580,5)
    box(x-.176,.048,z,.032,.075,w,0xffc580,5)
    box(x-.193,.99,z+.41,.125,.067,.29,0x956644,2)
    box(x-.156,1.79,z,.055,.29,.49,0x244744,2)
    for(let i=0;i<3;i++)box(x-.19,1.79,z+(i-1)*.104,.017,.13,.056,0xf1dfad,4)
 })
 const surface=buildAssembly(root,wet,({mesh})=>mesh(new T.PlaneGeometry(26,32.59).rotateX(-PI/2).translate(0,level,0),teal))
 surface.renderOrder=2
 shaft=particles(root)
 setDeepPool({})
}
