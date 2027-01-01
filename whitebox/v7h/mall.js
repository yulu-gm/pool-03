import {Quaternion,Vector3} from 'three'
// White-card inserts for the three Tideline levels. Dimensions in metres,
// measured from the centre of each room. Perimeter openings belong to the shell.
export function mall(r,b) {
  const X=r.w/2, Z=r.d/2, H=r.h, box=(...a)=>b.box(...a), drum=(...a)=>b.cyl(...a), rod=(...a)=>b.rod(...a);
  const light='chalk', ivory='white', mid='stone', trim='steel', deep='dark', frost='glass', mark='accent';
  const pair=[-1,1];
  function pier(x,z,size=.58){
    box(x,H/2,z,size,H,size,ivory);
    box(x,.17,z,size+.09,.34,size+.09,mid);
    box(x,H-.14,z,size+.34,.28,size+.34,light);
  }
  function trough(x,z,w,d) {
    box(x,.13,z,w-.1,.26,d-.1,mid);
    box(x,.35,z,w,.24,d,ivory);
    box(x,.486,z,w-.08,.032,d-.08,light);
  }
  function bank(x,z,w,h=.98) {
    box(x,.065,z,w-.16,.13,.72,trim);
    box(x,(h+.03)/2,z,w-.09,h-.23,.81,mid);
    box(x,h-.068,z,w,.136,.9,light);
  }
  function register(x,z,h=.98) {
    box(x,h+.065,z,.59,.13,.41,trim);
    box(x,h+.29,z-.08,.46,.32,.21,ivory);
    box(x,h+.295,z+.033,.38,.24,.023,deep);
  }
  function rack(x,z,w,h) {
    box(x,h*.5,z,w,h,.49,mid);
    box(x,.1,z+.025,w,.2,.6,trim);
    for(let j=0;j<4;j++) box(x,.28+j*(h-.33)/3,z+.2,w+.04,.068,.3,light);
    for(let j=-1;j<=1;j++) box(x+j*(w-.06)*.5,h*.5,z+.24,.063,h,.19,ivory);
  }
  function figure(x,z,y) {
    // A small articulated fitting dummy, with a pinned head and jointed arms.
    drum(x,y+.031,z,.31,.062,mid,12);
    for(const s of pair) {
      rod(x+s*.09,y+.88,z,x+s*.135,y+.07,z+s*.045,.068,light);
      rod(x+s*.184,y+1.373,z,x+s*.253,y+.817,z+.052,.048,light);
    }
    box(x,y+.931,z,.314,.216,.203,ivory);
    box(x,y+1.199,z,.352,.376,.22,light);
    drum(x,y+1.427,z,.063,.098,mid,10);
    drum(x,y+1.575,z,.099,.227,light,10);
  }
  function frame(x,z,w,h) {
    box(x,h,z,w,.32,.37,trim);
    box(x,h,z+.2,w-.25,.22,.04,light);
    for(const s of pair)box(x+s*(w-.125)/2,h/2,z,.125,h,.19,ivory);
  }
  function sofa(x,z,s) {
    box(x,.12,z,2.51,.22,.84,trim);
    box(x,.31,z,2.82,.26,1,mid);
    box(x,.67,z+s*.409,2.8,.5,.19,ivory);
    for(const j of pair) {
      box(x+j*.59,.507,z-s*.085,1.161,.158,.77,light);
      box(x+j*1.302,.567,z-s*.084,.212,.306,.822,ivory);
    }
  }
  function curtain(x,z,w,h,c) {
    box(x,h*.5,z,w,h,.11,c);
    for(let i=0;i<8;i++)box(x+w*(i-3.5)/8,h*.5,z+.075,w*.065,h,.125,ivory);
  }
  if (r.id==='phone') {
    // M. Three-sided rim independent of the inclined handrails. Their
    // return lips leave the full width at the west approach unobstructed.
    function wellRail(x,z,u,v){
      const length=Math.hypot(u-x,v-z)
      const n=Math.ceil(length/1.27)
      for(let i=0;i<=n;i++){
        if(x===u&&(i===0||i===n))continue
        const a=x+(u-x)*i/n,c=z+(v-z)*i/n
        box(a,.553,c,.067,1.107,.067,trim)
        box(a,.044,c,.123,.084,.123,deep)
      }
      for(const h of [.132,.598,1.085])rod(x,h,z,u,h,v,h>1?.05:.032,h>1?deep:trim)
      box((x+u)/2,-.119,(z+v)/2,Math.abs(u-x)+.052,.238,Math.abs(v-z)+.052,mark)
    }
    for(const s of pair)wellRail(-4.05,-4.65+s*1.157,3.86,-4.65+s*1.157)
    wellRail(3.86,-5.807,3.86,-3.493)
    for(let i=0;i<2;i++)box(-4.19-i*.122,.009,-4.65,.047,.016,2.08,i?trim:mark)
    // Payphone, with a deep surround facing the passage from the garage.
    const x=-1.15,z=-Z+2.6;
    box(x,1.09,z,1.64,2.18,.26,mid);
    box(x,2.232,z+.32,1.69,.15,.99,ivory);
    for(const s of pair)box(x+s*.755,1.51,z+.392,.12,1.28,.71,frost);
    box(x,1.37,z+.254,.54,.84,.266,trim);
    box(x-.156,1.37,z+.415,.104,.5,.116,deep);
    box(x+.094,1.424,z+.406,.188,.236,.055,light);
    box(x,.871,z+.462,1.42,.066,.665,light);
    box(x,2.02,z+.176,1.35,.184,.093,mark);
    for(const s of pair){
      trough(s*3.3,Z-3.8,.77,3.3);
      pier(s*4.21,-Z+2.2);
    }
    return;
  }
  if (r.id==='foam') {
    // Nested octagons follow the original dry court. Keep four radial exits.
    drum(0,.025,0,3.76,.05,mid,8);
    drum(0,.056,0,3.59,.036,light,8);
    drum(0,.263,0,3.04,.414,mid,8);
    drum(0,.521,0,3.12,.108,light,8);
    drum(0,.582,0,2.784,.016,frost,8);
    drum(0,.77,0,.681,.37,trim,8);
    drum(0,1.012,0,.962,.116,ivory,8);
    drum(0,1.123,0,1.132,.106,light,8);
    drum(0,1.194,0,.954,.038,frost,8);
    drum(0,1.329,0,.166,.241,ivory,8);
    // A full-size concourse. All door, bench and handrail heights are independent
    // of the floor area, as are the original pool lip and the operating plate.
    const level=5.8, inner=14.48, front=10.7, end=17.3, side=13.8;
    const bronze=0xbb9f71, gunmetal=0x627574, moss=0x709286;
    // Fine terrazzo joints stop at the display windows and the fountain lip.
    for(let i=-12;i<=12;i++){
      const x=i*1.4;
      box(x,.0105,0,.017,.01,27.1,0xc2cfca);
    }
    for(let i=-9;i<=9;i++)box(0,.0125,i*1.4,33.72,.01,.017,0xc3cfc9);
    for(const s of pair){
      for(const off of [0,.2]){
        box(s*(13.45+off),.019,0,.07,.007,2*(9.36+off),off?bronze:mid);
        box(0,.019,s*(9.36+off),2*(13.45+off)-.07,.007,.07,off?bronze:mid);
      }
      for(const e of pair)box(s*13.55,.024,e*9.46,.67,.01,.67,trim,Math.PI/4);
    }
    for(const radius of [4.14,4.56]){
      for(let i=0;i<8;i++){
        const theta=(i+.5)*Math.PI/4, d=radius*Math.cos(Math.PI/8);
        box(Math.sin(theta)*d,.021,Math.cos(theta)*d,radius*.765,.009,radius>4.5?.16:.065,radius>4.5?mid:bronze,theta);
      }
    }
    // Recessed shop windows around the court with two-part headers, glazing bars
    // and interior ledges. Rotation is about the room-local Y axis.
    function windowRun(x,z,angle,length,panels,base=0,design=0){
      const s=Math.sin(angle),c=Math.cos(angle),w=length/panels;
      const pane=(u,h,t,a,b,d,tint)=>box(x+c*u+s*t,base+h,z-s*u+c*t,a,b,d,tint,angle);
      for(let i=0;i<panels;i++){
        const u=(i-(panels-1)/2)*w, variant=(i+design)%4;
        pane(u,1.832,-.023,w-.055,3.553,.36,ivory);
        pane(u,1.62,.194,w-.16,2.752,.081,[0x91a9ad,0xb8c8ca,0x97b2b4,0xadbdc2][variant]);
        for(let j=-1;j<=1;j++)pane(u+j*(w-.15)/2,1.627,.249,.067,2.792,.118,gunmetal);
        pane(u,.263,.24,w-.145,.096,.16,gunmetal);
        pane(u,2.517,.251,w-.14,.065,.124,gunmetal);
        pane(u,3.293,.215,w-.13,.568,.29,variant===2?gunmetal:mid);
        pane(u,3.316,.373,w*(variant===1?.5:.32),.147,.045,variant===3?mark:light);
        if(variant===1){
          for(const q of pair)pane(u+q*.133,1.18,.338,.053,.601,.092,light);
        }else{
          pane(u,.505,.344,w-.403,.381,.21,mid);
          for(let j=0;j<3;j++)pane(u+(j-1)*w*.239,.96,.302,w*.192,.505+j*.092,.118,variant===2?0xc6bca0:ivory);
        }
      }
    }
    for(const s of pair){
      // North windows flank the open passage into the photo lab.
      windowRun(s*9.09,-13.551,0,14.91,3,0,s+1);

      windowRun(-17.045,s*7.755,Math.PI/2,10.79,2,0,1);
      windowRun(-17.045,s*7.755,Math.PI/2,10.79,2,level,s+2);
      windowRun(17.045,s*9.05,-Math.PI/2,8.86,2,0);
    }
    // Match the upper concourse to the south door of the food court. At
    // assembly its centre is world (32.45,-5.85,-1.8), 4.4 m west of the pool.
    const food=-4.4,edge=16.545,opening=1.62;
    windowRun((food-opening-edge)/2,-13.54,0,edge+food-opening,2,level,1);
    windowRun((food+opening+edge)/2,-13.54,0,edge-food-opening,4,level,3);
    box(food,level-.165,-13.90,opening*2,.33,.20,light);
    box(food,level+3.259,-13.44,3.25,.63,.55,mark);
    for(let i=-1;i<=1;i++)box(food+i*.37,level+3.26,-13.154,.191,.18,.037,light);
    for(const s of pair)box(food+s*1.556,level+1.467,-13.412,.12,2.95,.39,trim);
    // Top of the western arcade turns onto the north retail gallery.
    windowRun(-17.045,0,Math.PI/2,4.701,1,level);
    const guardPosts=new Set()
    function guard(x,z,u,v,y=level){
      const n=Math.ceil(Math.hypot(u-x,v-z)/1.65);
      for(let i=0;i<=n;i++){
        const t=i/n,px=x+t*(u-x),pz=z+t*(v-z)
        const key=[px,y,pz].map(k=>k.toFixed(4)).join(',')
        if(guardPosts.has(key))continue
        guardPosts.add(key)
        box(px,y+.535,pz,.064,1.075,.064,gunmetal);
      }
      for(const h of [.17,.65,1.076])rod(x,y+h,z,u,y+h,v,h>1?.047:.026,h>1?gunmetal:trim);
    }
    function slab(x,z,w,d){
      box(x,level-.351,z,w,.658,d,ivory);
      box(x,level-.025,z,w,.05,d,mid);
      box(x,level-.709,z,w-.025,.084,d-.025,gunmetal);
    }
    function fascia(x,z,u,v,guarded=true){
      const hx=(x+u)/2,hz=(z+v)/2,w=Math.abs(u-x),d=Math.abs(v-z);
      box(hx,level-.196,hz,w+.075,.373,d+.075,light);
      box(hx,level-.443,hz,w+.063,.09,d+.063,bronze);
      if(guarded)guard(x,z,u,v);
    }
    // The east gallery is cut away over the pressure door. Keep a continuous
    // strip along the other three edges of the two-storey void.
    // A second, slimmer span connects the escalator to the north gallery.
    // Its east edge sits alongside the rake, clear of the fountain below.
    const outer=-11.35,inside=-8.7
    for(const s of pair){
      slab(0,s*(front+side)/2,2*end,side-front);
      fascia(-inner,s*front,outer,s*front)
      if(s<0)fascia(inside,-front,inner,-front);
      else{
        fascia(-5.1,front,inner,front);
        guard(-end,side,end,side);
      }
      slab((inner+end)/2,s*(7.5+front)/2,end-inner,front-7.5);
      fascia(inner,s*7.5,inner,s*front);
      fascia(inner,s*7.5,end,s*7.5);
      guard(end,s*7.5,end,s*side);
    }
    slab(-(inner+end)/2,0,end-inner,front*2);
    fascia(-inner,-front,-inner,front);
    // Clustered piers sit back from the edge so their bases do not intrude
    // into either the public cross-aisle or the giant's route.
    const column=(x,z)=>{
      drum(x,2.49,z,.38,4.98,ivory,16);
      drum(x,.144,z,.458,.288,trim,16);
      drum(x,.377,z,.415,.178,mid,16);
      drum(x,4.827,z,.528,.28,mid,16);
      box(x,4.992,z,1.24,.107,1.24,light);
    }
    for(const s of pair){
      for(const x of [-14.99,-9.69,-3.54,3.54,9.69,14.99])column(x,s*11.22);
      for(const q of pair)column(q*14.99,s*8);
      column(-14.99,s*3.45);
    }
    // Twin 30-degree stopped escalators. The long upper landing keeps the
    // centre aisle open underneath; the outside rail turns back at each end.
    const a=-6.9, rise=level, run=10.08, n=29, base=-5.46, top=base+run;
    slab(a,(front+top)/2,3.6,front-top);
    slab((outer+inside)/2,0,inside-outer,front*2)
    fascia(outer,-front,outer,front)
    fascia(inside,-front,inside,top)
    // Pair of edge girders and recessed movement joints. The inner
    // balustrade stops at the head of the stair, leaving a through aisle.
    for(const x of [outer+.14,inside-.14]){
      box(x,level-.648,0,.205,.218,front*2-.034,trim)
      box(x,level+.005,0,.056,.01,front*2-.045,bronze)
    }
    for(const z of [-front+.04,front-.04])box((outer+inside)/2,level+.006,z,inside-outer-.09,.031,.047,trim)
    // A short double rail footplate marks the clear viewing bay.
    for(const dz of [-.061,.061])box(inside-.43,level+.007,-2.65+dz,.39,.013,.046,bronze)
    for(const s of pair){
      const x=a+s*.777;
      box(x,.034,base-.651,1.401,.068,1.302,mid);
      box(x,level+.015,top+.69,1.418,.03,1.38,trim);
      for(let j=0;j<n;j++){
        const z=base+(j+.5)*run/n, y=rise*(j+1)/n;
        box(x,y-Math.min(.572,y)/2,z,1.299,Math.min(.572,y),run/n,gunmetal);
        box(x,y+.006,z-.143,1.267,.012,.049,light);
      }
      if(s>0)fascia(a+s*1.8,top,a+s*1.8,front);
    }
    for(const x of [a-1.547,a,a+1.547]){
      const rake=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.atan2(rise,run))
      const slope=Math.hypot(run,rise)
      box(x,rise/2+.22,base+run/2,.248,1.23,slope,mid,rake)
      box(x,rise/2+.65,base+run/2,.257,.45,slope,0xa5bbbc,rake)
      rod(x,1.005,base,x,level+1.005,top,.087,deep);
      rod(x,.172,base,x,level+.172,top,.12,ivory);
      for(const s of pair){
        const z=s===1?top:base,y=s===1?level:0;
        box(x,y+.44,z+s*.38,.235,.88,.76,mid);
        rod(x,y+1.005,z,x,y+1.005,z+s*.619,.087,deep);
        for(let i=0;i<6;i++){
          const arc=j=>[x,y+.69+.315*Math.cos(j*Math.PI/6),z+s*(.619+.315*Math.sin(j*Math.PI/6))];
          rod(...arc(i),...arc(i+1),.084,deep);
        }
      }
    }
    // Low benches and inset foliage form a pair of landmarks, leaving an
    // uninterrupted line between the fountain and the pressure door.
    function planter(x,z,s){
      trough(x,z,3.38,.883);
      box(x,.493,z,3.19,.05,.728,gunmetal);
      for(let i=-3;i<=3;i++){
        const u=x+i*.428,h=.62+.027*(i+4);
        for(let j=0;j<4;j++){
          const t=j*1.571+i,xx=u+Math.sin(t)*.234,zz=z+Math.cos(t)*.25;
          rod(u,.525,z,xx,h+.148*(j%2),zz,.055,moss);
          b.ball(xx,h+.148*(j%2),zz,.128,j%2?moss:0x92a79a);
        }
      }
      for(let j=-1;j<=1;j++)box(x+j*1.29,.216,z-s*.727,.147,.434,.498,trim);
      for(let j=0;j<4;j++)box(x,.454,z-s*(.55+.135*j),3.32,.091,.118,0xd2bb96);
      box(x,.63,z-s*.446,3.32,.347,.082,mid);
    }
    for(const s of pair){planter(7.7,s*7.4,s);planter(-11.82,s*7.4,s)}
    return;
  }
  if (r.id==='lab') {
    for(let j=-5;j<=5;j++) {
      const x=2.96*j;
      rack(x,-Z+.64,2.81,2.37);
      box(x,1.36,-Z+1.071,2.21,.882,.13,j%2?frost:light);
    }
    // Processing stations and two banks of print collection windows.
    for(const s of pair) {
      bank(s*3.7,-1.58,5.36);
      register(s*2.14,-1.55);
      box(s*4.18,1.244,-1.53,1.27,.523,.61,ivory);
      box(s*4.18,1.298,-1.213,.861,.084,.033,deep);
      box(s*5.72,.466,-2.94,.792,.932,1.8,mid);
      box(s*5.72,.962,-2.94,.86,.068,1.91,light);
      bank(s*5.8,3.44,3.2,.888);
      for(let i=0;i<2;i++){
        bank(s*(10.04+i*3.85),-2.887,3.47,.893);
        box(s*(10.04+i*3.85),1.437,-2.942,3.09,1.007,.135,frost);
      }
      bank(s*12.09,3.04,6.32,1.05);
      for(let i=0;i<4;i++)box(s*(10.29+i*1.24),1.212,3.09,.859,.322,.53,mid);
      box(s*5.8,.913,3.44,2.95,.05,.677,frost);
    }
    return;
  }
  if (r.id==='disc') {
    for(let j=0;j<3;j++)rack((j-1)*3.89,-Z+.67,3.69,2.23);
    for(const s of pair)for(const q of pair){
      const x=s*3.87,z=q*2.57;
      bank(x,z,3.87,.86);
      box(x,.924,z,3.72,.132,.712,trim);
      for(let j=0;j<9;j++)box(x+(j-4)*.393,1.107,z-.05,.305,.329,.486,j%3===0?frost:ivory);
    }
    bank(X-.93,.021,1.285,.936);
    drum(X-.93,.966,.021,.286,.058,deep,24);
    drum(X-.93,1.005,.021,.104,.024,ivory,16);
    return;
  }
  if (r.id==='store') {
    // The well is cut in the structural plate (store centre x=62.05).
    // Its lip is open to the north with a 3.35 m landing at the record shop.
    const lip=-10.65,tail=-5.05
    function parapet(x,z,u,v){
      const count=Math.ceil(Math.hypot(u-x,v-z)/1.46)
      for(let i=0;i<=count;i++){
        const dx=x+(u-x)*i/count,dz=z+(v-z)*i/count
        box(dx,.516,dz,.066,1.052,.066,trim)
      }
      for(const h of [.136,.617,1.045])rod(x,h,z,u,h,v,h>.95?.046:.028,h>.95?deep:trim)
      box((x+u)/2,-.16,(z+v)/2,Math.abs(u-x)+.08,.32,Math.abs(v-z)+.08,mark)
    }
    for(const s of pair)parapet(s*1.63,lip,s*1.63,tail)
    parapet(-1.63,tail,1.63,tail)
    // Islands stay below eye height, so the opposite lightwell remains visible.
    for(const s of pair)for(const q of pair)for(const offset of [4.18,9.49]) {
      const z=q*offset;
      // The first pair of aisles on the west and east flank the escalator.
      for(const x of q<0?[s*4.99]:[s*2.36,s*4.99]){
        box(x,.092,z,.882,.184,3.325,mid);
        for(const end of pair)box(x,.85,z+end*1.53,.064,1.534,.069,trim);
        box(x,1.629,z,.075,.079,3.146,trim);
        for(let j=-4;j<=4;j++)box(x,.974,z+j*.33,.597,1.22-.079*((j+6)%3),.278,[ivory,light,mid][(j+4)%3]);
      }
      pier(s*6.34,q*(offset+2.53),.445);
    }
    box(-X+1.76,.129,-2.51,2.17,.258,1.214,mid);
    for(let j=0;j<2;j++)figure(-X+1.303+j*.947,-2.51,.26);
    return;
  }
  if (r.id==='east') {
    for(const s of pair)for(const q of pair){
      pier(s*5.57,q*5.44,.59);
      pier(s*5.57,q*10.39,.59);
      trough(s*5.57,q*7.877,.924,2.88);
    }
    for(const s of pair){
      for(const x of [-4.29,3.61]){
        sofa(x,s*3.54,s);
        trough(x,s*2.1,1.39,.63);
      }
    }
    box(0,.19,Z-1.47,8.41,.38,1.88,mid);
    box(0,.42,Z-1.47,8.53,.08,1.93,light);
    for(const x of [-1.1,.34])figure(x,Z-1.51,.46);
    for(const s of pair)box(s*2.93,1.88,Z-.71,2.13,2.84,.074,frost);
    return;
  }
  if (r.id==='food') {
    for(let j=-1;j<=1;j++){
      const x=j*4.99;
      frame(x,-Z+1.11,4.92,2.97);
      bank(x,-Z+1.23,4.33);
      register(x-.97,-Z+1.208);
      box(x,1.481,-Z+.35,4.386,.818,.124,mid);
      for(let k=0;k<3;k++)box(x+(k-1)*1.3,2.297,-Z+.48,1.204,.654,.105,k===1?frost:light);
    }
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      // Maintain the same two-metre clear middle aisle as the K door.
      const x=[-5.79,-2.28,2.28,5.79][j], z=[-2.42,2.04,4.96][i];
      drum(x,.051,z,.31,.1,mid,12);
      drum(x,.388,z,.074,.671,trim,10);
      drum(x,.754,z,.588,.076,ivory,16);
      for(let k=0;k<3;k++){
        const a=k*Math.PI*2/3+(i*4+j)*.32,cx=x+.868*Math.sin(a),cz=z+.868*Math.cos(a);
        drum(cx,.217,cz,.086,.434,mid,8);
        box(cx,.464,cz,.427,.071,.445,light,a);
        box(cx+.195*Math.sin(a),.668,cz+.195*Math.cos(a),.425,.371,.062,ivory,a);
      }
    }
    return;
  }
  if (r.id==='film') {
    box(0,1.917,-Z+.504,13.61,3.51,.177,trim);
    box(0,1.916,-Z+.606,13.233,3.131,.048,light);
    box(0,.18,-Z+1.334,14.18,.36,1.416,mid);
    for(const s of pair)curtain(s*7.431,-Z+.551,1.12,3.57,mid);
    for(let j=0;j<6;j++){
      const z=(j<3?-3.85:1.43)+(j%3)*1.21,y=.117*(j+1);
      for(const s of pair){
        box(s*4.34,y/2,z,6.42,y,1.19,mid);
        for(let i=0;i<8;i++){
          const x=s*(1.814+i*.719);
          box(x,y+.249,z,.57,.482,.555,ivory);
          box(x,y+.631,z+.306,.612,1.082,.133,j%3===1?frost:light);
          box(x+s*.326,y+.407,z,.083,.617,.518,trim);
        }
      }
    }
    for(const s of pair){
      bank(s*6.32,Z-1.057,3.17);
      register(s*6.46,Z-1.08);
      pier(s*9.026,-4.929);
    }
    return;
  }
  if (r.id==='bride') {
    curtain(.23,Z-.624,7.46,3.25,mid);
    drum(0,.11,Z-2.42,1.886,.22,ivory,24);
    drum(0,.256,Z-2.42,1.668,.075,light,24);
    figure(.32,Z-2.15,.295);
    const tripod=(x,z,h)=>{
      for(let k=0;k<3;k++){
        const a=k*Math.PI*2/3;
        rod(x,h,z,x+.57*Math.cos(a),.02,z+.57*Math.sin(a),.025);
      }
      box(x,h+.136,z,.46,.265,.342,deep);
      rod(x,h+.14,z+.168,x,h+.14,z+.331,.11,trim);
    };
    tripod(0,-2.085,1.352);
    for(const s of pair){
      tripod(s*3.465,1.824,1.811);
      box(s*3.465,2.4,1.824,.788,.901,.19,ivory,s*.54);
      box(s*3.465+.063*Math.sin(s*.54),2.405,1.824+.063*Math.cos(s*.54),.674,.782,.135,frost,s*.54);
      trough(s*5.46,-3.64,1.08,2.78);
      figure(s*5.46,-3.64,.502);
    }
    return;
  }
  if (r.id==='market') {
    const pitch=(r.w-3.92)/7;
    for(const s of pair){
      for(let j=0;j<8;j++){
        const x=-X+1.96+j*pitch;
        pier(x,s*2.565,.567);
        box(x,(H-.09)/2,s*(Z-.5),.42,H-.09,.461,ivory);
        if(j===7)continue;
        const a=x+pitch/2;
        box(a,1.274,s*(Z-.534),pitch-.511,2.511,.236,mid);
        box(a,2.799,s*(Z-.666),pitch-.377,.425,.637,j===1||j===5?mark:ivory);
        for(let k=0;k<8;k++)box(a,.191+k*.298,s*(Z-.669),pitch-.62,.047,.062,ivory);
      }
      box(0,H-.303,s*2.565,r.w-.27,.379,.41,mid);
      const x=s*(X-3.43),z=s*(Z-1.338);
      box(x,1.046,z,1.274,2.092,.898,ivory);
      box(x,1.362,z-s*.46,1.04,1.183,.061,frost);
      box(x,.425,z-s*.46,.86,.273,.073,deep);
    }
    return;
  }
  if (r.id==='escalator') {
    // N uses its own full-height well. The first 2 metres run beneath the
    // store slab, leaving 2.4 m of headroom before the aperture begins.
    // The north wall is cut to both sides of the pair, including handrails.
    const rise=4.55,zBase=-1.10,zTop=-8.70,run=zBase-zTop,n=24
    for(const s of pair){
      const x=s*.636
      box(x,.027,zBase+.455,1.11,.05,.91,mid)
      for(let j=0;j<n;j++){
        const y=(j+1)*rise/n,z=zBase-(j+.5)*run/n,thickness=Math.min(y,.491)
        box(x,y-thickness/2,z,1.122,thickness,run/n,deep)
        box(x,y+.005,z+run/(2*n)-.031,1.093,.01,.047,ivory)
      }
    }
    for(const x of [-1.272,0,1.272]){
      const rake=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.atan2(rise,run))
      box(x,rise/2+.19,zBase-run/2,.157,1.14,Math.hypot(run,rise),mid,rake)
      box(x,rise/2+.67,zBase-run/2,.167,.31,Math.hypot(run,rise),frost,rake)
      rod(x,.96,zBase,x,rise+.96,zTop,.067,deep)
      rod(x,.11,zBase,x,rise+.11,zTop,.081,ivory)
      for(const s of pair){
        const z=s>0?zBase:zTop,h=s>0?0:rise
        box(x,h+.435,z+s*.263,.169,.87,.526,mid)
        rod(x,h+.96,z,x,h+.96,z+s*.442,.067,deep)
        for(let j=0;j<6;j++){
          const bend=k=>[x,h+.731+.229*Math.cos(k*Math.PI/6),z+s*(.442+.229*Math.sin(k*Math.PI/6))]
          rod(...bend(j),...bend(j+1),.066,deep)
        }
      }
    }
    for(const s of pair){
      pier(s*4.08,-Z+2.151,.54)
      pier(s*4.08,Z-1.981,.54)
      trough(s*2.32,Z-1.914,2.744,.664)
    }
    return
  }
  if (r.id==='second') {
    for(const s of pair)for(let j=0;j<4;j++){
      const x=(j-1.5)*3.29,z=s*3.647;
      bank(x,z,2.605,.832);
      for(let i=0;i<3;i++){
        const h=.48+.238*((i+j)%3);
        box(x+(i-1)*.722,.832+h/2,z,.676,h,.642,i===1?ivory:mid);
        box(x+(i-1)*.722,.858+h,z,.694,.056,.652,light);
      }
      for(const k of pair)box(x+k*1.263,1.729,z,.074,1.793,.074,trim);
      box(x,2.651,z,2.686,.136,1.134,ivory);
    }
    box(0,1.329,-Z+.234,4.634,2.655,.178,trim);
    for(let i=0;i<13;i++)box(0,.092+i*.202,-Z+.369,4.559,.161,.102,mid);
  }
}
