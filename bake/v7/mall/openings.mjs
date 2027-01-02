// Only substantial surfaces near K and L take part in transport across
// the joint. The neighbour's UV atlas and dynamic assemblies are private.
import { thresholds } from './thresholds.mjs'

export function openings(g, model, upstairs) {
  if (!upstairs) thresholds(g, model)
  const { geometry, upperGeometry, origin, seams, Joinery, k }=model
  const delta=origin.M1.map((v,i)=>(upstairs?1:-1)*(v-origin.M2[i]))
  const portals=seams.filter(q=>q.id==='K'||q.id==='L')
  const inside=(x,y,z,w=0,d=0)=>{
    if (!upstairs) {x+=delta[0];y+=delta[1];z+=delta[2]}
    return Math.abs(y-5.8)<5.25 && portals.some(p=>Math.hypot(
      Math.max(0,Math.abs(p.x-x)-w),Math.max(0,Math.abs(p.z-z)-d)) < 9.1)
  }
  const colour=(r,g,b)=>[r,g,b].reduce((n,c)=>256*n+Math.round(Math.pow(Math.min(1,c),1/2.2)*255),0)
  g.group(upstairs?'threshold:M1':'threshold:M2')
  g.density=1.65
  const temp=new Joinery((part,glass)=>{
    if(glass)return
    const {pos:v,material:m}=part
    for (let i=0;i<v.length;i+=12) {
      const j=i/3*4, kind=m[j+3]
      if ([k.contact,k.trace,k.ink,k.print,k.film,k.grille].includes(kind))continue
      const a=v.slice(i,i+3), b=v.slice(i+3,i+6), c=v.slice(i+6,i+9), d=v.slice(i+9,i+12)
      const u=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const t=Math.hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2])
      if(u*t<.037 || !inside((a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,
        Math.abs(a[0]-c[0])/2,Math.abs(a[2]-c[2])/2))continue
      const energy=Math.max(1,m[j],m[j+1],m[j+2])
      g.panel(a,b,c,d,colour(m[j]/energy,m[j+1]/energy,m[j+2]/energy),kind,undefined,undefined,energy)
    }
  })
  const count=g.lampData.length
  g.place(...delta,0,()=>{
    for (const _ of (upstairs?geometry:upperGeometry)(temp)) {}
    for(let j=0;j<temp.lampData.length;j+=8){
      const [x,y,z,r,R,G,B,type]=temp.lampData.slice(j,j+8)
      if(inside(x,y,z))g.lampData.push(...g.here(x,y,z),r,R,G,B,type)
    }
  })
  if(count===g.lampData.length)throw Error('K and L have no neighbouring light')
  g.group('end')
}
