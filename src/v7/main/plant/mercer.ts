import {type V,type Camera,type Project,plus,diff,mul,dot,norm,blend,span,smooth} from './cctv'
import {trolleyGauge} from '../continuity'

const {PI,cos,sin,sqrt,max,min,atan2}=Math
const sides=[-1,1]
const radius=.491,straight=2.216,turn=radius*PI*.5,stop=straight+turn+.088
const bodyEnd=4.159,firstStep=2.15/12,axle=.31,tyre=.072
// Wheel centres match the two imprints under the P−1 low arch.
const halfTrack=trolleyGauge/2
const project=(base:V,roll:number,lift=0):Project=>{
  const u=cos(roll),v=sin(roll),s=sin(lift),c=cos(lift)
  return (x,y,z)=>{
    const f=c*x-s*y
    return [base[0]+u*f-v*z,base[1]+s*x+c*y,base[2]+v*f+u*z]
  }
}
// The trolley turns across the landing then rocks around its rear axle.
// Both front wheels clear the nosing before the leading load is set down.
function course(t:number){
  const dist=span(0,(t+.042)*.764,stop)
  const a=span(0,(dist-straight)/radius,PI*.5)
  const yaw=PI*.5*smooth(a/(PI*.5))*.35+.65*a
  const x=1.55-radius+min(0,dist-straight)+radius*sin(a)
  const rock=smooth((t-bodyEnd)/.551),rise=smooth((t-bodyEnd-.43)/.43)
  const settle=smooth((t-bodyEnd-.87)/.208)
  const z=-.056+radius*(1-cos(a))+max(0,dist-straight-turn)+.231*rise
  const pitch=.36*rock+settle*(Math.asin(firstStep/(2*axle))-.36)
  const ground=project([x,0,z],yaw)
  const rear=project(ground(-axle,tyre,0),yaw,pitch)
  const local:Project=(u,y,v)=>rear(u+axle,y-tyre,v)
  return {yaw,dist,x,z,pitch,ground,local,roll:dist+.231*rise}
}

// The hinge pole selects the anatomical plane independently of the distance
// to the grip or boot. Avoid a straight, locked knee at heel strike.
function hinge(a:V,b:V,pole:V,upper:number,lower:number){
  const to=diff(b,a),n=norm(to),d=sqrt(dot(to,to))
  const along=(upper*upper-lower*lower+d*d)/(2*d)
  const offset=sqrt(max(.00004,upper*upper-along*along))
  const away=norm(diff(pole,mul(n,dot(pole,n))))
  return plus(plus(a,mul(n,along)),mul(away,offset))
}
function pace(t:number){
  const c=course(t)
  const turn=sin(c.yaw*2)
  const squeeze=smooth((t-bodyEnd+.257)/.58)*(1-.66*smooth((t-bodyEnd-.823)/.34))
  const sideStep=sin(c.yaw)
  const shift=.885+.03*turn+.019*sideStep+.097*squeeze
  const center=c.ground(-shift,0,0)
  const yaw=c.yaw-.26*turn
  return {c,yaw,center,squeeze,frame:project(center,yaw)}
}

// Two planted foot intervals overlap during each transfer of weight. Contact
// points are samples of the curved path, independent of camera frame rate.
function stance(phase:number,side:number){
  const step=(u:number)=>{
    const p=pace(span(0,u/10,1)*bodyEnd)
    return {p:p.frame(side*.069,0,side*.151),yaw:p.yaw+.093*side}
  }
  const k=side>0?1:0,i=2*Math.floor((phase-k)/2)+k
  const u=smooth((phase-i-.597)/.883),a=step(i),b=step(i+2)
  const lift=.094*sin(PI*u)
  const foot=blend(a.p,b.p,u)
  foot[1]+=lift
  return {foot,lift,yaw:a.yaw+u*(b.yaw-a.yaw),tilt:-.206*sin(PI*2*u)}
}
export function posture(time:number){
  const t=span(0,time,5.4)
  const {c,yaw,center,squeeze,frame}=pace(t)
  const phase=span(0,t/bodyEnd*10,10.536)
  const sway=.023*sin(phase*PI),walking=1-smooth((t-3.88)/.265)
  let hipHeight=.89+.019*cos(phase*2*PI)*walking-.112*squeeze
  const steps=sides.map(side=>stance(phase,side))
  for(let i=0;i<steps.length;i++){
    const ankle=steps[i].foot,p=frame(0,0,sway+sides[i]*.106)
    const r=(p[0]-ankle[0])**2+(p[2]-ankle[2])**2
    hipHeight=Math.min(hipHeight,.086+ankle[1]+sqrt(max(0,.865**2-r)))
  }
  const lean=.176+.026*sin(phase*PI)+.056*squeeze+.091*sin(yaw*2)
  const hips=frame(0,hipHeight,sway)
  const shirt=project(hips,yaw,-lean)
  const forward:V=[cos(yaw),0,sin(yaw)]
  const body=sides.map((side,i)=>{
    const hip=shirt(0,0,side*.106)
    const {foot,lift,yaw:toe,tilt}=steps[i]
    const shoe=project(foot,toe,tilt)
    const ankle=shoe(.0,.089,.0)
    const knee=hinge(hip,ankle,forward,.444,.433)
    const shoulder=shirt(.008,.486,side*.2)
    const wrist=c.local(-.427,.991,side*.184)
    const elbow=hinge(shoulder,wrist,[-.19*cos(yaw)-side*.21*sin(yaw),-1,-.19*sin(yaw)+side*.21*cos(yaw)],.331,.354)
    return {hip,knee,ankle,foot,shoe,lift,shoulder,wrist,elbow}
  })
  return {c,body,center,hips,forward,shirt,lean,yaw,squeeze}
}

function trolley(f:Camera,c:ReturnType<typeof course>){
  const {local:q,yaw}=c
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,v:number)=>f.box(x,y,z,w,h,d,v,q)
  const post=(x:number,z:number,a:number,b:number,r:number,n:number)=>f.rod(q(x,a,z),q(x,b,z),r,n)
  f.shadow(c.x,c.z,.59,.434,.541)
  for(const side of sides)for(const end of sides){
    const cx=axle*end,cz=halfTrack*side
    const p=q(cx,tyre,cz)
    const swivel=sin(yaw*2)*atan2(cx,radius-cz)
    const wheel=project(p,yaw+swivel)
    f.shadow(p[0],p[2],.071,.053,.9,p[2]>.95?firstStep:0)
    f.lathe(wheel(0,0,-.031),wheel(0,0,.031),[[0,.001],[0,tyre],[1,tyre],[1,.001]],21,11)
    for(const s of sides){
      f.rod(wheel(0,0,s*.031),wheel(0,0,s*.044),.049,106,.049,9)
      f.rod(wheel(0,0,s*.042),q(cx,.163,cz+.017*s),.012,146)
      const a=-c.roll/tyre+end*PI*.5
      f.rod(wheel(0,0,s*.048),wheel(.045*cos(a),.045*sin(a),s*.048),.009,235)
    }
    post(cx,cz,.157,.203,.023,97)
  }
  box(0,.192,0,.808,.042,.834,69)
  box(0,.571,0,.75,.716,.76,127)
  box(0,.929,0,.785,.034,.814,32)
  box(0,.944,0,.765,.022,.814,157)
  for(const side of sides){
    const z=.382*side
    for(const h of [.231,.478,.792,.911]){
      box(0,h,z,.76,.014,.019,64)
      box(0,h+.013,z,.76,.009,.023,201)
    }
    for(const x of [-.381,.38])post(x,z,.191,.934,.019,93)
    for(const x of [-.256,.257])box(x,.635,z,.042,.137,.026,79)
    box(0,.654,z,.189,.064,.031,46)
    box(0,.667,z,.158,.014,.038,172)
    post(-.421,.229*side,.262,.985,.016,96)
    f.rod(q(-.351,.281,.224*side),q(-.42,.277,.224*side),.019,131)
    f.rod(q(-.353,.839,.225*side),q(-.42,.848,.225*side),.019,115)
  }
  f.rod(q(-.427,.986,-.239),q(-.427,.986,.239),.021,64)
  // Equipment number on both the end cap and the near side.
  for(const side of [false,true]){
    const face=(u:number,v:number,w:number,h:number,k:number)=>{
      const relief=k===203?0:.004
      if(side)box(u,.368+v,.393+relief,w,h,.016,k)
      else box(.386+relief,.368+v,-u,.016,h,w,k)
    }
    face(0,0,.346,.196,203)
    for(const y of [-.065,.068])face(-.072,y,.09,.021,31)
    for(const x of [-.108,-.037,.111])face(x,0,.023,.145,31)
    face(.071,-.012,.114,.021,31);face(.034,.028,.02,.086,31)
  }
  // Camera 04 is strapped to the top deck. Keep the lens, carry handle and
  // slack shoulder lead separated when the cart pitches.
  box(.049,1.065,0,.405,.225,.298,94)
  box(.018,1.166,0,.364,.039,.289,81)
  for(const s of sides)post(.017+s*.133,0,1.166,1.255,.017,39)
  f.rod(q(-.128,1.245,0),q(.165,1.245,0),.026,27)
  f.rod(q(.211,1.084,.032),q(.336,1.084,.032),.097,46,.124,10)
  f.rod(q(.323,1.084,.032),q(.344,1.084,.032),.135,119,.132)
  f.lathe(q(.343,1.084,.032),q(.349,1.084,.032),[[0,.113],[1,.113],[1,.001]],23,10)
  box(.001,1.051,.154,.226,.082,.014,188)
  for(let i=0;i<3;i++)box(-.059+i*.061,1.065,.163,.025,.042,.009,51)
  for(let i=0;i<12;i++){
    const v=(u:number)=>q(-.131+.292*u,1.041-.185*sin(PI*u)**4,.137+.348*sin(PI*u))
    f.rod(v(i/12),v((i+1)/12),.012,18)
  }
}
export function mercer(f:Camera,t:number){
  const pose=posture(t)
  const {shirt,hips,c,body,yaw,forward,lean,squeeze}=pose
  trolley(f,c)
  f.shadow(hips[0],hips[2],.257,.252,.341)
  for(const {hip,knee,ankle,shoe,foot,lift} of body){
    f.shadow(foot[0]+.034,foot[2],.122,.075,.978-lift*5)
    f.lathe(hip,knee,[[-.13,.075],[.09,.104],[.57,.093],[.76,.082],[.81,.089],[.92,.077],[1.073,.072]],72)
    f.lathe(knee,ankle,[[-.125,.068],[.099,.076],[.188,.081],[.207,.073],[.438,.08],[.826,.067],[1,.071],[1.03,.038]],58)
    f.rod(shoe(-.041,.079,0),shoe(.161,.065,0),.064,29,.057,10)
    f.box(.063,.023,0,.257,.043,.124,23,shoe)
    f.box(.098,.044,0,.198,.011,.129,57,shoe)
  }
  f.lathe(shirt(0,-.1,0),shirt(0,.551,0),[[0,.13,.079],[.1,.218,.157],[.215,.206,.141],[.275,.223,.138],[.371,.186,.125],[.56,.197,.137],[.723,.218,.159],[.866,.238,.164],[.96,.196,.12],[1,.084,.091]],65,11,forward)
  f.lathe(shirt(0,.008,0),shirt(0,.076,0),[[0,.222,.153],[1,.204,.144]],31,9,forward)
  f.rod(shirt(-.111,.429,-.163),shirt(-.111,.429,.163),.018,119)
  for(const side of sides){
    f.box(-.052,.076,side*.22,.116,.168,.087,34,shirt)
    f.box(-.072,.129,side*.221,.119,.02,.099,106,shirt)
    f.rod(shirt(-.144,.306,.177*side),shirt(.111,.318,.201*side),.015,129)
  }
  for(const {shoulder,wrist,elbow} of body){
    f.lathe(shoulder,elbow,[[-.178,.014],[-.062,.079],[.162,.085],[.523,.082],[.63,.086],[.844,.063],[1.024,.072]],83)
    f.lathe(elbow,wrist,[[-.124,.042],[.021,.074],[.184,.081],[.296,.069],[.38,.068],[.746,.049],[.822,.06],[.901,.041]],79)
    f.rod(blend(elbow,wrist,.756),blend(elbow,wrist,.798),.057,141)
    f.ball(wrist,.048,151)
  }
  const neck=shirt(.018,.573,0)
  const skull=project(neck,yaw+.105*sin(t*2.6),-(lean+.15+.206*squeeze))
  f.rod(shirt(0,.459,0),skull(.017,.075,0),.075,106)
  f.lathe(skull(.011,.009,0),skull(.016,.254,0),[[0,.056,.069],[.28,.097,.099],[.65,.108,.117],[.89,.101,.101],[1,.054,.062]],134,11,forward)
  for(const side of sides)f.ball(skull(-.017,.117,.101*side),.027,116)
  f.rod(skull(.105,.129,0),skull(.145,.096,0),.018,135)
  f.lathe(skull(0,.144,0),skull(.011,.264,0),[[0,.133,.143],[.516,.131,.141],[.862,.115,.098],[1,.012,.014]],45,10,forward)
  f.box(.134,.165,0,.164,.018,.172,37,skull)
  f.box(.125,.217,0,.027,.039,.066,174,skull)
}
