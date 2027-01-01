// Closed building coordinates, metres. Each polyline lies on the finished
// walking surface. The two pairs of escalators are already modelled inside
// the floor groups (mall.js); the escape stairs use the same path as the
// camera tour. The two runs of a return stair share a real landing.
const upper=-5.85, ground=-11.65, basement=-16.20
const width=2.20,half=width/2
const concrete=0xf1f0ec,rim=0x9aacae,bronze=0xc39568,steel=0x4a6667
const pair=[-1,1]
export function safeWalk(b,path){
  const posts=new Set()
  function rail(x,y,z,u,v,w){
    const n=Math.max(1,Math.ceil(Math.hypot(u-x,w-z)/1.32))
    for(let k=0;k<=n;k++){
      const t=k/n
      const point=[x+t*(u-x),y+t*(v-y)+.455,z+t*(w-z)]
      const key=point.map(v=>v.toFixed(4)).join(',')
      if(!posts.has(key))b.box(...point,.065,1.2,.065,steel)
      posts.add(key)
    }
    for(const l of [.196,.616,1.046])b.rod(x,y+l,z,u,v+l,w,l>1?.048:.025,l>1?bronze:steel)
  }
  const bearing=path.slice(1).map(([u,,w],i)=>[Math.sign(u-path[i][0]),Math.sign(w-path[i][2])])
  const corners=new Set()
  for(let i=1;i<path.length-1;i++){
    const [dx,dz]=bearing[i-1],[vx,vz]=bearing[i]
    if(dx===vx&&dz===vz)continue
    const [x,y,z]=path[i]
    corners.add(i)
    // Fill the whole square at a turn, then guard only the two outer
    // sides. A diagonal line between flight centres would clip the rail.
    b.box(x,y-.184,z,width,.368,width,concrete)
    for(const [a,c] of [[dx,dz],[-vx,-vz]]){
      const edge=half-.051
      rail(x+(a-c)*edge,y,z+(c+a)*edge,x+(a+c)*edge,y,z+(c-a)*edge)
      b.box(x+a*half,y-.273,z+c*half,Math.abs(c)*width+.018,.12,Math.abs(a)*width+.018,rim)
    }
  }
  for(let i=0;i<bearing.length;i++){
    const [dx,dz]=bearing[i]
    const [x,y,z]=path[i],[u,v,w]=path[i+1]
    const lead=corners.has(i)?half:0,tail=corners.has(i+1)?half:0
    const length=Math.hypot(x-u,z-w)-lead-tail,A=x+lead*dx,B=z+lead*dz
    if(length<.001)throw Error('Invalid landing at '+[x,y,z])
    const span=(l,t=0)=>[A+dx*l-dz*t,B+dz*l+dx*t]
    function plate(l,h,t,run,rise,cross,color){
      const [cx,cz]=span(l,t)
      b.box(cx,h,cz,dx?run:cross,rise,dx?cross:run,color)
    }
    if(y===v){
      plate(length/2,y-.184,0,length,.368,width,concrete)
      for(const s of pair)plate(length/2,y-.273,s*half,length,.12,.018,rim)
    }else{
      // Twin 13 x 175 mm runs to the basement, 17 x 171 mm to M2.
      const n=Math.ceil(Math.abs(v-y)/.176),pitch=length/n,rise=(v-y)/n
      if(pitch<.275||pitch>.345||lead||tail)throw Error('Invalid stair going at '+[x,y,z])
      for(let j=0;j<n;j++){
        const h=y+rise*(rise>0?j+1:j)
        plate((j+.5)*pitch,h-.192,0,pitch,.384,width,concrete)
        plate((j+.5)*pitch-Math.sign(rise)*(pitch/2-.041),h+.005,0,.044,.012,width-.21,rim)
      }
      for(const s of pair){
        const [ax,az]=span(0,s*(half-.21)),[bx,bz]=span(length,s*(half-.21))
        b.rod(ax,y-.317,az,bx,v-.317,bz,.112,rim)
      }
    }
    for(const s of pair){
      const [ax,az]=span(0,s*(half-.051)),[bx,bz]=span(length,s*(half-.051))
      rail(ax,y,az,bx,v,bz)
    }
  }
}
// Support the east court's two upper landings beyond the floor plate.
function frame(b,x,z,y,foot){
  const height=y-.368-foot
  b.box(x,foot+height/2,z,.29,height,.29,concrete)
  b.box(x,foot+.12,z,.54,.24,.54,rim)
  b.box(x,y-.497,z,.61,.258,.61,rim)
}
export function mallConnections(api){
  // K: cross behind the returning handrails and take the inner span.
  // At x 27.48 the cart and pressure plate can be seen across the void.
  // The old perimeter arcade is still continuous as a separate return.
  api.add('K',[
    [29.173,ground,5.36],[29.173,ground,6.74],[29.173,upper,16.82],
    [29.173,upper,18.86],[27.48,upper,18.86],[27.48,upper,9.55],[27.48,upper,.27],
    [32.45,upper,.27],[32.45,upper,-1.8]
  ],()=>{})
  // L: the gallery overhang ends at x=79.35, so start the first flight
  // east of it. The upper landing passes north of the cinema back wall.
  const l=[
    [78.85,ground,-1.80],[78.85,ground,-4.30],[81.45,ground,-4.30],
    [81.45,ground,-5.60],[81.45,-8.75,-10.70],[81.45,-8.75,-12.95],
    [81.45,upper,-18.05],[81.45,upper,-19.35],[70.95,upper,-19.35],[70.95,upper,-15.80]
  ]
  api.add('L',l,b=>{
    safeWalk(b,l)
    for(const x of [70.95,76.2,81.45])frame(b,x,-19.35,upper,ground)
    frame(b,81.45,-11.825,-8.75,ground)
  })
  // M: a straight, two-flight public stair inside the west lobby. After
  // the half landing the stair clears the soffit before turning twice
  // beneath the ground floor to meet the original west market threshold.
  const m=[
    [8.65,ground,7.55],[8.85,ground,7.55],[12.55,-13.925,7.55],[14.30,-13.925,7.55],
    [18.20,basement,7.55],[20.10,basement,7.55],[20.10,basement,10.25],
    [24.95,basement,10.25]
  ]
  api.add('M',m,b=>safeWalk(b,m))
  // N: the east belt of the pair opens directly into the department store.
  // Return to the aisle axis only after passing the handrail's rounded end.
  api.add('N',[
    [62.686,basement,10.53],[62.686,basement,9.15],[62.686,ground,1.55],
    [62.686,ground,.35],[62.05,ground,.35]
  ],()=>{})
}
