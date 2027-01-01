// Door sill -> landing -> flight -> landing -> door sill. All points are
// walk-surface centres in building metres (not head/marker heights).
const chalk=0xf6f6f1, limestone=0xe5e6df, nosing=0x72908e, rail=0x53686c, frame=0x96a6a5
const half=.86, edge=.805, sides=[-1,1]

function drawStair(b,route,tint,tower,openSide=0){
  const unit=route.slice(1).map(([x,,z],i)=>[Math.sign(x-route[i][0]),Math.sign(z-route[i][2])])
  const turn=i=>i>0&&i<unit.length&&unit[i-1][0]!==unit[i][0]
  const move=([x,y,z],[dx,dz],t,l=0,h=0)=>[x+dx*t-dz*l,y+h,z+dz*t+dx*l]
  function piece(p,d,w,depth=half*2,h=.238,c=limestone){
    const [x,y,z]=p
    b.box(x,y-h/2,z,d[0]?w:depth,h,d[0]?depth:w,c)
  }
  function guard(a,p){
    const [x,y,z]=a, [u,v,w]=p
    const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-w)/1.24))
    for(let i=0;i<n;i++){
      const t=i/n, q=x+t*(u-x), h=y+t*(v-y), r=z+t*(w-z)
      b.rod(q,h-.017,r,q,h+1.029,r,.029,frame)
    }
    for(const h of [.525,1.035])b.rod(x,y+h,z,u,v+h,w,h>1?.04:.024,rail)
  }
  for(let i=0;i<unit.length;i++){
    const d=unit[i],p=route[i],q=route[i+1],height=q[1]-p[1]
    // The square at a turn owns the entire corner. Trim the two straight
    // pieces at its edges so neither surface nor guard crosses an exit.
    const a=move(p,d,turn(i)?half:0),f=move(q,d,turn(i+1)?-half:0)
    const len=Math.hypot(f[0]-a[0],f[2]-a[2])
    if(Math.abs(height)<1e-6){
      // Split extended feeder corridors at the guard posts so a single-
      // storey section still owns the slab and both rails at the door.
      const bays=Math.max(1,Math.ceil(len/2.4)),step=len/bays
      for(let j=0;j<bays;j++){
        piece(move(a,d,(j+.5)*step),d,step)
        for(const s of sides){
          piece(move(a,d,(j+.5)*step,s*.857,-.091),d,step,.022,.065,tint)
          if(i||s!==openSide)guard(move(a,d,j*step,s*edge),move(a,d,(j+1)*step,s*edge))
        }
      }
    } else {
      const n=Math.round(Math.abs(height)/.173), step=len/n, rise=height/n
      for(let j=0;j<n;j++){
        const y=(j+(height>0?1:0))*rise
        piece(move(a,d,(j+.5)*step,0,y),d,step,2*half,.26,j%2?chalk:limestone)
        piece(move(a,d,(j+.5)*step-Math.sign(height)*(step*.5-.037),0,y+.007),d,.049,1.614,.013,nosing)
      }
    }
    for(const s of sides){
      const A=move(a,d,0,s*edge),B=move(f,d,0,s*edge)
      if(Math.abs(height)>1e-6)guard(A,B)
      // Continuous stringer under the outer portion of the treads.
      if(Math.abs(height)>1e-6)b.rod(A[0],A[1]-.212,A[2],B[0],B[1]-.212,B[2],.074,frame)
      if(i===unit.length-1)b.rod(B[0],B[1],B[2],B[0],B[1]+1.029,B[2],.029,frame)
    }
    if(turn(i+1)){
      const out=unit[i+1]
      piece(q,d,2*half)
      const exterior=move(move(q,d,edge),out,-edge)
      guard(move(move(q,d,-half),out,-edge),exterior)
      guard(exterior,move(move(q,d,edge),out,half))
      // Inner return where the two straight guards stop at the corner.
      const cut=move(move(q,d,-edge),out,edge)
      for(const h of [.525,1.035]){
        const l=move(cut,d,edge-half,0,h),r=move(cut,out,half-edge,0,h)
        b.rod(...l,...r,.034,rail)
      }
    }
  }
  if(tower){
    const [x0,x1,z0,z1]=tower
    for(const x of [x0,x1])for(const z of [z0,z1]){
      const landings=route.filter(([u,,v])=>Math.abs(x-u)<1.1&&Math.abs(z-v)<1.1).map(p=>p[1])
      // The mid-turn rests on the feeder slab above the plant aisle.
      for(let i=1;i<route.length;i++){
        const [u,h,v]=route[i-1],[a,k,c]=route[i]
        if(h===k&&u===a&&Math.abs(x-u)<.87&&z>=Math.min(v,c)&&z<=Math.max(v,c))landings.push(h)
      }
      // Posts stop under the last landing that actually exists on this
      // side of the well, rather than protruding at a common roof height.
      const y0=Math.min(...landings),y1=Math.max(...landings)
      if(!(y1>y0))continue
      b.box(x,(y0+y1)/2-.229,z,.141,y1-y0,.141,frame)
      b.box(x,y0-.229,z,.294,.195,.294,tint)
    }
  }
}

// Below the common landing the four flights run parallel to the street.
// The westmost rail clears the garage walls. Both intermediate landings
// stay south of the pool, outside the slab at y = -5.45.
function lowerStair(){
  const points=[[-12.1,0,1.2],[-10.2,0,1.2],[-8.05,0,1.2],[-8.05,0,5.1]]
  for(let i=0;i<4;i++){
    const y=-11.65*(i+1)/4,x=i%2?-5.95:-8.05,z=i%2?5.1:9.83
    points.push([x,y,z])
    if(i===3)break
    const turn=z+(i%2?-1:1)*1.10,other=i%2?-8.05:-5.95
    points.push([x,y,turn],[other,y,turn],[other,y,z])
  }
  points.push([-5.95,-11.65,1.35],[-9.2,-11.65,1.35])
  return points
}
export function stairConnections(api){
  function add(tag,route,color,tower){api.add(tag,route,b=>drawStair(b,route,color,tower))}
  // A: beyond the west face of the pool, turn north on a half landing.
  add('A',[
    [-73.9,0,1.2],[-81.6,0,1.2],[-86.32,-2.725,1.2],[-87.42,-2.725,1.2],
    [-87.42,-2.725,-1.37],[-87.42,-5.45,-6.10],[-87.42,-5.45,-7.2],[-80.4,-5.45,-7.2]
  ],0x609d99)
  // C and D meet on the same 1.90 m deep intermediate landing at L0.
  // The transverse strip belongs to the bottom flight; no duplicate deck.
  const lower=lowerStair()
  api.add('C',lower,b=>{
    drawStair(b,lower,0xcb9153,[-8.86,-5.14,3.52,11.74],-1)
    b.box(-11.15,-.119,-.35,1.9,.238,1.38,limestone)
    for(const h of [.525,1.035])b.rod(-10.25,h,-1.095,-10.25,h,.395,.036,rail)
    for(const z of [-1.095,.395])b.rod(-10.25,-.015,z,-10.25,1.035,z,.029,frame)
  })
  const upper=[
    [-12.1,0,-1.90],[-10.2,0,-1.90],[-6.5,2.15,-1.90],[-5.4,2.15,-1.90],
    [-5.4,2.15,.95],[-6.5,2.15,.95],[-10.2,4.30,.95],[-25.25,4.30,.95],[-25.25,4.30,2.275]
  ]
  api.add('D',upper,b=>drawStair(b,upper,0x719292,null,1))
  // E: two south-facing thresholds, a straight pair of flights and a
  // 1.8 m rest landing. Its outside guard clears the through-lift shaft.
  add('E',[
    [-54.4,4.3,13.325],[-54.4,4.3,17.04],[-53.3,4.3,17.04],[-49.6,2.15,17.04],
    [-47.8,2.15,17.04],[-44.1,0,17.04],[-43,0,17.04],[-43,0,15.6]
  ],0xd9ae53)
  // F: the upper branch returns to the east door of the mirrored hotel.
  add('F',[
    [-13.645,4.3,7.8],[-11.7,4.3,7.8],[-11.7,4.3,5.1],[-10.6,4.3,5.1],[-6.4,6.575,5.1],
    [-5.3,6.575,5.1],[-5.3,6.575,9],[-6.4,6.575,9],[-10.6,8.85,9],[-12.9,8.85,9]
  ],0xb68c85)
}
