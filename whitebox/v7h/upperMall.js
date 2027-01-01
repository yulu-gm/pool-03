// M2, metres from the north-west corner of the old 55.3 x 14 m floor.
// Keep the original survey origin so neither landing moves. Negative z is
// the new 45 x 18 m wing. Each rectangle is a real floor with cut portals.
const ox=27.65,oz=7
const areas=[
 ['promenade','临空商廊',0,10.5,48.8,3.5],
 ['eastLink','东梯前室',45,0,3.8,10.5],
 ['bride','婚纱影楼',48.8,0,6.5,14],
 ['food','美食庭院',0,0,13,10.5],
 ['kitchen','备餐间',3.45,-8,9.55,8],
 ['diner','家庭餐厅',0,-18,18.65,10],
 ['pantry','餐厅侧廊',0,-8,3.45,8],
 ['boxOffice','售票前厅',13,0,23.65,10.5],
 ['lightTrap','检票暗廊',13,-8,5.65,8],
 ['film','潮汐影院',18.65,-18,18,18,6.2],
 ['filmExit','散场廊',36.65,-7,8.35,17.5],
 ['filmStore','拷贝库',36.65,-18,8.35,11]
]
const rooms=areas.map(([id,title,x,z,w,d,h])=>[id,title,x/7,z/7,w/7,d/7,h??3.9])
const connections=[
 ['promenade','eastLink',46.9,10.5,3.2],
 ['eastLink','bride',48.8,5,2.6],
 ['promenade','food',6.5,10.5,6.7],
 ['food','boxOffice',13,7.76,3.5],
 ['food','kitchen',11.53,0,1.96],
 ['kitchen','diner',11.53,-8,1.94],
 ['food','pantry',1.725,0,2.45],
 ['diner','pantry',1.725,-8,2.45],
 ['promenade','boxOffice',24.825,10.5,13.4],
 ['boxOffice','lightTrap',14.65,0,2.3],
 ['lightTrap','film',18.65,-4.2,2.1],
 ['film','filmExit',36.65,-4.2,2.1],
 ['filmExit','eastLink',45,5.9,2.4],
 ['filmExit','promenade',42.77,10.5,2.87],
 ['filmExit','filmStore',40.8,-7,2.5],
 ['film','filmStore',36.65,-14.33,1.96],
 ['promenade','bride',48.8,11.95,2.04]
]
const edges=connections.map(([a,b])=>[a,b])
const gates=Object.fromEntries(connections.map(([a,b,x,z,w])=>[a+b,[x-ox,z-oz,w]]))
export const upperMall={rooms,edges,gates,decorate}
function decorate(r,b){
  const dx=ox+r.x,dz=oz+r.z
  const box=(x,y,z,...a)=>b.box(x-dx,y,z-dz,...a)
  const cyl=(x,y,z,...a)=>b.cyl(x-dx,y,z-dz,...a)
  const rod=(x,y,z,u,v,w,...a)=>b.rod(x-dx,y,z-dz,u-dx,v,w-dz,...a)
  const sides=[-1,1],white='white',top='chalk',stone='stone',slate='steel',night='dark',glass='glass',accent='accent'
  // The auditorium has its own stepped floor and a 6.2 m clear height.
  if(r.id==='film'){
    auditorium(b)
    return true
  }
  function counter(x,z,w,h=.96){
    box(x,.072,z,w-.13,.144,.71,slate)
    box(x,h/2+.012,z,w-.06,h-.20,.78,stone)
    box(x,h-.054,z,w,.108,.91,white)
  }
  function register(x,z){
    box(x,1.01,z,.48,.10,.41,night)
    box(x,1.19,z,.37,.26,.28,white)
    box(x,1.191,z+.144,.31,.20,.019,slate)
  }
  function bench(x,z,w,dir=1){
    box(x,.18,z,w-.22,.36,.56,slate)
    box(x,.435,z,w,.15,.75,stone)
    box(x,.69,z+dir*.31,w,.5,.14,white)
    for(const s of sides)box(x+s*(w-.1)/2,.54,z,.10,.21,.73,white)
  }
  function poster(x,z,s){
    box(x,1.57,z,.094,1.82,1.20,slate)
    box(x+s*.064,1.57,z,.059,1.704,1.089,top)
    box(x+s*.098,1.77,z,.02,1.083,.947,glass)
    box(x+s*.106,1.042,z,.025,.09,.69,accent)
  }
  function column(x,z){
    box(x,1.938,z,.384,3.876,.384,white)
    box(x,.134,z,.44,.267,.44,slate)
    box(x,3.764,z,.55,.25,.55,top)
  }
  function table(x,z){
    cyl(x,.072,z,.318,.138,slate,12)
    cyl(x,.4,z,.062,.65,slate,8)
    cyl(x,.76,z,.527,.078,white,16)
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3+.26
      const u=x+.818*Math.sin(a),v=z+.818*Math.cos(a)
      box(u,.22,v,.139,.44,.13,slate)
      box(u,.478,v,.422,.079,.407,white,a)
      box(u+.194*Math.sin(a),.697,v+.194*Math.cos(a),.428,.363,.072,stone,a)
    }
  }
  if(r.id==='promenade'){
    // The 3.5 m public way turns directly into the east stair lobby.
    for(const z of [10.96,13.54]){
      for(const [x,w] of [[.52,6.36],[9.85,35.2]])box(x+w/2,.022,z,w,.023,.108,slate)
    }
    for(const x of [3.3,14.56,32.45,39.92])bench(x,13.326,2.9)
    for(const x of [11.92,20.14,29.51,37.03,43.63]){
      box(x,.017,12.21,.434,.02,.434,stone,Math.PI/4)
    }
    for(const x of [16.72,32.95,38.41,44.5])column(x,10.9)
    return true
  }
  if(r.id==='eastLink'){
    for(const z of [1.27,3.04,8.4])poster(45.22,z,1)
    for(const x of [45.414,48.386])box(x,.026,5.18,.086,.023,9.24,stone)
    return true
  }
  if(r.id==='boxOffice'){
    // Separate staffed windows with a protected working aisle. Queue rails
    // stop short of the walk behind the lobby leading to the dark entrance.
    counter(24.825,3.34,7.6)
    for(const x of [22.5,24.825,27.15]){
      register(x-.52,3.42)
      box(x,1.59,3.39,2.16,1.145,.043,glass)
      box(x,1.227,3.44,.456,.24,.062,slate)
      box(x,1.025,3.52,.596,.056,.322,top)
      for(const dx of [-1.09,1.09])box(x+dx,1.767,3.4,.064,1.62,.084,slate)
      box(x,2.502,3.4,2.23,.532,.52,white)
      box(x,2.503,3.674,1.93,.342,.057,accent)
    }
    box(24.825,2.891,3.36,7.88,.234,1.23,stone)
    for(let i=0;i<4;i++){
      const x=21.34+i*2.32
      for(const z of [4.67,6.82]){
        cyl(x,.04,z,.191,.06,slate,10)
        cyl(x,.556,z,.027,1.03,slate,8)
        cyl(x,1.102,z,.068,.13,accent,8)
      }
      box(x,.911,5.745,.034,.116,2.15,slate)
    }
    for(const x of [18.52,31.12]){
      bench(x,1.046,2.81,-1)
      for(const s of sides){
        box(x+s*.61,1.662,.242,1.11,1.62,.17,night)
        box(x+s*.61,1.662,.339,1,1.51,.052,glass)
      }
    }
    // Concession counter along the right wall. Ticket holders can queue
    // here without blocking the entrance to the adjoining stair gallery.
    counter(34.347,3.904,3.13)
    box(34.76,1.369,3.893,1.568,.803,.614,glass)
    box(34.76,1.82,3.893,1.676,.138,.72,accent)
    register(33.292,3.94)
    for(const x of [19.3,30.43])column(x,3.25)
    return true
  }
  if(r.id==='lightTrap'){
    // Two changes of direction screen the proscenium from the ticket queue.
    box(15.217,1.455,-2.155,4.197,2.91,.224,night)
    box(15.217,2.907,-2.155,4.221,.068,.27,stone)
    box(17.173,1.455,-.718,2.717,2.91,.177,slate)
    box(17.173,2.906,-.718,2.739,.068,.22,stone)
    counter(14.55,-4.986,2.09)
    register(14.94,-5.02)
    for(const z of [-6.79,-3.67])poster(13.215,z,1)
    return true
  }
  if(r.id==='filmExit'){
    box(39.813,1.539,-2.476,6.106,3.077,.213,night)
    box(39.813,3.085,-2.476,6.18,.092,.268,stone)
    for(const z of [.81,2.72,4.63,8.9])poster(36.862,z,1)
    for(const x of [39.4,41.92])bench(x,.193,2.39,-1)
    bench(42.31,8.198,5.142,-1)
    box(42.31,1.324,7.807,4.926,1.681,.147,slate)
    for(const x of [40.948,42.31,43.672])box(x,1.423,7.905,1.087,1.277,.074,glass)
    box(43.696,.017,2,.126,.025,9.68,slate)
    box(41.22,.018,6.84,4.95,.028,.121,slate)
    return true
  }
  if(r.id==='filmStore'){
    // Open-ended archival racks provide short breaks in the line of sight.
    for(const x of [37.38,39.55,42,44.23]){
      for(const z of [-12.61,-10.12])box(x,1.062,z,.648,2.124,.07,slate)
      for(let i=0;i<5;i++){
        const y=.145+i*.472
        box(x,y,-11.365,.672,.071,2.51,stone)
        if(i<4)for(let j=0;j<4;j++){
          const z=-12.175+j*.54
          cyl(x,y+.173,z,.218,.269,j===2?slate:white,12)
          cyl(x,y+.318,z,.222,.04,glass,12)
        }
      }
    }
    counter(39.56,-16.71,4.126)
    for(let i=0;i<4;i++)cyl(38.53+i*.563,1.028,-16.71,.244,.116,slate,16)
    return true
  }
  if(r.id==='food'){
    for(let i=0;i<2;i++){
      const x=5.108+i*3.48
      counter(x,1.91,3.292)
      register(x-.87,1.912)
      for(const n of [-1,0,1]){
        box(x+n*1.035,2.506,1.05,.989,.792,.135,n===0?glass:stone)
      }
      for(const s of sides)box(x+s*1.666,1.482,1.481,.098,2.964,.146,slate)
      box(x,2.992,1.517,3.452,.174,1.37,white)
    }
    for(const x of [2.18,5.19,8.22,11.033]){
      table(x,4.867)
      if(x<11)table(x,8.183)
    }
    return true
  }
  if(r.id==='diner'){
    for(let j=0;j<4;j++){
      const x=2.3+j*4.578
      for(const s of sides)bench(x,-15.15+s*1.18,3.21,s)
      box(x,.738,-15.15,2.448,.12,1.09,white)
      for(const s of sides)box(x+s*.628,.34,-15.15,.115,.68,.611,slate)
    }
    for(const x of [4.47,7.888,15.86])table(x,-10.575)
    counter(11.623,-10.48,2.469)
    register(10.89,-10.41)
    return true
  }
  if(r.id==='pantry'){
    for(const z of [-6.65,-4.41,-2.17])poster(.257,z,1)
    return true
  }
  if(r.id==='kitchen'){
    counter(7.022,-6.94,5.71)
    // The prep table beneath the exhaust hood is a two-ended hide.
    for(const x of [6.03,7.20,8.37]){
      box(x,2.388,-3.85,1.15,.341,1.042,stone)
      box(x,3.185,-3.85,.65,1.264,.59,slate)
    }
    for(const x of [4.468,5.949,7.43,8.911])box(x,1.039,-.763,1.42,2.078,.883,stone)
    return true
  }
  if(r.id==='bride'){
    // The fitting stage faces the camera, leaving a clear path in front
    // of the negative viewer next to the gallery entrance.
    counter(51.667,1.195,3.519)
    register(50.47,1.196)
    box(52.584,1.084,1.063,1.141,.233,.44,night)
    for(let i=0;i<4;i++)box(52.244+i*.23,1.211,1.132,.19,.024,.221,i===1?accent:glass)
    for(let i=0;i<18;i++){
      box(49.46+i*.301,1.605,13.454+(i%2)*.089,.302,3.21,.23,i%2?stone:white)
    }
    const x=52.128,z=11.253
    cyl(x,.111,z,1.471,.222,stone,20)
    cyl(x,.254,z,1.376,.079,white,20)
    for(const s of sides){
      rod(x+s*.091,1.174,z,x+s*.125,.29,z,.066,white)
      rod(x+s*.178,1.668,z,x+s*.294,1.112,z-.081,.054,top)
      const u=x+s*2.18
      for(let j=0;j<3;j++)rod(u,1.845,9.189,u+.424*Math.cos(j*2.094),.03,9.189+.424*Math.sin(j*2.094),.028,slate)
      box(u,2.116,9.184,.723,.948,.196,white,-s*.58)
    }
    box(x,1.423,z,.376,.54,.233,white)
    cyl(x,1.854,z,.111,.304,top,12)
    for(let j=0;j<3;j++)rod(x,1.327,6.787,x+.529*Math.cos(j*2.094),.02,6.787+.529*Math.sin(j*2.094),.03,slate)
    box(x,1.443,6.787,.402,.276,.301,night)
    rod(x,1.449,6.935,x,1.449,7.088,.105,slate)
    return true
  }
  return true
}

// The screen faces south. Local x is centred on the screen and d is
// measured back from the north wall. The 1.2 m mark is the screen face.
function auditorium(b){
  const box=(x,y,d,...a)=>b.box(x,y,d-9,...a)
  const rod=(x,y,z,u,v,w,...a)=>b.rod(x,y,z-9,u,v,w-9,...a)
  const sides=[-1,1]
  box(0,3.45,1.039,10.09,4.38,.231,'dark')
  box(0,3.45,1.178,9.6,4,.044,'chalk')
  box(0,.233,1.369,13.44,.466,2.199,'stone')
  box(0,.48,1.369,13.51,.068,2.243,'steel')
  for(const s of sides){
    for(let i=0;i<13;i++)box(s*(5.16+i*.183),3.087,.997+(i%2)*.181,.194,5.128,.28,i%2?'stone':'steel')
    box(s*6.28,.94,2.799,1.16,.89,.513,'dark')
    box(s*6.28,1.354,2.812,1.22,.096,.565,'stone')
    for(let i=0;i<5;i++){
      if(s===1&&i<2)continue
      const d=2.164+i*2.21
      box(s*8.764,3.696,d,.152,3.252,1.916,i%2?'stone':'white')
      box(s*8.66,3.512,d,.078,.918,.206,'accent')
    }
  }
  // Cut the section above each exit sign just as in the rest of M2.
  // The threshold extends to both sides of the reveal, visible from above.
  function threshold(s,d,w,tint){
    box(s*9,2.637,d,.185,.378,w,'white')
    box(s*8.876,2.62,d,.089,.25,1.143,tint)
    box(s*8.813,2.62,d,.054,.104,.658,'chalk')
    box(s*9,.034,d,1.465,.035,w-.374,'stone')
    for(const k of sides)box(s*9+k*.62,.064,d,.11,.032,w-.43,tint)
  }
  threshold(1,3.67,1.96,'steel')
  for(const s of sides)threshold(s,13.8,2.1,s<0?'accent':'deep')
  // The outermost strip each side stays at entrance level, leading to
  // the flat aprons in front of the stage. The rake and central aisle
  // share landings, with two 150 mm risers per normal 1.18 m seat pitch.
  for(let row=0;row<6;row++){
    const y=row*.30+(row>=3?.15:0)
    const d=7.4+row*1.18+(row>=3?.8:0),depth=row===2?1.98:1.18
    for(const s of sides){
      if(row)box(s*3.71,y/2,d+(row===2?.4:0),6.08,y,depth,'stone')
      for(let i=0;i<8;i++){
        const x=s*(1.05+.76*i)
        box(x,y+.229,d,.464,.45,.378,'dark')
        box(x,y+.449,d,.574,.11,.563,0xfaf7ef)
        box(x,y+.631,d+.306,.612,1.082,.133,row===2?0x96b4b1:0xabbcb9)
        box(x,y+1.052,d+.216,.521,.178,.078,0xe0eae5)
        box(x+s*.326,y+.407,d,.083,.617,.518,'steel')
        if(!i)box(x-s*.326,y+.407,d,.083,.617,.518,'steel')
      }
      // Slim retaining cheek blocks only the side of the tier, never the
      // path from the exit to the stage. A continuous brass edge marks it.
      if(row){
        box(s*7.686,(y+.822)/2,d+(row===2?.4:0),.098,y+.822,depth,'steel')
        box(s*7.686,y+.845,d+(row===2?.4:0),.116,.051,depth,'brass')
      }
    }
    if(row<5){
      const count=row===2?3:2,step=depth/count
      for(let j=0;j<count;j++){
        const rise=y+j*.15,centre=d-.59+step*(j+.5)
        if(!rise)continue
        for(const x of [-7.19,0,7.19]){
          const w=x===0?1.34:.88
          box(x,rise/2,centre,w,rise,step,'stone')
          box(x,rise+.007,centre-step*.5+.042,w-.048,.014,.045,'dark')
        }
      }
    }else{
      for(const x of [-7.19,0,7.19])box(x,y/2,d,x===0?1.34:.88,y,1.18,'stone')
    }
  }
  // Optional capacity study. These figures are separate from the persistent
  // seat geometry. Head tops are 1.275 m above each tread, eye level 1.15.
  b.animate('audience',cast=>{
    for(let row=0;row<6;row++){
      const y=row*.30+(row>=3?.15:0),z=7.4+row*1.18+(row>=3?.8:0)-9
      for(const side of sides)for(let i=0;i<8;i++){
        const x=side*(1.05+.76*i)
        cast.box(x,y+.737,z+.038,.41,.47,.247,'steel')
        cast.cyl(x,y+.997,z+.049,.071,.157,'steel',10)
        cast.ball(x,y+1.15,z+.045,.125,'dark')
      }
    }
  },(g,t)=>g.visible=t>.5)
  // The active picture stays 4 m tall, centred between the travellers.
  b.animate('dvMask',curtains=>{
    const width=(9.6-4*4/3)*.5
    for(const s of sides)curtains.box(s*(4.8-width/2),3.45,1.204-9,width,4,.005,'ink')
  },(g,t)=>g.visible=t>.5)
  // Last-row landing gives the projectionist a level access from the east.
  // The front wall below the two lens ports stops at the sill. The back
  // remains open in the section model so both reel heads are visible.
  const deck=1.65,end=14.69
  box(0,deck/2,(17.89+end)/2,15.26,deck,17.89-end,'stone')
  for(const s of sides){
    box(s*7.684,1.263,16.29,.102,2.526,3.2,'steel')
    box(s*7.684,2.554,16.29,.126,.053,3.2,'brass')
  }
  const booth=15.77
  box(0,2.297,booth,7.93,1.294,.154,'white')
  box(0,4.402,booth,7.93,.872,.154,'white')
  box(0,3.455,booth,1.73,1.024,.154,'stone')
  for(const s of sides){
    box(s*2.992,3.455,booth,1.946,1.024,.154,'white')
    box(s*1.443,2.957,booth,1.16,.049,.232,'dark')
    const x=s*1.448
    box(x,2.309,16.877,.637,1.318,.673,'steel')
    box(x,3.123,16.747,.466,.402,.734,'dark')
    rod(x,3.219,16.046,x,3.219,16.393,.144,'steel')
    for(const d of [16.528,17.162]){
      rod(x-.096,3.579,d,x+.096,3.579,d,.277,'stone')
      rod(x-.112,3.579,d,x+.112,3.579,d,.073,'dark')
    }
  }
  box(-3.892,3.244,16.853,.138,3.188,2.03,'white')
  box(3.892,3.244,16.168,.138,3.188,.642,'white')
  box(3.892,4.359,17.183,.138,.958,1.382,'white')
}
