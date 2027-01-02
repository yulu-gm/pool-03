import { type Joinery, type V, TAU, k, cos, sin } from '../../../galleria/kit.ts'

// Turn all shoulders together along local +Z. The back is buried in a
// casting. At each change in diameter only the exposed annulus needs a
// face. Independent capped cylinders leave two overlapping discs there.
export function turned(g:Joinery,n:number,profile:number[][],dial?:number[]) {
  // A single printed annulus sits flush on its own shoulder. Project the
  // atlas in the plane of the dial so the type is upright on both arcs.
  const uv=(a:number,r:number)=>[
    dial![0]+(dial![2]-dial![0])*(.5+.5*r*cos(a)),
    dial![5]+(dial![1]-dial![5])*(.5-.5*r*sin(a))
  ]
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    const point=(j:number,t:number):V=>[profile[j][1]*Math.cos(t),profile[j][1]*Math.sin(t),profile[j][0]]
    for(let j=1;j<profile.length;j++){
      const [z,r,c,m]=profile[j], [start,base]=profile[j-1]
      const dz=z-start,dr=base-r,len=Math.hypot(dz,dr)
      const normal=(angle:number):V=>[Math.cos(angle)*dz/len,Math.sin(angle)*dz/len,dr/len]
      const A=normal(a),B=normal(b)
      const face=m===k.print && dial ?
        [...uv(a,1),...uv(b,1),...uv(b,r/base),...uv(a,r/base)] : undefined
      g.panel(point(j-1,a),point(j-1,b),point(j,b),point(j,a),c,m,[A,B,B,A],face)
    }
  }
}
