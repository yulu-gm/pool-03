import * as T from 'three'
import type { XYZ } from '../../shared/kit'

// V7H fragments() centre lines. The fourth and fifth digits have broken off.
// Every phalanx shares the same continuous stone surface as the palm.
export const fingers:XYZ[][]=[
  [[4.14,-5.14,-.53],[3.29,-4.313,.91],[2.86,-3.872,1.777],[3.15,-3.56,2.33]],
  [[4.29,-4.24,-.46],[3.94,-2.2,.46],[3.98,-.46,1.21],[4.31,.324,1.88]],
  [[5.26,-4.1,-.67],[5.1,-1.89,-.14],[5.47,-.18,.57],[6.154,.64,1.38]],
  [[6.24,-4.26,-.9],[6.58,-2.19,-.68],[6.86,-1.76,-.43]],
  [[7.02,-4.6,-1.09],[7.63,-3.29,-.98]]
]
const {sqrt,min,max,abs,sin,cos,exp}=Math
const g=(x:number)=>exp(-x*x)

// Surface nets on a graded lattice. Extra rows are concentrated at the
// fingertips. The armature below the wrist needs only a few sections.
export function hand(){
  const xs=Array.from({length:78},(_,i)=>-.46+i*.121)
  const ys=[...Array.from({length:32},(_,i)=>-24.5+i*.5),
    ...Array.from({length:89},(_,i)=>-8.63+i*.121)]
  const zs=Array.from({length:104},(_,i)=>-8.921+i*.121)
  const nx=xs.length,ny=ys.length,nz=zs.length,N=nx*ny
  const field=new Float32Array(N*nz).fill(.67)
  const range=(v:number[],a:number,b:number):[number,number]=>{
    let i=0,j=v.length-1
    while(i<j&&v[i]<a)i++
    while(j>i&&v[j]>b)j--
    return [i,j]
  }
  function blend(i:number,d:number,k:number){
    const a=field[i],t=max(0,k-abs(a-d))
    field[i]=min(a,d)-.25*t*t/k
  }
  function lobe(x:number,y:number,z:number,w:number,h:number,d:number,k:number){
    const [x0,x1]=range(xs,x-w-k-.22,x+w+k+.22)
    const [y0,y1]=range(ys,y-h-k-.22,y+h+k+.22)
    const [z0,z1]=range(zs,z-d-k-.22,z+d+k+.22)
    for(let l=z0;l<=z1;l++)for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const r=sqrt(((xs[i]-x)/w)**2+((ys[j]-y)/h)**2+((zs[l]-z)/d)**2)
      blend(i+nx*j+N*l,(r-1)*min(w,h,d),k)
    }
  }
  function finger(a:XYZ,b:XYZ,r:number,s:number,k:number,broken=false){
    const [x,y,z]=a,[u,v,t]=b
    const dx=u-x,dy=v-y,dz=t-z,dd=dx*dx+dy*dy+dz*dz
    const m=max(r,s)+k+.116
    const [x0,x1]=range(xs,min(x,u)-m,max(x,u)+m)
    const [y0,y1]=range(ys,min(y,v)-m,max(y,v)+m)
    const [z0,z1]=range(zs,min(z,t)-m,max(z,t)+m)
    for(let l=z0;l<=z1;l++)for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const qx=xs[i]-x,qy=ys[j]-y,qz=zs[l]-z
      const u0=(qx*dx+qy*dy+qz*dz)/dd
      const f=max(0,min(1,u0))
      const x1=qx-f*dx,y1=qy-f*dy,z1=qz-f*dz
      let d=sqrt(x1*x1+y1*y1+z1*z1)-(r+f*(s-r))
      if(broken){
        const cut=(u0-1)*sqrt(dd)+.037*sin(27*qx+8*qz)+.073*cos(17*qz-10*qy)
        d=max(d,cut)
      }
      blend(i+nx*j+N*l,d,k)
    }
  }
  // Weathered forearm and thenar/hypothenar eminences.
  finger([3,-24.3,-5.3],[4.01,-17.3,-4.7],3.07,2.41,.28)
  finger([4.01,-17.3,-4.7],[4.4,-12.7,-3.65],2.41,2.14,.29)
  finger([4.4,-12.7,-3.65],[5.73,-7.13,-1.17],2.14,1.365,.36)
  finger([5.73,-7.13,-1.17],[5.63,-5.24,-.83],1.365,1.322,.39)
  lobe(5.61,-4.474,-.864,1.952,1.917,1.044,.48)
  lobe(4.457,-4.785,-.147,1.018,1.225,.815,.345)
  lobe(6.65,-4.821,-.72,.832,1.165,.914,.318)
  // Flexor tendons continue over the wrist into the forearm.
  for(let i=0;i<3;i++)finger([4.628+i*.456,-5.238,.15-i*.062],
    [5.066+i*.334,-9.562,-.894],.254,.176,.257)

  const radii=[[.706,.512,.436,.347],[.645,.493,.414,.317],[.629,.483,.412,.315],[.617,.457,.416],[.566,.432]]
  for(const [i,a] of fingers.entries()){
    const r=radii[i]
    for(let j=1;j<a.length;j++){
      finger(a[j-1],a[j],r[j-1],r[j],j===1?.257:.112,i>=3&&j===a.length-1)
      if(j<a.length-1){
        const [x,y,z]=a[j]
        lobe(x,y,z-.041,r[j]*1.033,r[j]*.906,r[j]*1.021,.074)
      }
    }
  }

  const signs=[0,1,nx,nx+1,N,N+1,N+nx,N+nx+1]
  const edges=[0,1,2,3,4,5,6,7, 0,2,1,3,4,6,5,7, 0,4,1,5,2,6,3,7]
  const ids=new Int32Array(field.length).fill(-1)
  const pos:number[]=[],indices:number[]=[],cells:number[]=[]
  for(let l=0;l<nz-1;l++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const p=i+j*nx+l*N
    if(field[p]>.58||field[p]<-.58)continue
    const inside=field[p]<0
    let same=true
    for(let q=1;q<8;q++)if((field[p+signs[q]]<0)!==inside){same=false;break}
    if(same)continue
    let x=0,y=0,z=0,n=0
    for(let m=0;m<edges.length;m+=2){
      const a=edges[m],b=edges[m+1],ha=field[p+signs[a]],hb=field[p+signs[b]]
      if((ha<0)===(hb<0))continue
      const k=ha/(ha-hb)
      x+=(a&1)+(m<8?k:0)
      y+=((a>>1)&1)+(m>=8&&m<16?k:0)
      z+=((a>>2)&1)+(m>=16?k:0)
      n++
    }
    x=xs[i]+(xs[i+1]-xs[i])*x/n
    y=ys[j]+(ys[j+1]-ys[j])*y/n
    z=zs[l]+(zs[l+1]-zs[l])*z/n
    // Carved palmar lines and folds follow the real joint axes.
    if(y> -6.86&&z>-.59){
      if(y< -3.282&&x>3.75){
        const a=x-5.31
        z-=.082*g((y+4.192+.20*a-.12*a*a)/.077)*g(a/1.62)
        z-=.056*g((y+4.811-.18*a-.231*a*a)/.093)*g(a/1.45)
        z-=.057*g((x-4.458+.347*(y+4.56)**2)/.083)*g((y+4.651)/1.29)
      }
      for(const digit of fingers)for(let m=1;m<digit.length-1;m++){
        const a=digit[m]
        const u=x-a[0],v=y-a[1],w=z-a[2]
        if(u*u+v*v+w*w>.584||w<.09)continue
        const c=digit[m+1],d=digit[m-1]
        const f=(u*(c[0]-d[0])+v*(c[1]-d[1])+w*(c[2]-d[2]))
          /sqrt((c[0]-d[0])**2+(c[1]-d[1])**2+(c[2]-d[2])**2)
        z-=(.067*g((f+.07)/.066)+.034*g((f-.103)/.059))*min(1,w*4)
      }
    }
    // A shallow nail bed is cut into the dorsal end of each surviving digit.
    if(y> -1.54||x<3.814&&y> -4.607){
      for(let m=0;m<3;m++){
        const p=fingers[m],a=p.at(-1)!,c=p.at(-2)!
        const u=x-a[0],v=y-a[1],w=z-a[2]
        if(u*u+v*v+w*w>.752)continue
        const dx=a[0]-c[0],dy=a[1]-c[1],dz=a[2]-c[2]
        const d=sqrt(dx*dx+dy*dy),len=sqrt(d*d+dz*dz)
        const t=(u*dx+v*dy+w*dz)/len,b=(u*dy-v*dx)/d
        const dorsal=((u*dx+v*dy)*dz/d-w*d)/len
        if(dorsal<.154)continue
        const q=((t+.136)/.389)**4+(b/.261)**4
        const loss=.046*g((q-1)*1.33)+.017*g(q*.73)
        x-=loss*dx*dz/(d*len);y-=loss*dy*dz/(d*len);z+=loss*d/len
      }
    }
    // Spalling at the two amputated fingertips; slight erosion elsewhere.
    const rough=y> -3.81&&x>6.46&&z<.314?.033:.007
    pos.push(x+rough*sin(13*y+4*z),y+rough*cos(17*x+6*z),z+rough*sin(18*x-5*y))
    ids[p]=pos.length/3-1
    cells.push(p)
  }
  function link(i:number,axis:number,s:number,t:number){
    if((field[i]<0)===(field[i+axis]<0))return
    const a=ids[i],b=ids[i-s],c=ids[i-s-t],d=ids[i-t]
    if(a<0||b<0||c<0||d<0)return
    if(field[i]<0)indices.push(a,b,c,a,c,d)
    else indices.push(a,c,b,a,d,c)
  }
  for(const p of cells){
    link(p,1,nx,N)
    link(p,nx,N,1)
    link(p,N,1,nx)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
