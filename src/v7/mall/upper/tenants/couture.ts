import { cos, cross, k, PI, sin, sub, TAU, unit, type Joinery, type V } from '../../../../galleria/kit.ts'
import { brass, bronze, sides } from '../../shops/millwork.ts'

const pearl=0xe7d9bc, ivory=0xe3d3b8, thread=0xc8af88
type Sample=(i:number,j:number)=>V

// Tailoring curves are sampled at actual seams. Derive a common normal on
// either side of every panel from its neighbours so that the folds roll.
export function silk(g:Joinery,n:number,m:number,at:Sample,tint:number,loop=false,kind:number=k.garment,bisect=false) {
  const points:V[][]=[], normals:V[][]=[]
  for(let j=0;j<=m;j++) {
    points.push([])
    for(let i=0;i<=n;i++)points[j].push(at(i===n&&loop?0:i,j))
  }
  for(let j=0;j<=m;j++){
    normals.push([])
    for(let i=0;i<=n;i++){
      const p=points[j][i],left=points[j][i===0?(loop?n-1:0):i-1],right=points[j][i===n?(loop?1:n):i+1]
      // On deep pleats, give both flanks equal weight at the crease.
      const u=bisect?sub(unit(sub(right,p)),unit(sub(left,p))):sub(right,left)
      const v=sub(points[Math.min(m,j+1)][i],points[Math.max(0,j-1)][i])
      normals[j].push(unit(cross(u,v)))
    }
  }
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=points[j],b=points[j+1],u=normals[j],v=normals[j+1]
    g.panel(a[i],a[i+1],b[i+1],b[i],tint,kind,[u[i],u[i+1],v[i+1],v[i]])
  }
}

function pearlHead(g:Joinery,[x,y,z]:V,r:number,col=pearl) {
  g.lathe(x,z,[[y-r,0],[y-r*.56,r*.83],[y,r],[y+r*.56,r*.83],[y+r,0]],col,k.resin,7)
}

// A gathered satin skirt falls from the high waist. Its circular front
// clears the toes, but the flattened train gathers behind the form.
export function* gownParts(g:Joinery){
  const cut=[
    [.006,.761,.916,-.176,.065], [.019,.757,.911,-.171,.061],
    [.046,.741,.884,-.159,.061], [.113,.701,.809,-.135,.059],
    [.204,.642,.693,-.078,.058], [.336,.577,.581,-.047,.046],
    [.476,.516,.486,-.029,.042], [.637,.438,.388,-.017,.037],
    [.759,.359,.31,-.017,.034], [.856,.292,.248,-.014,.025],
    [.949,.218,.181,-.009,.021], [1.028,.145,.122,-.004,.012],
    [1.049,.132,.11,-.001,.008]
  ]
  const skirt=(a:number,j:number,t=0):V=>{
    const [y,w,d,back,amp]=cut[j]
    const flutes=sin(17*a+1.39*sin(4*a+.53*y)+.94*cos(2*a)+.84*y)+.32*sin(31*a-2.1*y)-.41*cos(7*a+.2*y)
    const u=amp*flutes
    return [sin(a)*(w+u+t),y+(.005+.004*cos(15*a+1.7*sin(3*a)))*(1-y),back+cos(a)*(d+u+t)]
  }
  silk(g,128,cut.length-1,(i,j)=>skirt(i*TAU/128,j),ivory,true)
  // Folded facing along the hem with a narrow second line of braid.
  for(const [j,col] of [[0,thread],[2,0xe8d4a8]]){
    silk(g,128,1,(i,k)=>skirt(i*TAU/128,j+k,.004),col,true)
  }
  yield
  // A scalloped overskirt drawn towards the hip with rosettes. The
  // facing follows the very same folds as the underlying skirt.
  const overlay=(a:number,t:number,extra=0):V=>{
    const fold=.5+.5*cos(6*a+.23)
    const u=(4.4+2.6*fold)*(1-t)+11.93*t
    const j=Math.floor(u),f=u-j,p=skirt(a,j,.024+extra),q=skirt(a,j+1,.024+extra)
    return [p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1]),p[2]+f*(q[2]-p[2])]
  }
  silk(g,128,12,(i,j)=>overlay(i*TAU/128,j/12),0xe5d9c5,true)
  silk(g,128,1,(i,j)=>overlay(i*TAU/128,j*.023,.003),0xbda678,true)
  // Embroidered pearl clusters along scalloped edge.
  for(let i=0;i<36;i++){
    const a=TAU*i/36
    pearlHead(g,overlay(a,.025,.011),i%6?.007:.013)
  }

  yield
  const torso=[
    [.941,.149,.104],[1.047,.114,.095],[1.097,.118,.095],[1.178,.133,.108],
    [1.264,.148,.115],[1.334,.161,.125],[1.392,.169,.109],
    [1.437,.198,.091],[1.47,.174,.077],[1.517,.071,.059],[1.603,.062,.053]
  ]
  const shape=(a:number,j:number,allow:number):V=>{
    const [y,rx,rz]=torso[j]
    const x=sin(a)*(rx+allow)
    const front=Math.max(0,cos(a))
    const sculpt=Math.exp(-(((Math.abs(x)-.079)/.058)**2+((y-1.34)/.061)**2))
    const throat=Math.max(0,(y-1.334)/.18)
    return [x,y-(.022*sin(a)**2*throat),cos(a)*(rz+allow)+.034*sculpt*front]
  }
  silk(g,56,torso.length-1,(i,j)=>shape(i*TAU/56,j,0),0xb49976,true,k.twill)
  // The central notch is cut below the hips of the shoulder straps.
  const bodice=(a:number,j:number,extra=0):V=>{
    const p=shape(a,j,.013+.0014*sin(21*a)+extra),front=Math.max(0,cos(a))
    if (j===6) p[1]+=.009-.037*front*Math.exp(-((p[0]/.053)**2))-.026*(1-front)
    return p
  }
  silk(g,56,5,(i,j)=>bodice(i*TAU/56,1+j),0xe7d7bc,true)
  silk(g,56,1,(i,j)=>{
    const p=bodice(i*TAU/56,6,.003)
    p[1]-=.011*(1-j)
    return p
  },0xd0b48e,true)
  for(let j=0;j<24;j++) {
    const p=bodice((j-12)*TAU/56,6,.007)
    p[1]-=.005
    pearlHead(g,p,.0065)
  }
  yield
  // Satin binding over the shoulders and short gathered sleeves.
  for(const s of sides){
    const seams:V[]=[[.106,1.36,.124],[.125,1.418,.096],[.142,1.462,.061],[.139,1.481,.016],[.142,1.467,-.053],[.135,1.429,-.079],[.109,1.351,-.102]]
    silk(g,6,6,(i,j)=>{
      const q=seams[j],shift=(i-3)*.009
      return [q[0]*s+shift,q[1]+.002*cos(i*1.7),q[2]-.013*i/6]
    },ivory)
    const sleeves=[[1.297,.047],[1.319,.054],[1.34,.081],[1.376,.096],[1.421,.093],[1.451,.079],[1.468,.051],[1.474,.006]]
    silk(g,36,sleeves.length-1,(i,j)=>{
      const a=i*TAU/36,[y,r]=sleeves[j]
      const f=r*(1+.112*sin(11*a+2*y))
      return [s*(.193+(1.47-y)*.291)+sin(a)*f, y+.006*cos(a)*r/.089,cos(a)*f-.005]
    },0xe7d7be,true)
    g.lathe(.239*s,-.005,[[1.281,.056],[1.302,.059],[1.31,.064],[1.319,.058]],thread,k.twill,21)
    g.rod([.24*s,1.282,-.005],[.24*s,1.295,-.005],.052,0xa18a6b,k.twill,12,.052,true)
  }
  yield
  // Silk belt with a train of cloth buttons closing the back seam.
  silk(g,48,3,(i,j)=>{
    const a=i*TAU/48,r=[.173,.169,.158,.157][j]
    return [sin(a)*r,1.032+j*.026,cos(a)*r*.823]
  },0xc09876,true,k.twill)
  for(let j=0;j<9;j++) {
    const u=3+j*.36,b=Math.floor(u),v=u-b
    const p=bodice(PI,b,.006),q=bodice(PI,b+1,.006)
    pearlHead(g,[0,p[1]+v*(q[1]-p[1]),p[2]+v*(q[2]-p[2])],.008)
  }
  // Pin-cushion rosette formed from overlapping whorls.
  g.place(-.092,1.062,.119,-.45,()=>{
    g.rod([0,0,-.016],[0,0,.016],.038,thread,k.twill,14,.043,true)
    for(let i=0;i<9;i++){
      const a=i*TAU/9
      silk(g,8,4,(v,j)=>{
        const q=a+(v-4)*.2,r=.014+j*.013
        return [r*cos(q),r*sin(q),.024+.021*sin(PI*j/4)+.005*cos(v*.87)-.0015*v]
      },i%2?ivory:0xcdb79c)
    }
    pearlHead(g,[0,0,.044],.013)
  })
  // Brass dress form neck cap. The short knob is intentionally headless.
  g.lathe(0,0,[[1.592,.067],[1.603,.072],[1.614,.071],[1.62,.046],[1.627,.03],[1.657,.024],[1.666,.041],[1.69,.044],[1.712,.031],[1.72,0]],bronze,k.brass,18)
  g.lathe(0,0,[[1.603,.073],[1.609,.074],[1.612,.073]],brass,k.brass,18)
}
