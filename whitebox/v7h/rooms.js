const sides=[-1,1]
function ramp(b,x,y,z,n,direction='N',width=2.2,step=.31,h=.17){
 const a=direction==='N'||direction==='S',s=direction==='S'||direction==='E'?1:-1
 for(let i=0;i<n;i++){
  const l=step*(i+.5)*s
  b.box(x+(a?0:l),y+h*(i+1)*.5,z+(a?l:0),a?width:step,h*(i+1),a?step:width,i%2?'white':'chalk')
 }
 for(const side of sides){
  const dx=side*width*.485,at=(u,k)=>[x+(a?dx:u*n*step*s),y+n*h*u+k,z+(a?u*n*step*s:dx)]
  for(let j=0;j<=4;j++)b.rod(...at(j/4,0),...at(j/4,1),.038,'steel')
  for(const t of [.53,1])b.rod(...at(0,t),...at(1,t),.048,'steel')
 }
}
function rail(b,x,z,x1,z1,y=0){
 const n=Math.ceil(Math.hypot(x1-x,z1-z)/1.65)
 for(let i=0;i<=n;i++){let u=i/n;b.cyl(x+(x1-x)*u,y+.51,z+(z1-z)*u,.043,1.02,'steel')}
 for(const h of [.48,1.02])b.rod(x,y+h,z,x1,y+h,z1,.048,'steel')
}
function chair(b,x,z){
 b.box(x,.46,z,.62,.1,.57,'stone');b.box(x,.74,z+.235,.62,.53,.09,'white')
 b.cyl(x,.24,z,.06,.46,'steel');b.cyl(x,.052,z,.255,.085,'steel',8)
}
function table(b,x,z,w=1.82){
 b.box(x,.79,z,w,.088,.88,'chalk')
 for(const s of sides)b.box(x+s*(w/2-.13),.38,z,.11,.76,.75,'stone')
 b.box(x-.3,1.11,z-.045,.58,.56,.48,'stone');b.box(x-.3,1.14,z+.207,.49,.37,.04,'dark')
 b.box(x+.39,.87,z,.51,.073,.34,'white')
 chair(b,x,z+1)
}
function file(b,x,z,a=0,h=2,c='white'){
 const s=Math.sin(a),u=Math.cos(a)
 b.box(x,h/2,z,1.16,h,.67,c,a)
 for(let j=0;j<4;j++){
   b.box(x+.35*s,h*(j+.5)/4,z+.35*u,1.11,h*.228,.033,'stone',a)
   b.box(x+.39*s,h*(j+.6)/4,z+.39*u,.32,.065,.044,'steel',a)
 }
}
function elevator(r,b){
 const Z=r.d/2
 // The through-car must clear both door reveals over its entire travel.
 // In building space the cabin runs from 18.48 to 22.18 along Z.
 b.box(0,-.12,Z+.19,2.6,.24,.38,'steel')
 for(const s of sides)b.box(s*.445,.044,Z-1.095,.075,.018,2.92,0x85867c)
 b.animate('ride-H',b=>{
 b.box(0,-.205,Z+2.23,3.82,.41,3.70,'steel')
 b.box(0,.01,Z+2.23,3.44,.04,3.69,0xd9d8cd)
 for(const s of sides){
   b.box(s*1.80,1.256,Z+2.23,.19,2.512,3.68,'stone')
   for(const i of [0,1])b.box(s*1.646,.92,Z+1.24+i*1.707,.099,.12,1.416,'steel')
   b.box(s*1.635,1.1,Z+3.46,.12,.47,.31,'dark')
   b.box(s*1.561,1.12,Z+3.46,.1,.18,.12,'orange')
   b.box(s*1.29,1.23,Z+3.959,.82,2.46,.21,'white')
   b.box(s*.445,.044,Z+2.146,.075,.018,3.438,0x85867c)
   b.box(0,.068,Z+3.681+s*.03,2.05,.027,.042,'dark')
   b.animate('rear',t=>{
    t.box(s*.425,1.2,Z+3.792,.849,2.4,.09,'steel')
    t.box(s*.425,1.34,Z+3.727,.76,1.91,.04,'glass')
   },(obj,p)=>obj.position.x=s*p*.851)
 }
 },(obj,p)=>obj.position.y=p)
 b.pin('rear',0,1.45,Z+3.8)
}
export function decorate(r,b){
 const X=r.w/2,Z=r.d/2,H=r.h,pi=Math.PI,id=r.id;
 const box=b.box,rod=b.rod,cyl=b.cyl
 if(id==='front'){elevator(r,b);return}
 if(id==='desk'){
   // Leave a two-way lane in front of the duplicating-room doorway.
   box(-2.71,.5,-1.6,3.46,1,1.08,'white');box(-2.71,1.055,-1.6,3.55,.115,1.18,'accent')
   box(-4,.53,-2.9,.72,1.06,1.78,'stone');box(-2.71,1.59,-1.64,3.33,.96,.095,'glass')
   for(let j=0;j<5;j++)box(-4.37+j*.83,1.64,-1.65,.061,1.16,.14,'white')
   box(-2.71,2.22,-1.64,3.44,.17,.23,'white')
   box(-2.9,1.134,-1.24,.43,.045,.31,'chalk',.28)
   chair(b,-2,-2.96)
   for(let i=0;i<4;i++){file(b,2.16+i*1.19,-Z+.6,0,1.72);chair(b,2.1+i*.76,Z-1)}
   for(const s of sides)for(let k of sides)box(s*4.78,1.48,k*2.6,.47,2.96,.47,'chalk')
 }
 if(id==='copy'){
   for(const s of sides){table(b,3.78*s,-3.82);table(b,3.78*s,2.94)}
   box(1.84,.64,-.07,1.22,1.28,.97,'stone');box(1.84,1.306,-.07,1.29,.09,1.02,'white')
   box(1.92,1.38,-.07,1,.078,.68,'dark')
   for(let i=0;i<4;i++){
     box(-4.35,.037,-2.24+i*1.48,4.08,.025,.05,'steel')
   }
   b.animate('room',c=>{
     for(let i=0;i<4;i++)file(c,-5.37,-1.79+i*1.195,pi/2,2.28,'white')
     for(let i=0;i<2;i++)table(c,-1.8,1.78*i-1.7)
   },(g,p)=>{g.visible=p<.5})
   b.animate('room',c=>{
     for(let i=0;i<4;i++)file(c,-1.8,-1.79+i*1.195,pi/2,2.25,'white')
     table(c,1.62,-3.82);table(c,1.62,2.94)
     for(let j=0;j<3;j++)c.box(-4.14,.064,-.6+j*.54,.3,.02,.43,'chalk',.2*j)
   },(g,p)=>{g.visible=p>=.5})
   b.pin('room',-5.4,1.65,0)
 }
 if(id==='wet'){
   box(0,.032,0,r.w-.54,.058,r.d-.54,0x9bc2bd)
   for(let i=0;i<3;i++)for(const s of sides)for(let j=0;j<3;j++)if(s>0||i!==2)file(b,-3.28+3.19*i,s*(1.9+j*1.22),pi/2,1.88)
 }
 if(id==='linen'){
   for(let i=0;i<3;i++){box(-3.15+3*i,.51,.91,1.55,1,.82,'stone')
   for(let j=0;j<3;j++)box(-3.15+3*i,1.081+j*.141,.91,1.37,.131,.72,'white')}
 }
 if(id==='west'||id==='gate'){
   // Paired fire doors, with a level circulation aisle between the short
   // return walls. Both doors lead to built stairs beyond the slab edge.
   const west=id==='west', out=west?-1:1, signX=out*(X-.62)
   box(out*(X-1.28),.028,0,2.42,.035,1.86,'stone')
   for(const s of sides){
     box(signX,1.065,1.53*s,.18,2.13,.32,'white')
     box(signX-out*.116,1.545,1.53*s,.065,.236,.194,'accent')
     box(.48*s,1.09,s*2.15,4.83,2.18,.196,'white')
     box(.48*s,2.207,s*2.15,4.95,.069,.265,'stone')
     box(.48*s,.81,s*2.028,4.82,.139,.059,'steel')
     box(.48*s,.145,s*2.028,4.82,.231,.059,'stone')
   }
   // The western wall of the two vestibules stays clear all the way to
   // the side doors serving Waiting and the tea room.
   if(west){
     for(let j=0;j<4;j++)chair(b,-.61+j*.91,3.85)
     for(let j=0;j<3;j++)file(b,-2.39+j*1.22,-4.08,0,1.965)
     box(-.48,1.613,-2.04,2.43,.504,.073,'glass')
   }else{
     for(let i=0;i<3;i++){
       box(.43+i*1.15,1.1,4.067,1.11,2.2,.743,'stone')
       box(.43+i*1.15,1.15,3.678,1.033,1.979,.065,'white')
       box(.72+i*1.15,1.144,3.61,.062,.37,.087,'steel')
     }
     for(const z of [-3.4,-3.9])rod(-4.05,2.56,z,1.62,2.56,z,.109,'steel')
     for(const x of [-4.05,1.62])for(const z of [-3.4,-3.9])rod(x,2.56,z,x,.06,z,.109,'steel')
   }
 }
 if(id==='hall'||id==='back'){
  const near=id==='hall'?1.2:1.1
  for(const s of sides){
    const depth=Z-near-.12
    const wy=(s===1&&id==='hall'?1.15:H*.83)
    for(let i=0;i<6;i++){
     const w=(r.w-.4)/6,x=-X+.2+(i+.5)*w,z=s*(near+depth/2)
     box(x-w/2,wy*.5,z,.136,wy,depth,'white')
     if(id==='hall'&&i===4&&s<0)continue
     // Keep the north landing of D open from the door to the centre aisle.
     if(id==='back'&&i===5&&s<0)continue
     const hole=(s<0&&[2,4].includes(i))||s>0&&i===3
     if(!hole)box(x,wy*.5,s*near,w,wy,.16,'white')
     else box(x-w*.33,wy*.5,s*near,w*.34,wy,.16,'white')
     // Two existing gaps in the partitions now meet the service doors.
     if(id==='hall'&&hole)continue
     if(id==='hall'){if(i%2===0)table(b,x,z-.33);else file(b,x,z,0,1.85)}
     else if(s>0)box(x,1,z,w*.66,2,.86,'stone')
    }
  }
  if(id==='back'){
   for(const x of [-7,-2,4]){box(x,.77,-1.02,.88,.57,.09,'dark');for(let j=0;j<5;j++)box(x,.56+j*.098,-.952,.89,.035,.033,'steel')}
   box(1.4,1.88,-1.03,.44,.17,.25,'red')
   for(let k=0;k<3;k++)rod(-X+.2,.65+k*.41,-Z+.39,X-4.37,.65+k*.41,-Z+.39,.12,'steel')
  }
 }
 if(id==='lane'||id==='well'){
  const training=id==='lane'
  box(0,-2.34,0,r.w,.38,r.d,'stone')
  box(0,-2.14,0,r.w-.16,.06,r.d-.12,0xc6dfdb)
  if(training){
   const zz=(2.4-3.2)*7.2
   for(let i=0;i<5;i++){
     let z=-2.81+i*2.8
     box(0,-2.095,z,23.6,.027,.135,'dark')
     for(const s of sides)box(11.7*s,-2.092,z,.15,.025,1.37,'dark')
     box(-13.5,.23,z,.8,.46,.8,'white')
     box(-13.5,.5,z,.93,.08,.88,'steel')
   }
   box(-14.34,-1,0,3,2.06,r.d-.12,'white')
   box(0,-1,Z-1.58,r.w-.1,2.06,3,'white')
   box(0,-1,-Z+1.24,r.w-.1,2.06,2.42,'white')
   box(14.09,-1,5.58,3.48,2.06,11.52,'white')
   ramp(b,14.19,-2.105,zz+1.35,13,'S',2.52,.316,.162)
   for(let j=0;j<5;j++)box(-8.2+j*4.15,.015,-Z+1.4,.081,.05,1.37,'steel')
   rail(b,-11.86,-Z+2.21,-1.38,-Z+2.21);rail(b,1.38,-Z+2.21,10.92,-Z+2.21)
   ramp(b,0,-2.104,-Z+6.55,13,'N',2.36,.316,.162)
  }else{
   // Shallow remnant below the last tread makes the changed waterline legible.
   box(0,-2.043,0,r.w-.15,.088,r.d-.21,0xa1cecc)
   for(let j=0;j<12;j++)box(-X+1.7+j*1.08,-1.992,0,.48,.01,.1,0x709799)
   for(const s of sides)box(0,-1.06,s*(Z-.97),r.w-.16,2.18,1.86,'white')
   box(X-1.32,-1.02,0,2.54,2.12,r.d-.3,'white')
   ramp(b,X-6.46,-2.105,0,13,'E',2.85,.306,.162)
   for(const s of sides){
     box(-X,.99,s*(1.76),.7,3.94,.61,'white')
     for(let j=0;j<6;j++)box(-X+.53,-.13-j*.345,s*1.86,.7,.055,.068,'steel')
   }
   // The silt keeps both tracks as the water recedes.
   for(const s of sides)for(let i=0;i<12;i++){
     const x=-X+.29+i*.76,z=s*.36+.085*Math.sin(i*.64)
     box(x,-1.984,z,.66-.06*(i%4),.014,.075,0x637a77,.03*Math.cos(i))
   }
   // Sill is below the surrounding deck. Water conceals the passage.
   box(-X,.52,0,.72,1.51,3.21,'white')
   for(let j=0;j<10;j++){
    const u=(j-4.5)*.309
    const drop=.28*(1-Math.sqrt(1-(u/1.57)**2))
    box(-X,-.25-drop/2,u,.72,.04+drop,.31,'stone')
   }
   box(-X,1.32,0,.83,.142,4.19,'stone')
   for(let i=0;i<5;i++)box(-X,1.414,-1.32+i*.66,.64,.04,.3,'accent')
   b.animate('drain',g=>{
    g.box(0,0,0,r.w-.08,.084,r.d-.14,0x53adb1)
    for(let i=0;i<15;i++)g.box(-6+Math.sin(i*5.2)*2.63,.051,(i%7-3)*1.12,.84+(i%5)*.29,.019,.039,0x9ad5cc)
   },(g,p)=>{g.position.y=-.082-1.914*p;g.visible=p<.968})
   rail(b,-X+1,-Z+1.78,X-3,-Z+1.78)
   b.pin('drain',-X,-.01,0)
  }
 }
 if(id==='lock'){
  for(let s of sides)for(let j=0;j<6;j++){
   let x=-6.6+1.18*j,z=s*3.34
   box(x,.99,z,1.08,1.98,.92,'white')
   box(x,1.04,z-.48*s,.98,1.81,.053,j===4&&s===1?'accent':'stone')
   for(let i=0;i<3;i++)box(x,1.57+i*.103,z-.522*s,.58,.034,.042,'steel')
  }
  for(let j=0;j<3;j++)box(-6.29+j*2.9,.26,.14,2.61,.52,.66,'stone')
  box(4.37,.62,-2,1.46,1.24,1.4,'stone')
  cyl(4.37,1.53,-2,.153,.62,'steel')
  for(let i=0;i<12;i++){
    let a=i*pi/6,k=a+pi/6
    rod(4.37+Math.cos(a)*.7,1.87,-2+Math.sin(a)*.7,4.37+Math.cos(k)*.7,1.87,-2+Math.sin(k)*.7,.08,'orange')
    if(i%3===0)rod(4.37,1.87,-2,4.37+Math.cos(a)*.71,1.87,-2+Math.sin(a)*.71,.061,'orange')
  }
  b.pin('valve',4.37,1.89,-2)
 }
 if(id==='sun'||id==='moon'){
   const u=X-2.7,v=Z-2.36
   box(0,.035,0,2*u,.07,2*v,'water')
   for(const s of sides){
     box(0,.08,s*v,u*2,.17,.27,'chalk');box(s*u,.08,0,.27,.17,v*2,'chalk')
     for(let i=0;i<4;i++)box(s*(X-1.37),1.95,(i-1.5)*v*.59,.79,3.9,.76,'white')
   }
   for(let i=0;i<20;i++)box(Math.cos(i*57)*u*.74,.083,Math.sin(i*12)*v*.89,1.6,.024,.053,0xa8d9d7)
   for(let i=0;i<4;i++)box(-u+1, .093+i*.12,-v+.47+i*.34,2,.14,.37,'chalk')
   if(id==='moon')for(let s of sides)rail(b,s*1.33,0,s*1.33,v+.3)
 }
 if(id==='columns'){
   box(0,.017,0,r.w-.42,.09,r.d-.43,'water')
   for(let i=0;i<9;i++)for(let s of sides){
     let x=-13+i*3.25,z=s*2.62
     box(x,2.01,z,.88,4,.88,'white');box(x,4,z,1.35,.26,1.35,'chalk')
   }
 }
 if(id==='deck'){
   ramp(b,-3.17,.021,-1.62,16,'E',2.46,.34,.169)
   box(5.61,1.3475,-2.70,6.72,2.695,6.12,'white')
   box(-3.125,2.54,-4.1,10.75,.31,2.82,'stone')
   rail(b,-8,-5.31,4.53,-5.31,2.71);rail(b,7.47,-5.31,8,-5.31,2.71);rail(b,-8,-2.87,-3,-2.87,2.71)
 }
 if(id==='bay'){
   for(let i=0;i<4;i++)for(const z of [-6.65,-2.45,2.51,7.31]){
     let x=-9.6+i*5.14
     box(x,1.6,z,.66,3.2,.66,'white');box(x,.5,z,.69,.97,.69,'accent')
     box(x,.96,z,.71,.09,.71,'dark')
   }
   for(let i=0;i<7;i++)box(-10.45+2.88*i,.04,5.73,.1,.018,4.82,'chalk')
   const z=(2.4-3.15)*7
   const sx=X-2.41
   box(sx,1.55,z,.29,3.1,6.6,'white')
   box(sx-.165,.47,z,.035,.73,6.6,'accent')
   box(sx-.18,2.29,z,.047,.62,2.22,'dark')
   for(let s of sides){
     rod(sx-4.6,.067,z-.41*s,sx-1.14,.067,z-.41*s,.032,'steel')
     rod(sx-1.14,.064,z-.41*s,sx-1.14,.064,z+4.06+.41*s,.032,'steel')
     rod(sx-1.14,.067,z+4.06+.41*s,sx+1.16,.067,z+4.06+.41*s,.032,'steel')
   }
   b.pin('trace',sx,2,z);
   const z2=(3.95-3.15)*7
   for(let s of sides)box(X,1.61,z2+s*2.68,.52,3.22,.27,'steel')
   box(X,3.23,z2,.78,.48,5.84,'dark')
   b.animate('shutter',g=>{
     g.box(X,-1.47,z2,.14,2.94,5.07,'stone')
     for(let i=0;i<20;i++)g.box(X,-.05-i*.146,z2,.183,.024,5.09,'steel')
     g.box(X,-2.95,z2,.25,.138,5.06,'orange')
   },(g,p)=>{g.position.y=3.02;g.scale.y=1-p*.96})
   b.pin('shutter',X,1.74,z2)
 }
 if(id==='switch'||id==='tv'){
  for(const s of sides)for(let j=0;j<5;j++)for(let k=0;k<3;k++)file(b,-10+4.56*j+k*1.18,s*3.67,s>0?pi:0,id==='tv'?2.22:1.76)
  if(id==='switch'){
    box(5,1.24,-1.53,2.74,2.48,.62,'steel');box(5,1.48,-1.2,2.49,1.67,.093,'stone')
    box(5,1.48,-1.14,.56,.91,.1,'dark')
    b.animate('shutter',c=>c.box(0,0,.28,.71,.22,.62,'orange'),(g,p)=>{g.position.set(r.x+5,1.52,r.z-1.05);g.rotation.x=.81-1.62*p})
    b.pin('switch',5,1.55,-.82)
  }else{
    table(b,5.7,-.2,3.32)
    box(5.25,1.49,-.16,1.49,1.33,.91,'dark');box(5.25,1.48,.31,1.22,.98,.08,'glass')
  }
 }
 if(id==='pipe')for(const s of sides){
   for(let k=0;k<3;k++){rod(-X+.55,.77+k*.96,s*(Z-1.04),X-.5,.77+k*.96,s*(Z-1.04),.24,k===1?'accent':'steel')}
   for(let i=0;i<6;i++)box(-11+i*4.28,1.5,s*(Z-1.4),.13,3,.18,'white')
 }
 if(id==='ramp'){
  for(let i=0;i<4;i++)for(const s of sides)box(-9.81+5.23*i,1.51,s*3.46,.61,3,.64,'white')
  for(const s of sides)for(let j=0;j<12;j++)box(-10.5+j*1.86,.035,s*1.24,.95,.03,.09,'chalk')
 }
 if(id==='clock'){
   // Level transfer at 00. The old stairs led up to a blank plinth and
   // obscured the only exit. The cart tracks continue from the car instead.
   for(const s of sides){
     box(-X+.215,1.25,s*1.48,.28,2.5,.22,'steel')
     box(-X+1.81,.027,s*.445,3.58,.025,.075,0x85867c)
   }
   box(-X+.215,2.54,0,.28,.19,3.18,'steel')
   box(-X+.28,2.58,0,.22,.2,.59,'dark')
   for(const s of sides)box(-X+.4,2.58,s*.095,.03,.106,.066,'orange')
   // Station clock and waiting bench against the rear wall.
   const z=-Z+.38
   b.rod(.5,2.19,z-.21,.5,2.19,z,.765,'dark')
   b.rod(.5,2.19,z,.5,2.19,z+.052,.69,'white')
   for(let i=0;i<12;i++){
     const t=i*Math.PI/6
     rod(.5+.51*Math.sin(t),2.19+.51*Math.cos(t),z+.058,.5+.606*Math.sin(t),2.19+.606*Math.cos(t),z+.058,.023,'dark')
   }
   rod(.5,2.19,z+.09,.98,2.06,z+.09,.024,'orange')
   rod(.5,2.19,z+.09,.21,2.28,z+.09,.039,'ink')
   box(.5,.47,z+.6,4.25,.14,.71,'stone')
   box(.5,.83,z+.264,4.25,.65,.123,'white')
   for(const s of sides)box(.5+1.68*s,.2,z+.6,.12,.4,.61,'steel')
 }
 if(id==='camera'){
   cyl(0,1.45,0,.11,.73,'dark')
   for(let i=0;i<3;i++)rod(Math.sin(i*2.095)*.82,0,Math.cos(i*2.095)*.82,0,1.63,0,.05,'dark')
   box(0,1.96,0,1.15,.57,.67,'white')
   box(.64,1.96,0,.25,.49,.56,'dark')
   rail(b,-4,3,4,3)
 }
 if(id==='cord'){
  for(const s of sides)rail(b,s*4.8,-2.93,s*4.8,3)
  rail(b,-4.8,3,4.8,3)
  for(const dx of [-.09,.09])rod(.36+dx,1.08,3,.36,.43,2.85,.029,'red')
  box(.36,.34,2.85,.18,.23,.044,'brass',.13)
  for(const angle of [0,2.095,4.19])for(let j=0;j<3;j++)
    box(.36+Math.sin(angle)*.82+j*.14,.012,1.08+Math.cos(angle)*.82,.12,.018,.045,'steel')
 }
}
