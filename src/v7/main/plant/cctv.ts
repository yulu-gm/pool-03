// D stair camera, July 1998. A monochrome field renderer of its own lets the
// embedded recorder sample the action at 12 fps without a second WebGL scene
// or a live, remotely loaded floor. Units are metres, Y is up. The picture
// axis is -Z of L0. X=0, Z=0 is the centre of the common C/D landing.
export type V=[number,number,number]
export const W=384,H=288,counter=20
export const plus=([x,y,z]:V,[u,v,w]:V):V=>[x+u,y+v,z+w]
export const diff=([x,y,z]:V,[u,v,w]:V):V=>[x-u,y-v,z-w]
export const mul=([x,y,z]:V,t:number):V=>[x*t,y*t,z*t]
export const blend=(a:V,b:V,t:number)=>plus(a,mul(diff(b,a),t))
export const dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const norm=(a:V)=>mul(a,1/(Math.sqrt(dot(a,a))||1))
export const cross=([a,b,c]:V,[d,e,f]:V):V=>[b*f-c*e,c*d-a*f,a*e-b*d]
export const span=(a:number,t:number,b:number)=>Math.max(a,Math.min(b,t))
export const smooth=(t:number)=>{t=span(0,t,1);return t*t*(3-2*t)}
export type Project=(x:number,y:number,z:number)=>V
const xyz:Project=(x,y,z)=>[x,y,z]
const origin:V=[-.074,3.196,4.069],forwards=norm(diff([.038,.879,.233],origin))
const right=norm(cross(forwards,[0,1,0])),up=cross(right,forwards)
const sun=norm([-.236,1,.431])
const project=(v:V):V=>{
  const d=diff(v,origin),inv=1/dot(d,forwards)
  return [W*.5+dot(d,right)*inv*337,H*.5-dot(d,up)*inv*337,inv]
}
const screens=[
  [0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]
]

export function cctv(){
  const depth=new Float32Array(W*H),pixels=new Uint8Array(W*H)
  function triangle(a:V,b:V,c:V,value:number){
    const ax=a[0],ay=a[1],az=a[2],bx=b[0],by=b[1],bz=b[2],cx=c[0],cy=c[1],cz=c[2]
    if(az<=0||bz<=0||cz<=0)return
    const ax1=bx-ax,ay1=by-ay,ax2=cx-ax,ay2=cy-ay
    const den=ax1*ay2-ax2*ay1
    if(Math.abs(den)<.02)return
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),end=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
    if(top>bottom||left>end)return
    const dx1=ay2/den,dx2=-ay1/den,dy1=-ax2/den,dy2=ax1/den
    const depthA=bz-az,depthB=cz-az
    for(let y=top;y<=bottom;y++){
      let u=(left-ax)*dx1+(y-ay)*dy1,v=(left-ax)*dx2+(y-ay)*dy2
      for(let j=y*W+left,last=y*W+end;j<=last;j++,u+=dx1,v+=dx2){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue
        const z=az+u*depthA+v*depthB
        if(z<depth[j])continue
        if(value<0){pixels[j]=Math.round(pixels[j]*(1+value));continue}
        depth[j]=z;pixels[j]=value
      }
    }
  }
  function facet(a:V,b:V,c:V,d:V,value:number){
    const n=norm(cross(diff(b,a),diff(c,a))),eye=diff(origin,a)
    if(dot(n,eye)<0)return
    const shade=.49+.46*Math.max(0,dot(sun,n))+.099*n[1]+.10*Math.max(0,n[2])
    const lit=value<0?value:Math.round(span(7,value*shade,251))
    const A=project(a),B=project(b),C=project(c),D=project(d)
    triangle(A,B,C,lit);triangle(A,C,D,lit)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,level:number,f:Project=xyz){
    const p:V[]=[]
    for(let i=0;i<8;i++)p.push(f(x+w*((i&1)-.5),y+h*(((i>>1)&1)-.5),z+d*((i>>2)-.5)))
    for(const s of screens)facet(p[s[3]],p[s[2]],p[s[1]],p[s[0]],level)
  }
  function lathe(a:V,b:V,levels:number[][],shade:number,n=9,forward?:V){
    const z=norm(diff(b,a))
    const x=norm(cross(forward??(Math.abs(z[1])>.92?[0,0,1]:[0,1,0]),z)),y=cross(z,x)
    let last:V[]=[]
    for(const [t,u,v=u] of levels){
      const ring:V[]=[],center=blend(a,b,t)
      for(let i=0;i<n;i++){
        const phi=2*Math.PI*i/n
        ring.push(plus(center,plus(mul(x,u*Math.cos(phi)),mul(y,v*Math.sin(phi)))))
      }
      if(last.length)for(let i=0;i<n;i++){
        const j=(i+1)%n
        facet(last[i],last[j],ring[j],ring[i],shade)
      }
      last=ring
    }
  }
  function rod(a:V,b:V,r:number,shade:number,t=r,n=7){
    lathe(a,b,[[0,r],[1,t]],shade,n)
  }
  function ball(p:V,r:number,shade:number){
    lathe([p[0],p[1]-r,p[2]],[p[0],p[1]+r,p[2]],[[0,.002],[.25,r*.864],[.5,r],[.75,r*.864],[1,.002]],shade,8)
  }
  function shadow(x:number,z:number,rx:number,rz:number,power:number,y=0){
    const center=project([x,y+.001,z])
    for(let j=0;j<6;j++){
      let prev=project([x+(1+j*.235)*rx,y+.001,z])
      for(let i=1;i<=16;i++){
        const t=Math.PI*i/8,r=1+j*.235
        const cur=project([x+Math.cos(t)*rx*r,y+.001,z+Math.sin(t)*rz*r])
        triangle(center,prev,cur,-power*(.207-j*.034));prev=cur
      }
    }
  }
  function landing(open:boolean){
    depth.fill(0);pixels.fill(21)
    // Actual gate origin at 31.85, -0.35. The C/D fire doors are 3.10 m
    // apart. The rail returns change level at the foot of the D shutter.
    box(0,1.67,-1.054,6.82,3.90,.212,172)
    box(2.486,2.1,1.84,.15,5.41,6,146)
    box(0,-.422,2.49,6.15,.183,6.85,68)
    box(0,-.129,.0,1.38,.258,1.9,178)
    for(const side of [-1,1]){
      const x=side*1.55
      box(x,-.129,0,1.72,.258,1.9,173)
      for(const s of [-1,1]){
        const p=x+s*.414
        box(p,1.20,-.923,.819,2.38,.065,side<0?117:97)
        box(x+s*.84,1.214,-.888,.078,2.428,.11,68)
        box(p,1.732,-.886,.37,.576,.027,173)
        box(p,1.732,-.869,.324,.515,.014,57)
        box(p,1.848,-.856,.313,.038,.01,129)
        box(p,1.967,-.856,.312,.03,.01,146)
        box(p,.143,-.887,.731,.249,.031,85)
        box(p,1.06,-.876,.646,.087,.043,65)
        box(p,1.074,-.847,.632,.025,.019,157)
        box(p,2.267,-.856,.349,.12,.071,61)
        rod([p,2.31,-.824],[p+s*.22,2.4,-.7],.013,132)
      }
      box(x,2.418,-.897,1.729,.052,.077,70)
      box(x,2.595,-.924,.586,.228,.061,46)
      box(x,2.601,-.887,.413,.031,.009,167)
      for(const s of [-1,1])box(x+s*.823,1.789,-.841,.023,1.147,.021,167)
      shadow(x,-.899,1,.064,.66)
    }
    for(const s of [-1,1]){
      box(.62*s,.033,.875,.165,.066,.151,69)
      box(.62*s,.077,.913,.128,.052,.073,162)
      shadow(.62*s,.867,.136,.104,.718)
      rod([.62*s,0,.918],[.62*s,3.5,.918],.054,86)
      rod([.739*s,0,.884],[.739*s,1.026,.884],.022,66)
    }
    for(const y of [.506,1.026])rod([-.759,y,.884],[.759,y,.884],y>1?.031:.016,71)
    box(-1.55,-.129,2.57,1.72,.258,3.24,144)
    for(const s of [-1,1]){
      const x=-1.55+s*.792
      for(const z of [1.05,2.24,3.38])rod([x,0,z],[x,1.026,z],.022,77)
      for(const y of [.506,1.026])rod([x,y,.963],[x,y,3.99],y>1?.031:.016,75)
    }
    const riser=2.15/12,tread=3.7/12
    for(let j=0;j<10;j++){
      const z=.95+j*tread,y=(j+1)*riser
      box(1.55,y-.132,z+tread/2,1.72,.264,tread,132)
      box(1.55,y+.003,z+.037,1.48,.006,.064,47)
      box(1.55,y+.005,z+.007,1.478,.002,.007,186)
    }
    for(const side of [-1,1]){
      const x=1.55+side*.792
      for(const z of [1.1,2.33,3.58]){
        const y=(z-.95)*2.15/3.7
        rod([x,y,z],[x,y+1.026,z],.022,57)
      }
      for(const y of [.506,1.026])rod([x,y,.95],[x,y+1.672,3.83],y>1?.031:.016,61)
      box(1.55+side*.744,1.25,.922,.067,2.5,.183,112)
    }
    box(1.55,2.737,.922,1.582,.467,.379,89)
    for(let i=0;i<8;i++){
      const y=open?2.659:(i+.5)*.302,z=.92+(open?(i-3.5)*.041:0)
      box(1.55,y,z,1.415,.301,.025,135)
      for(const side of [-1,1])box(1.55,y+side*.061,z+.018,1.392,.021,.011,80)
    }
    // Fixture returns and the cable riser on the gate wall.
    for(const x of [-.32,.342])rod([x,.0,-.888],[x,3.91,-.888],.018,98)
    box(0,.105,-.937,1.326,.21,.027,82)
    for(const h of [.237,1.012,1.527,2.016])for(const x of [-.32,.342])box(x,h,-.886,.083,.037,.052,85)
    for(const y of [1.2,2.412]){
      box(.02,y,-.85,.419,.485,.188,123)
      box(.02,y+.095,-.746,.351,.129,.018,73)
      box(.02,y+.107,-.732,.275,.041,.01,185)
    }
    // Precast returns, anti-slip edge and the narrow shadow of the closed
    // fire curtain. These belong to the static pass, including its depth.
    for(const z of [-.479,.12,.719])box(.0,.001,z,4.819,.002,.012,129)
    for(let j=-4;j<=4;j++)box(j*.6,.0013,0,.012,.002,1.899,138)
    for(let i=0;i<6;i++)box(-1.55,.001,1.325+i*.536,1.716,.002,.011,116)
    for(const s of [-1,1]){
      box(2.401*s,.097,.631,.026,.194,2.969,65)
      box(1.544*s,.003,.844,1.572,.005,.087,116)
      shadow(2.329*s,.006,.094,1.064,.694)
    }
    if(!open)shadow(1.55,.808,.693,.113,.772)
    // Light pools and the gate camera's fixed pattern.
    let seed=382
    for(let j=0;j<W*H;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const u=j%W/W,v=Math.floor(j/W)/H
      const a=(u-.239)**2+(v-.24)**2,b=(u-.814)**2+(v-.29)**2
      const light=.752+.307/(1+5.21*a)+.241/(1+4.8*b)-.152*v
      const noise=(seed/4294967296-.5)*13
      pixels[j]=span(9,pixels[j]*light+noise,241)
    }
    return {depth:depth.slice(),pixels:pixels.slice(0,W*H)}
  }
  function begin(base:ReturnType<typeof landing>){depth.set(base.depth);pixels.set(base.pixels)}
  return {pixels,box,rod,lathe,ball,shadow,landing,begin}
}
export type Camera=ReturnType<typeof cctv>
