// Furniture is room-local. +Z is south. All openings and stairs linking plans
// are owned by the shell; the furnishings leave a clear route on both axes.
export function upstairs(r,b) {
  const X=r.w/2, Z=r.d/2, H=r.h, pi=Math.PI
  const box=(...p)=>b.box(...p), cylinder=(...p)=>b.cyl(...p), rod=(...p)=>b.rod(...p)
  const sides=[-1,1]
  // Rotate a whole assembly about its own footprint.
  function at(x,z,a=0){
    const c=Math.cos(a),s=Math.sin(a)
    return (u,y,v,w,h,d,col='white',angle=0)=>box(x+c*u+s*v,y,z+c*v-s*u,w,h,d,col,a+angle)
  }
  function chair(x,z,a=0,col='stone',plinth=true){
    const q=at(x,z,a)
    if(plinth)q(0,.20,0,.35,.4,.36,'steel')
    q(0,.445,0,.50,.12,.48,col)
    q(0,.65,.216,.50,.49,.068,col)
  }
  function trestle(x,z,w,d,a=0,h=.76){
    const q=at(x,z,a)
    q(0,h-.046,0,w,.092,d,'chalk')
    for(const sign of sides)q((w/2-.145)*sign,(h-.092)/2,0,.09,h-.092,d-.12,'stone')
    return q
  }
  function cart(x,z,a=0,linen=false) {
    const q=at(x,z,a)
    q(0,.12,0,1.18,.15,.62,'dark')
    q(0,.51,0,1.2,.66,.68,'steel')
    q(0,.835,0,1.27,.045,.73,'stone')
    q(0,.861,0,1.11,.018,.6,'dark')
    for(const v of sides)q(.65,.616,v*.284,.04,.90,.04,'steel')
    q(.65,1.07,0,.04,.04,.62,'steel')
    for(const u of sides)q(.265*u,.91,0,.49,linen?.28:.19,.52,'white')
    if(linen)q(-.26,1.12,0,.45,.17,.44,'chalk')
    else q(.17,1.11,.03,.44,.22,.34,'stone',-.19)
  }
  function bench(x,z,a=0){
    const q=at(x,z,a)
    for(const s of sides)q(s*1.05,.21,0,.22,.42,.54,'stone')
    q(0,.473,0,2.84,.106,.57,'steel')
    q(0,.744,.257,2.84,.43,.07,'steel')
    for(const s of sides)q(s*1.05,.6,.253,.068,.64,.07,'dark')
  }
  function rail(x,z,xx,zz,y=0,yy=y){
    const n=Math.ceil(Math.hypot(xx-x,zz-z)/1.28)
    for(let i=0;i<=n;i++){
      const t=i/n
      cylinder(x+t*(xx-x),y+t*(yy-y)+.49,z+t*(zz-z),.029,.98,'steel',8)
    }
    for(const h of [.48,1])rod(x,y+h,z,xx,yy+h,zz,h>.9?.047:.024,'steel')
  }
  function flight(start,z,dir,n,rise,width,step=.30){
    // One solid per step with both handrails following the pitch.
    for(let i=0;i<n;i++){
      const h=rise*(i+1)/n
      box(start+(i+.5)*dir*step,h/2,z,step+.002,h,width,i===n-1?'stone':'white')
    }
    for(const side of sides)rail(start,z+side*(width/2-.07),start+n*dir*step,z+side*(width/2-.07),rise/n,rise)
  }
  function cubbies(x,z,w,a=0){
    const q=at(x,z,a)
    q(0,1.095,0,w,2.19,.50,'stone')
    q(0,1.39,.256,w-.12,1.46,.025,'steel')
    for(let i=0;i<6;i++)q(0,.653+i*.298,.29,w-.065,.034,.092,'chalk')
    for(let i=1;i<Math.ceil(w/.52);i++)q(w*(i/Math.ceil(w/.52)-.5),1.39,.292,.04,1.49,.074,'white')
    q(0,2.21,0,w+.05,.055,.53,'white')
  }
  switch (r.id) {
    case 'post': {
      for (const side of sides){
        cubbies(2.75*side,-Z+.5,4.87)
        for(const sz of sides){
          const x=3.024*side,z=sz*3.97
          const q=trestle(x,z,3.14,1.28)
          q(0,.983,0,3.08,.446,.056,'stone')
          for(const sign of sides){
            q(sign*.58,.84,-.33,.54,.16,.4,'stone')
            q(sign*1.2,.982,-.27,.52,.444,.454,'white')
            q(sign*1.2,1.207,-.27,.122,.012,.46,'steel')
            chair(x+.78*sign,z+.98)
          }
        }
        box(side*(X-.49),.86,3.91,.60,1.72,3.68,'stone')
        box(side*(X-.49),1.74,3.91,.64,.06,3.72,'chalk')
      }
      cart(-2.15,-1.96,.46)
      cart(-3.74,6.47,-.09)
      break
    }
    case 'claim': {
      for(const side of sides)for(const sz of sides){
        for(let i=0;i<3;i++){
          const x=side*(1.95+i*1.78),z=4.03*sz
          box(x,.085,z,.84,.17,4.3,'steel')
          box(x,1.19,z,.805,2.07,4.24,'white')
          box(x,2.263,z,.85,.085,4.30,'chalk')
          for(let k=0;k<4;k++) {
            box(x,.48+k*.482,z-2.125*sz,.752,.445,.04,'stone')
            box(x,.55+k*.482,z-2.158*sz,.22,.044,.05,'steel')
          }
          // The ledger aisles carry their own track, below the rolling banks.
          for(let s of sides)box(x+s*.32,.021,z,.064,.042,4.68,'steel')
        }
        const t=trestle(3.52*side,7.13*sz,3.81,.81)
        t(.55,.828,0,1.04,.136,.43,'stone')
      }
      break
    }
    case 'med': {
      for(const s of sides){
        for(let k=0;k<3;k++){
          const x=3.35-3.38*k
          const q=at(x,(Z-2.01)*s)
          for(let u of sides)q(0,.25,u*.77,.73,.5,.075,'steel')
          q(0,.53,0,1.04,.13,2.26,'steel')
          q(0,.693,0,.971,.2,2.15,'chalk')
          q(0,.83,s*.68,.68,.112,.46,'white')
          q(0,.799,s*1.07,1.065,.66,.055,'stone')
          q(0,.81,-s*.53,.982,.068,.55,'stone')
          q(1.02,.432,s*.74,.57,.864,.62,'white')
          if(k) {
            q(1.68,1.04,-s*.5,.06,2.08,4.18,'stone')
            q(1.68,2.1,-s*.5,.108,.065,4.24,'white')
          }
        }
        box(X-.644,.502,3.59*s,.84,1.01,4.21,'stone')
        box(X-.644,1.041,3.59*s,.91,.069,4.23,'chalk')
      }
      // Blank sealed opening behind the trolley for the later ward wing.
      box(X-.24,1.118,0,.125,2.236,1.94,'steel')
      for (const s of sides)box(X-.315,1.108,.457*s,.031,2.185,.887,'white')
      box(X-.344,1.83,0,.036,.26,.92,'glass')
      box(X-.372,1.83,0,.039,.202,.052,'steel')
      box(X-.373,1.83,0,.039,.052,.199,'steel')
      cart(X-1.16,-.45,pi/2,true)
      break
    }
    case 'north': {
      box(0,1.675,Z-.265,5.77,1.646,.115,'steel')
      box(0,.847,Z-.356,5.9,.062,.25,'white')
      for (const s of sides){
        for (const row of sides) {
          const x=s*3.38,z=row*2.70
          const q=trestle(x,z,3.78,.717)
          q(0,.47,.24,3.59,.47,.045,'stone')
          for(let i=-1;i<=1;i++){
            chair(x+i*1.2,z-.65,pi)
            if((i+row+3)%2)q(i*1.2,.786,-.022,.38,.05,.282,'stone',.12)
          }
        }
      }
      trestle(0,Z-1.55,2.42,.77)
      // The second, unpainted leaf is a future wing rather than a circulation port.
      box(-X+.218,1.115,0,.092,2.23,1.56,'stone')
      box(-X+.279,.08,0,.037,.16,1.5,'accent')
      break
    }
    case 'pbx': {
      for(const s of sides)for(const sz of sides){
        const z=2.62*sz
        for(let i=0;i<5;i++){
          const x=s*(2.25+i*.88)
          box(x,.066,z,.847,.132,.95,'dark')
          box(x,1.245,z,.862,2.27,.915,'stone')
          box(x,2.412,z,.883,.067,.983,'white')
          box(x,1.19,z-sz*.466,.722,1.85,.04,'steel')
          for(let k=0;k<6;k++)box(x,.48+k*.303,z-sz*.492,.69,.041,.026,'white')
          box(x,2.61,z,.135,.397,.151,'steel')
        }
        box(4.01*s,2.855,z,4.62,.112,.45,'steel')
        box(4.01*s,2.92,z,4.58,.024,.22,'stone')
      }
      for (const s of sides)box(5.99*s,2.848,0,.45,.126,4.78,'steel')
      const t=trestle(-3.51,-Z+.85,3.12,.91)
      t(0,1.02,0,1.31,.52,.66,'stone')
      t(0,1.28,0,.84,.039,.49,'glass')
      t(0,1.07,.38,.423,.067,.102,'white')
      t(0,.55,.464,.39,1.1,.029,'chalk')
      t(0,.025,.94,.39,.041,.96,'chalk')
      break
    }
    case 'south': {
      // The two return walls define a stair lobby. F begins at the
      // east threshold; no half-flight remains inside the room.
      for(const s of sides){
        box(.35*s,1.195,2.365*s,4.36,2.39,.257,'white')
        box(.35*s,2.398,2.365*s,4.46,.083,.327,'stone')
        box(.35*s,.692,2.218*s,4.26,.214,.092,'steel')
        box(.35*s,1.573,2.211*s,2.365,.685,.076,'glass')
        bench(-.78*s,4.497*s,s>0?0:pi)
        cart(s*3.63,s*3.66,pi/2,true)
      }
      box(X-1.385,.033,0,2.541,.045,1.967,'stone')
      break
    }
    case 'party': {
      const z=-Z+1.31
      box(0,.164,z,8.32,.328,2.18,'stone')
      box(0,.08,z+1.265,4.6,.16,.35,'white')
      box(0,1.9,-Z+.29,6.91,2.36,.11,'steel')
      box(0,1.9,-Z+.361,6.63,2.08,.075,'chalk')
      const table=trestle(0,z+.32,4.64,.84,0,1.093)
      table(0,.731,.22,4.43,.687,.061,'white')
      for (let i=0;i<3;i++)cylinder(0,1.19+.19*i,z+.32,.34-.07*i,.19,i===1?'accent':'chalk')
      for(const s of sides) {
        cylinder(s*1.72,1.41,z+.32,.081,.61,'steel')
        for(const xx of [3.44,7.01])for(const zz of [-1.71,2.61]){
          const x=xx*s
          cylinder(x,.38,zz,.23,.76,'stone')
          cylinder(x,.777,zz,1.015,.091,'chalk')
          cylinder(x,.944,zz,.14,.252,'stone')
          for (let i=0;i<6;i++) {
            const a=pi*i/3
            chair(x+1.31*Math.sin(a),zz+1.31*Math.cos(a),a)
          }
        }
      }
      break
    }
    case 'guest': {
      // Leave a second, transverse passage at the NE end to reach the
      // daylight opening into 188. The south row faces the main corridor.
      function cell(x,z,w,d,side,endPanel) {
        const roomFront=z-side*d*.5
        box(x,1.37,roomFront,w,2.74,.13,'white')
        box(x-w/2+.065,1.37,z,.13,2.74,d,'white')
        if(endPanel) box(x+w/2-.065,1.37,z,.13,2.74,d,'white')
        const doorX=x-w*.24
        box(doorX,1.125,roomFront-side*.081,1.11,2.25,.058,'steel')
        box(doorX,1.075,roomFront-side*.123,.955,2.145,.05,'stone')
        box(doorX+.33,.98,roomFront-side*.17,.139,.096,.061,'dark')
        box(doorX,1.57,roomFront-side*.166,.35,.155,.051,'steel')
        box(x+.72,1.72,roomFront-side*.17,.31,.46,.167,'chalk')
        const head=z+side*(d/2-.32),cx=x+.27
        box(cx,.574,head,2.11,1.148,.115,'stone')
        box(cx,.219,head-1.13*side,1.83,.438,2.11,'stone')
        box(cx,.561,head-1.13*side,1.851,.246,2.108,'chalk')
        box(cx,.705,head-1.73*side,1.89,.067,.67,'white')
        for(const s of sides)box(cx+.421*s,.759,head-.426*side,.729,.159,.489,'white')
        box(cx-1.265,.306,head-.364*side,.526,.612,.542,'stone')
        cylinder(cx-1.265,1.03,head-.364*side,.164,.219,'chalk',12)
        cylinder(cx-1.265,.791,head-.364*side,.034,.358,'steel',8)
        if(d>4.7)box(x+.468,.435,roomFront+side*.462,1.61,.87,.505,'stone')
      }
      for(let i=0;i<4;i++)cell((i-1.5)*4.59,6.17,4.59,5.36,1,i===3)
      for(let i=0;i<2;i++){
        cell(-7.298+3.662*i,-5.31,3.662,6.97,-1,i===1)
        cell(3.636+3.662*i,-3.612,3.662,3.65,-1,i===1)
      }
      box(0,.013,.816,r.w-.65,.026,1.975,'stone')
      for(const s of sides)box(0,.028,.816+s*.89,r.w-.65,.012,.05,'steel')
      cart(-6.47,2.78,.04,true)
      break
    }
    case 'court': {
      // Two retained storeys on the far faces. Recessed windows are clipped
      // off the near side to keep the ground plane legible in the model.
      function elevation(x,z,a,length,windows,upper){
        const q=at(x,z,a)
        q(0,1.73,0,length,3.46,.32,'white')
        if(upper){
          q(0,5.26,0,length,3.6,.32,'white')
          q(0,7.084,.04,length,.132,.398,'chalk')
          q(0,3.56,.083,length,.197,.484,'stone')
        }
        for(let i=0;i<windows;i++) {
          const u=length*((i+.5)/windows-.5)
          for(const y of upper?[1.76,5.24]:[1.76]){
            q(u,y,.17,2.039,1.932,.085,'steel')
            q(u,y,.218,1.85,1.75,.05,'glass')
            q(u,y,.248,.049,1.83,.058,'white')
            q(u,y+.493,.254,1.94,.055,.057,'white')
            q(u,y-.976,.21,2.20,.123,.361,'chalk')
          }
        }
      }
      elevation(0,-Z+.27,0,r.w-.21,6,true)
      elevation(-X+.27,-1.507,pi/2,12.19,4,true)
      elevation(X-.27,-4.68,-pi/2,5.85,2,false)
      elevation(X-.27,4.68,-pi/2,5.85,2,false)
      // Stone joint lines and a dark, narrow perimeter gutter.
      for(let side of sides) {
        box(side*(X-1.035),.013,0,.123,.026,r.d-2,'steel')
        box(0,.013,side*(Z-1.035),r.w-2.19,.026,.123,'steel')
        for(const s of sides) {
          bench(6.25*side,3.509*s,side*pi/2)
          const x=side*6.35,z=s*1.86
          cylinder(x,.89,z,.043,1.78,'steel',10)
          cylinder(x,1.88,z,.171,.32,'chalk',12)
          cylinder(x,.082,z,.14,.164,'stone',12)
        }
        const x=side*6.06,z=-5.966
        box(x,.342,z,2.802,.684,.92,'stone')
        box(x,.738,z,2.885,.11,.98,'chalk')
        box(x,.819,z,2.61,.08,.8,'steel')
        for (let i=-2;i<=2;i++){
          const h=i%2?.4:.52
          cylinder(x+i*.485,.86+h/2,z,.246,h,'white',8)
        }
      }
      break
    }
    case 'front': {
      // Two-height front desk. Its long arm faces the south lift door.
      const x=5.11,z=-2.44
      const counter=at(x,z)
      counter(0,.059,0,6.44,.118,.78,'steel')
      counter(0,.591,0,6.52,.947,.824,'stone')
      counter(0,1.101,0,6.67,.086,.899,'chalk')
      counter(0,.88,.422,6.45,.045,.047,'white')
      counter(-2.845,.538,-1.596,.836,1.076,2.33,'stone')
      counter(-2.845,1.101,-1.643,.923,.086,2.37,'chalk')
      counter(0,.779,-.66,4.61,.099,.474,'white')
      // Desk phone, open ledger and the service bell from the investigation.
      counter(1.726,1.234,.02,.361,.178,.30,'dark')
      counter(1.726,1.322,-.043,.501,.059,.093,'steel')
      for (const s of sides)counter(1.726+s*.208,1.298,-.046,.124,.099,.127,'dark')
      counter(-.86,1.164,.021,.662,.042,.371,'steel',.105)
      for (const s of sides)counter(-.86+s*.151,1.19,.021-s*.016,.292,.028,.336,'chalk',.105)
      cylinder(x-1.85,1.176,z,.123,.065,'steel')
      cylinder(x-1.85,1.252,z,.096,.10,'white')
      cylinder(x-1.85,1.325,z,.032,.048,'steel')
      cubbies(5.031,-Z+.48,6.34)
      for (const s of sides) {
        bench(-5.68,5.73*s,s===1?0:pi)
        bench(-7.82,4.20*s,-pi/2)
        trestle(-5.68,4.221*s,2.17,.883,0,.465)
        chair(-3.44,4.21*s,pi/2,'white')
        cylinder(-8.07,.424,5.92*s,.396,.848,'stone')
        cylinder(-8.07,1.122,5.92*s,.316,.574,'white',8)
      }
      cart(7,4.99,.231)
      cart(5.21,5.21,-.051)
      break
    }
    case 'bridge': {
      // Visitor stairs lead to a raised walkway. The central open lawn below
      // it retains the footprint of the engineering rooms.
      flight(-6.08,0,1,16,2.4,2.74,.334)
      const y=2.4,xx=-6.08+16*.334
      box(xx+1.5,y-.121,0,3,.242,12.282,'white')
      for (let s of sides){
        box(-3.76,y-.121,s*4.79,2*(xx+3.76),.242,2.704,'white')
        rail(xx,1.4*s,xx,3.438*s,y)
        rail(-6.78,3.438*s,xx,3.438*s,y)
        rail(-6.78,3.438*s,-6.78,6.141*s,y)
        rail(-6.78,6.141*s,xx+3,6.141*s,y)
        for(let col of [xx+.295,xx+2.705,-6.31]){
          box(col,1.077,s*4.736,.37,2.154,.37,'stone')
        }
      }
      rail(xx+3,-6.14,xx+3,6.14,y)
      break
    }
    case 'linen': {
      for (const s of sides)for (const sign of sides) {
        const x=s*4.308,z=sign*5.93
        for (const u of sides)box(x+2.31*u,1.04,z,.069,2.08,1.10,'steel')
        for(let j=0;j<4;j++) {
          box(x,.209+j*.585,z,4.55,.079,1.082,'stone')
          if(j===3)break
          for(let i=0;i<5;i++){
            const h=.24+((j+i)%3)*.057
            box(x+(i-2)*.839,.249+j*.585+h/2,z,.736,h,.947,'chalk')
          }
        }
      }
      for(let i=-1;i<=1;i++)cart(i*2.21,-3.11,.125*i,true)
      for (let i=-1;i<=1;i++){
        const x=4.42*i,z=3.29
        const q=trestle(x,z,3.392,1.227,0,.95)
        for(let s of sides)q(.977*s,1.09,0,1.04,.28,.828,'white')
      }
      break
    }
  }
}
