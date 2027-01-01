import * as T from 'three'

// Metres. Cross sections follow the sweep of a sleeve or trouser leg.
// Bake every part into one indexed, vertex-coloured mesh, shared by copies.
let pattern
function tailor() {
  const p=[],c=[],ix=[],V=T.Vector3
  const orange=0xf36b14, amber=0xff8623, rust=0xc5440c, tape=0xffdfad
  const ink=0x1c242c, pants=0x314151, seam=0x202d38, boot=0x241e1b
  const skin=0xbf7955, face=0xd99366, hair=0x2c221f, silver=0xa7b6be
  function vertex(x,y,z,tint){
    const q=new T.Color(tint)
    c.push(q.r,q.g,q.b)
    return p.push(x,y,z)/3-1
  }
  function loft(profile,tint,n=10,sweep=false){
    const centers=profile.map(([x,y,z])=>new V(x,y,z))
    const start=p.length/3,last=profile.length-1
    profile.forEach((r,i)=>{
      const [x,y,z,rx,rz]=r, a=new V(1,0,0), b=new V(0,0,1)
      if(sweep){
        const dir=centers[Math.min(i+1,last)].clone().sub(centers[Math.max(0,i-1)]).normalize()
        b.crossVectors(a,dir).normalize()
        a.crossVectors(dir,b)
      }
      for(let j=0;j<n;j++){
        const angle=2*Math.PI*j/n
        const v=new V(x,y,z).addScaledVector(a,rx*Math.cos(angle)).addScaledVector(b,rz*Math.sin(angle))
        const id=vertex(v.x,v.y,v.z,r[5]??tint),next=id+(j===n-1?1-n:1)
        if(i)ix.push(id-n,id,next-n,next-n,id,next)
      }
    })
    for(const i of [0,last]){
      const [x,y,z]=profile[i],idx=vertex(x,y,z,profile[i][5]??tint)
      for(let j=0;j<n;j++){
        const a=start+i*n+j,b=start+i*n+(j+1)%n
        if(i)ix.push(idx,b,a)
        else ix.push(idx,a,b)
      }
    }
  }
  function round(x,y,z,w,h,d,tint,n=8){
    loft([[-1,.08],[-.74,.67],[0,1],[.74,.67],[1,.08]].map(([m,s])=>[x,y+h*m,z,w*s,d*s]),tint,n)
  }
  function block(x,y,z,w,h,d,tint,tilt=0){
    const g=new T.BoxGeometry(w,h,d)
    g.rotateX(tilt);g.translate(x,y,z)
    const start=p.length/3,points=g.getAttribute('position')
    for(let i=0;i<points.count;i++)vertex(points.getX(i),points.getY(i),points.getZ(i),tint)
    for(const i of g.index.array)ix.push(start+i)
    g.dispose()
  }
  for(const s of [-1,1]){
    const front=s===1,x=s*.099,knee=front?.16:-.082,z=front?.21:-.25
    const heel=front?0:.038, angle=front?0:.19
    block(x,.025+heel,z+.049,.104,.05,.24,boot,angle)
    block(x,.053+heel,z+.061,.109,.02,.219,0x624b39,angle)
    round(x,.071+heel*.55,z+.106,.055,.044,.086,0x45362e)
    loft([[x,.05+heel,z+.018,.054,.082],[x,.092+heel,z+.012,.056,.069],
      [x,.154+heel,z,.053,.061]],0x48392e)
    loft([[x,.125+heel,z,.061,.068,seam],[x,.163+heel,z,.068,.071],
      [x,.201+heel,z+(knee-z)*.16,.06,.06],[x,.336,z+(knee-z)*.62,.073,.077],
      [x,.457,knee-.02,.067,.076],[x,.501,knee,.073,.084],
      [x,.54,knee,.071,.08],[s*.083,.727,knee*.55,.087,.1],
      [s*.075,.88,0,.091,.115],[s*.075,.95,0,.088,.108]],pants)
    block(s*.16,.719,knee*.55,.038,.14,.108,seam)
    block(s*.166,.772,knee*.56,.039,.041,.12,0x455566)
  }
  round(0,.908,0,.166,.113,.127,pants)
  loft([[0,.894,0,.172,.133,seam],[0,.925,0,.181,.144,rust],
    [0,.953,0,.194,.15],[0,1.024,.004,.19,.148],[0,1.112,.012,.175,.141],
    [0,1.274,.023,.193,.154],[0,1.348,.029,.211,.143],
    [0,1.403,.036,.19,.119,amber],[0,1.451,.046,.104,.095]],orange,14)
  block(0,1.178,.168,.014,.456,.011,seam,.066)
  for(const s of [-1,1]){
    block(s*.095,1.044,.135,.093,.089,.019,rust)
    block(s*.095,1.074,.144,.104,.027,.023,amber)
    round(s*.133,1.373,.098,.032,.08,.041,ink)
  }
  // Field bag and shoulder yoke, visible from above.
  block(0,1.21,-.143,.25,.304,.118,seam,.075)
  block(0,1.179,-.207,.211,.157,.037,pants,.075)
  block(0,1.253,-.232,.19,.018,.008,silver,.075)
  block(.065,1.326,.168,.079,.039,.012,ink)
  block(.065,1.326,.176,.052,.011,.006,tape)
  // Free arm trails the forward leg. The right forearm cradles the camera.
  for(const s of [-1,1]){
    const held=s===-1
    const elbow=[s*.24,held?1.112:1.128,held?.083:-.066]
    const start=new V(...elbow),end=new V(held?-.206:.225,held?1.28:.884,held?.293:-.109)
    const ring=(f,r,col)=>[...start.clone().lerp(end,f).toArray(),r,r*1.07,col]
    loft([[s*.169,1.404,.033,.043,.053,amber],[s*.2,1.364,.031,.076,.087],
      [s*.217,1.283,held?.045:0,.076,.077],[s*.22,1.258,held?.049:-.01,.075,.077,tape],
      [s*.223,1.238,held?.055:-.017,.074,.078,tape],[s*.226,1.223,held?.06:-.024,.074,.076],
      [...elbow,.067,.069],ring(.29,.064,orange),ring(.72,.061,orange),
      ring(.86,.061,rust),ring(.89,.051,ink),ring(1,.046,ink)],orange,10,true)
  }
  round(.225,.823,-.102,.041,.081,.048,skin)
  round(.201,.84,-.062,.018,.042,.022,face)
  round(-.204,1.324,.328,.044,.064,.056,skin)
  // MiniDV with tape door, eyecup, lens barrel and wrist strap.
  block(-.152,1.372,.329,.115,.123,.191,ink)
  block(-.15,1.38,.325,.127,.093,.143,silver)
  block(-.15,1.427,.349,.067,.03,.092,pants)
  block(-.221,1.352,.332,.028,.034,.119,boot)
  block(-.145,1.395,.217,.058,.049,.052,seam)
  loft([[-.146,1.376,.401,.052,.052],[-.146,1.376,.454,.055,.055],
    [-.146,1.376,.46,.05,.05,silver],[-.146,1.376,.467,.039,.039,0x0d2635]],ink,12,true)
  // Short hair, ears, chin and nose give a silhouette without painted features.
  round(0,1.461,.055,.073,.096,.077,skin)
  loft([[0,1.405,.042,.115,.119],[0,1.471,.049,.116,.106],
    [0,1.489,.053,.107,.1,ink]],rust,12)
  loft([[0,1.496,.113,.041,.048],[0,1.529,.10,.073,.079],
    [0,1.603,.087,.086,.098],[0,1.669,.082,.084,.09],
    [0,1.712,.076,.06,.064]],face,12)
  for(const s of [-1,1])round(s*.082,1.589,.077,.013,.027,.019,skin)
  round(0,1.58,.18,.016,.024,.02,face)
  round(0,1.614,.027,.089,.095,.071,hair,12)
  loft([[0,1.629,.073,.088,.098],[0,1.653,.071,.093,.113],[0,1.672,.068,.094,.116],
    [.002,1.715,.066,.083,.098],[.004,1.742,.061,.052,.067],[.004,1.75,.064,.019,.026]],hair,12)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geometry.setIndex(ix)
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  // Set sole and crown to exact endpoints even after Float32 rounding.
  const pos=geometry.attributes.position
  const {min,max}=geometry.boundingBox
  for(let i=0;i<pos.count;i++)pos.setY(i,(pos.getY(i)-min.y)*1.75/(max.y-min.y))
  geometry.computeBoundingBox()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.84}))
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
export function createFigure(){
  pattern??=tailor()
  const figure=new T.Group()
  figure.name='Investigator · 1.75 m'
  figure.add(pattern.clone())
  return figure
}
