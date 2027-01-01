import { Joinery, k, TAU, type V, random } from '../../../galleria/kit.ts'
import { type Survey, obstacle } from '../../shared/space.ts'
import { byId } from '../plan.ts'
import { alloy,both,bronze,coal,ivory,cable } from './hardware.ts'

// One union on the north-west jet still leaks after the pump stops.
// The landing coordinate is shared by the surface wave and the sound.
export const pond={x:byId.foam.x-1.667*Math.SQRT1_2, y:.192,z:byId.foam.z-1.667*Math.SQRT1_2}
export function droplet(g:Joinery){
  g.lathe(0,0,[[-.005,0],[-.003,.004],[.001,.0046],[.004,.003],[.008,0]],0x719ca4,k.glass,7)
  g.rod([-.001,.001,0],[.001,.003,0],.0018,0xdceff3,k.bulb,5,.0015,true,true)
}

// A private chart is a parallelogram. The two parallel edges of a coping
// stone have different lengths. Crop the receiver and *its chart* by the
// same amount, otherwise a shadow is displaced at every mitred corner.
function tapered(g:Joinery,a:V,b:V,c:V,d:V,color:number,mat:number) {
  const left=Math.min(a[0],d[0]), right=Math.max(b[0],c[0])
  if(a[0]===d[0] && b[0]===c[0]){
    g.panel(a,b,c,d,color,mat)
    return
  }
  g.panel([left,a[1],a[2]],[right,b[1],b[2]],[right,c[1],c[2]],[left,d[1],d[2]],color,mat)
  const q=mat===k.water?g.glass:g.q
  const v=q.pos.length-12,u=q.light.length-8
  const du=q.light[u+2]-q.light[u],dv=q.light[u+3]-q.light[u+1]
  for(const [i,p] of [a,b,c,d].entries()){
    const [x,y,z]=g.here(...p)
    q.pos[v+i*3]=x
    q.pos[v+i*3+1]=y
    q.pos[v+i*3+2]=z
    const fraction=(p[0]-left)/(right-left)
    const shift=fraction-(i===1||i===2?1:0)
    q.light[u+2*i]+=du*shift
    q.light[u+2*i+1]+=dv*shift
    q.uv[u+2*i]=p[0]-left
  }
  if (a[0]===b[0])q.ix.splice(q.ix.length-6,3)
}

// A continuous octagonal retaining shell with mortar joints and individually
// bedded coping blocks. Shoulder, nose, bevel and inner drip are real sections.
function course(g: Joinery, profile: number[][], count=1, joints=false) {
  const split = Math.PI/8
  for(let j=0;j<8;j++)g.place(0,0,0,TAU*(j+.5)/8,()=>{
    for (let h=1;h<profile.length;h++) {
      const [y0,r0]=profile[h-1], [y1,r1,color,mat]=profile[h]
      for(let i=0;i<count;i++) {
        const pos=(side:number,y:number,r:number):V=>[
          (2*(i+side)/count-1)*Math.sin(split)*r+(joints ? (.5-side)*.005 : 0), y, Math.cos(split)*r]
        const draw=()=>tapered(g,pos(0,y0,r0),pos(1,y0,r0),pos(1,y1,r1),pos(0,y1,r1),color,mat)
        if(y0===y1 && y0===.075)g.detail(82,draw)
        else if(y0===y1)g.detail(38,draw)
        else draw()
      }
    }
  })
}
function fill(g:Joinery,r:number,y:number,col:number,mat:number){
  // Split into rectangular strips to keep the packed chart projection
  // inside the octagon and the water tangent to the inner coping.
  const a=r*Math.SQRT1_2
  g.flat(-a,a,-a,a,y,col,mat)
  for (let j=0;j<4;j++) g.place(0,0,0,j*TAU/4,()=>{
    const tip:V=[0,y,r]
    tapered(g,tip,tip,[a,y,a],[-a,y,a],col,mat)
  })
}

export function basin(g:Joinery,s:Survey) {
  const {x,z}=byId.foam
  g.group('foam:basin')
  s.block({...obstacle('basin',x,z,6.24,6.24,.579),radius:3.12})
  g.place(x,0,z,0,()=>{
    const teal=0x4b7167, limestone=0xb5b09f, joint=0x938e7f, copper=0x6c7962
    g.detail(16,()=>{
      course(g,[[.0003,3.76],[.039,3.76,0x8b8376,k.stone],[.058,3.748,limestone,k.stone],
        [.058,3.59,0xb3a585,k.stone],[.064,3.59,bronze,k.brass],[.075,3.574,0xac9f85,k.stone],
        [.075,3.041,0xb6afa3,k.stone],[.133,3.041,0x625f57,k.stone],[.144,3.036,bronze,k.brass],
        [.419,3.036,0x74918b,k.mosaic],[.436,3.04,0x707767,k.stone],[.464,3.04,bronze,k.brass],
        [.466,3.102,joint,k.cement],[.542,3.102,joint,k.cement],[.562,3.096,joint,k.cement],
        [.568,3.092,joint,k.cement],[.568,2.802,joint,k.cement],[.464,2.802,joint,k.cement],
        [.417,2.795,bronze,k.brass],
        [.334,2.795,teal,k.mosaic],[.315,2.795,0x7b9582,k.mosaic],
        [.303,2.795,0x5c7460,k.mosaic],[.174,2.795,0x496957,k.mosaic],[.13,2.795,0x415c4d,k.mosaic]])
      course(g,[[.464,3.039],[.469,3.12,limestone,k.stone],[.545,3.12,0xbab2a1,k.stone],
        [.576,3.106,ivory,k.stone],[.576,2.792,0xcac1ad,k.stone],[.563,2.778,0xb6aa96,k.stone],
        [.478,2.778,limestone,k.stone],[.452,2.782,0x999078,k.stone]],4,true)
      g.detail(61,()=>fill(g,2.796,.132,0x68887d,k.mosaic))
      fill(g,2.792,pond.y,0x628783,k.water)
      course(g,[[.128,.69],[.221,.69,0x524f44,k.stone],[.236,.668,bronze,k.brass],
        [.303,.665,0x425846,k.mosaic],[.315,.665,0x586957,k.mosaic],[.334,.665,0x829a80,k.mosaic],
        [.875,.665,teal,k.mosaic],[.965,1.049,limestone,k.stone],[1.01,1.116,bronze,k.brass],
        [1.117,1.134,limestone,k.stone],[1.136,1.117,ivory,k.stone],[1.136,.969,0xc8bfac,k.stone],
        [1.118,.946,limestone,k.stone],[.968,.946,teal,k.mosaic]])
      fill(g,.95,.97,0x6b8579,k.mosaic)
      fill(g,.944,.995,0x70857a,k.water)
    })
    // Dry brass spray tree. The head has been blanked and the union tied off.
    g.detail(6,()=>{
      g.lathe(0,0,[[.965,.184],[1.032,.185],[1.05,.149],[1.27,.132],[1.295,.157],[1.322,.157],[1.328,.092],[1.442,.082],[1.468,.079],[1.474,0]],copper,k.brass,24)
      for(let i=0;i<8;i++)g.place(0,0,0,i*Math.PI/4,()=>{
        const a = Math.PI/4
        const feed=(t:number):V=>[t*1.76*Math.sin(a),.221,1.76*(1-t+t*Math.cos(a))]
        // The end samples of a continuous smoothed rod would both be
        // buried in a bronze tee. Give the exposed length its own light
        // chart with intermediate samples along the sun/shade boundary.
        for (const u of [0,.925]) g.rod(feed(u),feed(u+.075),.026,copper,k.brass,12)
        g.detail(18,()=>g.rod(feed(.075),feed(.925),.026,copper,k.brass,16))
        for(const t of [.049,.951]){
          g.rod(feed(t-.015),feed(t+.015),.036,bronze,k.brass,8,.036,true)
          g.rod(feed(t+.015),feed(t+.02),.035,0x447362,k.brass,12,.034,true)
        }
        g.lathe(0,1.76,[[.131,.071],[.16,.071],[.166,.044],[.258,.038],[.268,.045],[.292,.045],[.303,.022]],bronze,k.brass,9)
        g.rod([0,.277,1.76],[0,.397,1.681],.023,copper,k.brass,9,.015,true,true)
        g.rod([0,.388,1.687],[0,.396,1.682],.019,i===2||i===3?0x588779:0xa59b75,k.brass,10,.018,true)
        g.rod([0,.148,1.76],[0,.157,1.76],.073,0x577363,k.brass,14,.073,true)
        g.rod([0,.395,1.684],[0,.402,1.679],.012,coal,k.rubber,8,.011,true)
        g.rod([0,1.264,.105],[0,1.368,.288],.019,bronze,k.brass,8,.015,true,true)
        g.rod([0,1.369,.29],[0,1.397,.297],.015,0x938558,k.brass,7,.011,true)
        for(const side of both)g.rod([side*.046,.16,1.76],[side*.046,.173,1.76],.009,alloy,k.steel,6,.009,true)
        if(i%2===0) {
          g.box(0,.165,2.34,.459,.065,.207,0x343430,k.rubber)
          for(const d of both) {
            g.box(0,.204,2.34+d*.101,.47,.021,.021,alloy,k.steel)
            g.box(d*.226,.205,2.34,.021,.021,.194,alloy,k.steel)
          }
          for(let n=-9;n<=9;n++)g.box(n*.022,.203,2.34,.009,.017,.184,0x746957,k.steel,29)
        } else {
          const points:V[]=[]
          for(let j=0;j<=9;j++) points.push([.024*Math.sin(j),.183+.035*Math.cos(j*.66),.655+j*.122])
          cable(g,points,.012,copper,k.brass)
        }
      })
      const rng=random(54)
      const patina=[0x76543a,0x987541,0x77815c,0x437969,0x656354,0xb2ae93]
      for(let i=0;i<51;i++){
        const a=i<17?1.24+rng()*.37:rng()*TAU,r=i<17?2.28+rng()*.28:1+rng()*1.48
        const u=Math.cos(a)*r,v=Math.sin(a)*r,b=.009+rng()*.004
        g.rod([u,.132,v],[u,.1344,v],b,patina[i%6],k.brass,10,b*.95,true)
        if(i%4===1)g.rod([u,.1344,v],[u,.1348,v],b*.76,0x888575,k.steel,10,b*.76,true)
      }
    })
  })
}
