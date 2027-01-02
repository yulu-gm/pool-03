import {type Joinery,type V,TAU} from '../../../../galleria/kit.ts'

// One flat stamping needs one light chart, including when its centre
// is cut out. Separate charts on the radial strips would sample past
// the edge and under the adjacent fasteners, producing false spokes.
export function stampedFace(g:Joinery,x:number,y:number,z:number,r:number,sides:number,
    colour:number,material:number,front=false,hole=0) {
  const point=(u:number,v:number):V=>front?[x+u,y+v,z]:[x+u,y,z-v]
  const rim=(j:number,radius:number):V=>{
    const a=TAU*(j%sides)/sides
    return point(radius*Math.sin(a),-radius*Math.cos(a))
  }
  const dynamic=g.dynamic
  g.panel(point(-r,-r),point(r,-r),point(r,r),point(-r,r),colour,material)
  const [u,v,,,right,top]=g.q.light.slice(-8)
  g.dynamic=true
  for(let i=0;i<sides;i+=hole?1:2){
    const corners=[rim(i,hole),rim(i,r),rim(i+1,r),hole?rim(i+1,hole):rim(i+2,r)]
    // Reuse the original quad for the first segment of the stamping.
    if(i)g.panel(corners[0],corners[1],corners[2],corners[3],colour,material)
    const q=g.q
    for(const [j,[a,b,c]] of corners.entries()){
      if(!i){
        const p=g.here(a,b,c)
        for(let k=0;k<3;k++)q.pos[q.pos.length-12+j*3+k]=p[k]
      }
      const t=q.light.length-8+j*2
      q.uv[t]=r+a-x
      q.uv[t+1]=front?r+b-y:r+z-c
      q.light[t]=u+(right-u)*q.uv[t]/(2*r)
      q.light[t+1]=v+(top-v)*q.uv[t+1]/(2*r)
    }
  }
  g.dynamic=dynamic
}
