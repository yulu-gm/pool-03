import { type Joinery,type V,colour,k,TAU,unit } from '../../../galleria/kit'
import { both,bronze } from '../concourse/hardware'
import { buttonSeat } from './vestments'

const oxide=colour(0x476456)
const sat=(v:number)=>Math.max(0,Math.min(1,v))

// Patches of verdigris collect at the rim and in low spots. Use local
// coordinates for wear so it cannot slide when the cart crosses the hall.
function age(g:Joinery,first:number,depth:(x:number,y:number,z:number)=>number){
  const {pos,material}=g.q
  for(let i=first;i<pos.length;i+=3){
    const x=pos[i],y=pos[i+1],z=pos[i+2]
    const stain=.48+.25*Math.sin(81*x+167*y)+.23*Math.cos(259*x-98*y)+.16*Math.sin(433*x+412*y)
    const t=sat(stain*depth(x,y,z)),p=i/3*4
    for(let j=0;j<3;j++)material[p+j]=material[p+j]*(1-t)+oxide[j]*t
  }
}

// Axial sections of turned hardware, from the shank to the centre of
// the crown. A separate recessed band leaves a bright worn outer lip.
type Course=[radius:number,depth:number,metal:number]
function turn(g:Joinery,x:number,y:number,z:number,n:number,profile:Course[]){
  const rings=profile.map(([r,h],j)=>{
    const a=profile[Math.max(0,j-1)],b=profile[Math.min(j+1,profile.length-1)]
    return Array.from({length:n},(_,i)=>{
      const u=Math.cos(i*TAU/n),v=Math.sin(i*TAU/n)
      const point:V=[x+u*r,y+v*r,z+h]
      const normal:V=r?unit([u*(b[1]-a[1]),v*(b[1]-a[1]),a[0]-b[0]]):[0,0,1]
      return {point,normal}
    })
  })
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const l=(i+1)%n
    const a=rings[j-1][i],b=rings[j-1][l],c=rings[j][l],d=rings[j][i]
    g.panel(a.point,b.point,c.point,d.point,profile[j][2],k.brass,[a.normal,b.normal,c.normal,d.normal])
  }
}

export function buttons(g:Joinery,folded:boolean){
  for(let i=0;i<6;i++){
    const y=.582+i*.206,z=buttonSeat(y),first=g.q.pos.length
    turn(g,0,y,z,folded?10:20,folded?[
      [.024,-.007,0],[.024,.007,0x785f37],[.02,.012,0xbf9a61],[0,.012,0x9e814e]
    ]:[
      [.02,-.008,0],[.024,.002,0x594629],[.024,.007,0x866637],
      [.022,.01,0xc49c5d],[.019,.011,0xb99657],[.017,.009,0x756043],
      [.014,.011,0xa18652],[0,.014,0xaa8a53]
    ])
    age(g,first,(x,v,h)=>{
      const radius=Math.hypot(x,v-y)
      return .12+.75*sat(1-Math.abs(radius-.017)/.003)+.69*sat((z+.009-h)*140)
    })
  }
}

function screw(g:Joinery,s:number,folded:boolean){
  const x=s*.154,y=1.785
  const first=g.q.pos.length
  if(folded)g.rod([x,y,.446],[x,y,.453],.012,0xbca579,k.brass,8,.01,true)
  else turn(g,x,y,.447,16,[
    [.013,-.001,0],[.012,.001,0x50472e],[.011,.004,0x8d7a56],
    [.009,.0058,0xbca578],[0,.0058,0xa58c62]
  ])
  age(g,first,(_,__,z)=>.19+.74*sat((.453-z)*250))
  const angle=s<0?-.539:.952,co=Math.cos(angle),si=Math.sin(angle)
  const slot=(a:number,b:number,z:number):V=>[x+a*co-b*si,y+a*si+b*co,z]
  const band=(v:number,w:number,z:number,tone:number)=>
    g.panel(slot(-.008,v,z),slot(.008,v,z),slot(.008,w,z),slot(-.008,w,z),tone,k.brass)
  band(-.0012,.0012,.4533,0x1a1813)
  if(!folded)band(-.00175,-.0012,.4533,0xe0c087)
}

function casting(g:Joinery){
  g.box(0,1.785,.411,.359,.134,.062,0x705136,k.brass,62)
  const corners=(x:number,y:number,z:number):V[]=>[
    [-x,1.785-y,z],[x,1.785-y,z],[x,1.785+y,z],[-x,1.785+y,z]
  ]
  const a=corners(.1795,.067,.442),b=corners(.174,.0615,.447)
  for(let j=0;j<4;j++){
    const l=(j+1)%4
    g.panel(a[j],a[l],b[l],b[j],j===0?0x785634:0xb69562,k.brass)
  }
  const xs=[-.174,-.166,-.154,-.142,-.124,-.094,-.04,.037,.095,.124,.142,.154,.166,.174]
  const ys=[-.0615,-.054,-.041,-.034,-.017,0,.016,.034,.044,.055,.0615]
  const p=(i:number,j:number):V=>[xs[i],1.785+ys[j],.447]
  const first=g.q.pos.length
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    g.panel(p(i-1,j-1),p(i,j-1),p(i,j),p(i-1,j),bronze,k.brass)
  }
  age(g,first,(x,y)=>{
    const u=Math.abs(x),v=Math.abs(y-1.785)
    const hole=Math.hypot(u-.154,v)
    const recess=Math.hypot(Math.max(0,u-.122),Math.max(0,v-.034))
    const edge=Math.min(.174-u,.0615-v)
    return .069+.68*sat(1-edge/.014)+1.12*sat((.028-hole)/.014)+.93*sat(1-recess/.014)
  })
}

export function nameplate(g:Joinery,folded:boolean){
  if(folded)g.box(0,1.785,.417,.359,.134,.06,bronze,k.brass)
  else casting(g)
  g.box(0,1.785,.449,.243,.068,.008,0xb6a16c,k.brass)
  if(folded) {
    // The service model has no print atlas.
    for(const s of both)g.front(0,1.785+s*.012,.454,s<0?.116:.167,.007,0x4f402b,k.brass)
  } else g.sign('staff:float',0,1.785,.454,.227,.059,272,72,k.ink)
  for(const s of both)screw(g,s,folded)
}
