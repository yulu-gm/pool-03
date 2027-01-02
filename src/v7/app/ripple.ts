import * as T from 'three'
import {nextFrame} from './resources'

// V6.3 waveField, re-sampled for a travelling five-metre patch. Only the
// two aquatic floors build one. Split the Fourier and lens passes so an
// approaching visitor can keep moving down the landing during generation.
export async function rippleField(low:boolean,yieldFrame=nextFrame){
  const n=low?128:256,mask=n-1,N=n*n
  const x=new Float32Array(N),z=new Float32Array(N),height=new Float32Array(N)
  const light=new Float32Array(N),s=new Float32Array(n),c=new Float32Array(n)
  let seed=77201,norm=0
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const tau=2*Math.PI,waves=low?57:107
  let begin=performance.now()
  for(let i=0;i<waves;i++){
    const theta=rnd()*tau,k=2+Math.pow(i/waves,1.4)*(low?17:24)
    const a=Math.round(k*Math.cos(theta)),b=Math.round(k*Math.sin(theta))
    const strength=(.36+.74*rnd())*Math.pow(5/k,.45),initial=rnd()*tau
    const left=a/k*strength,right=b/k*strength,h=strength/k
    norm+=strength*strength*.25
    for(let j=0;j<n;j++){
      const angle=tau*a*j/n+initial
      s[j]=Math.sin(angle);c[j]=Math.cos(angle)
    }
    for(let j=0;j<n;j++){
      const ang=tau*b*j/n,M=Math.cos(ang),P=Math.sin(ang)
      for(let u=0;u<n;u++){
        const index=j*n+u,v=c[u]*M-s[u]*P
        x[index]+=v*left;z[index]+=v*right
        height[index]+=(s[u]*M+c[u]*P)*h
      }
    }
    if(i%7===6&&performance.now()-begin>=4){await yieldFrame();begin=performance.now()}
  }
  const f=1/Math.sqrt(norm),dist=f*n*.0148
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
    const j=v*n+u,X=u-x[j]*dist,Y=v-z[j]*dist
    const x0=Math.floor(X),y0=Math.floor(Y),a=X-x0,b=Y-y0
    light[(y0&mask)*n+(x0&mask)]+=(1-a)*(1-b)
    light[(y0&mask)*n+((x0+1)&mask)]+=a*(1-b)
    light[((y0+1)&mask)*n+(x0&mask)]+=(1-a)*b
    light[((y0+1)&mask)*n+((x0+1)&mask)]+=a*b
  }
  const encode=new Uint8ClampedArray(N*4)
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
    const i=v*n+u
    let focus=.48*light[i]
    for(const d of [-1,1]){
      focus+=.13*(light[v*n+((u+d)&mask)]+light[((v+d)&mask)*n+u])
    }
    encode[i*4]=128+38*x[i]*f
    encode[i*4+1]=128+38*z[i]*f
    encode[i*4+2]=76*Math.sqrt(focus)
    encode[i*4+3]=128+146*height[i]*f
  }
  const tex=new T.DataTexture(new Uint8Array(encode.buffer),n,n)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.anisotropy=low?1:4;tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}

// Both refraction and the sun pattern on the tile use the Fourier slopes
// stored beside the focusing term. The two swells cross at 43 degrees.
export const waveOptics=/* glsl */`
vec3 waveLens(vec2 x,float t){
  vec4 a=texture2D(tFlow,x*.187+vec2(-.0123,.0178)*t);
  vec4 b=texture2D(tFlow,mat2(.222,.209,-.209,.222)*x+vec2(.0195,-.0131)*t+.021*a.xy);
  vec2 normal=2.42*(a.xy-.5)+1.63*(b.xy-.5);
  return vec3(normal,2.87*(a.b-.283)+1.44*(b.b-.283));
}
`
