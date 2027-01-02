import * as T from 'three'

// A single smooth receiver per large sculpture. Project the two wet-niche
// and roof-light lobes onto the carved normals, then attenuate them inside
// recesses. The shared bake supplies absolute energy and colour by location.
export function shade(g:T.BufferGeometry){
  if(g.attributes.color)return g
  const p=g.attributes.position,n=g.attributes.normal,count=p.count
  const colors=new Float32Array(3*count),hollow=new Float32Array(count)
  const ix=g.index?.array
  if(ix){
    // Concavity measured along actual mesh edges: positive slope means a
    // neighbouring section masks the horizon seen from the current normal.
    for(let k=0;k<ix.length;k++){
      const i=ix[k],j=ix[k%3===2?k-2:k+1]
      const x=p.getX(j)-p.getX(i),y=p.getY(j)-p.getY(i),z=p.getZ(j)-p.getZ(i)
      const slope=(n.getX(i)*x+n.getY(i)*y+n.getZ(i)*z)/Math.sqrt(x*x+y*y+z*z+.00001)
      if(slope>0)hollow[i]+=Math.min(.6,slope)
    }
  }
  for(let i=0;i<count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const a=n.getX(i),b=n.getY(i),c=n.getZ(i)
    // Main niche on the eastern wall and pale fill from the high roof.
    const dx=12.801-x,dy=-2.39-y,dz=6-z
    const norm=1/Math.sqrt(dx*dx+dy*dy+dz*dz)
    const lobe=Math.max(0,(dx*a+dy*b+dz*c)*norm)
    const sky=Math.max(0,b*.949+c*.173-a*.267)
    const counter=Math.max(0,-a*.834+b*.244-c*.494)
    const cavity=Math.exp(-.506*hollow[i])
    const patch=.041*Math.sin(3.55*z+7.39*x)*Math.cos(4.36*y)+.021*Math.sin(8.73*x-2.98*z+2.1*Math.sin(5.13*y+z))
    const pock=.5+.5*Math.sin(11.23*y+3.07*z)*Math.cos(12.719*x-15.927*y)
    const born=.5+.5*Math.sin(1.963*y+.822*z+3.336*x)*Math.cos(1.929*y-5.844*z)
    const scale=y> -3.91&&x>6.342&&z<.048?.802:1
    const salts=.881+.12*born+patch-.127*(pock**4)
    // Above the current waterline the old stone dries to pale chalk.
    // Dark biofilm marks the section that is alternately wet and dry.
    const h=y+.154+patch*.586
    const edge=y>-.66?Math.exp(-152*h*h)*(.5+.47*born):0
    const value=salts*cavity*scale*(.119+.729*lobe+.318*sky+.14*counter)
    colors[i*3]=Math.min(1,value*(.984-.614*edge))
    colors[i*3+1]=Math.min(1,value*(1-.523*edge))
    colors[i*3+2]=Math.min(1,value*(.966-.711*edge))
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.userData.lightFace=4
  return g
}
