// D's open east-west run is left intact. Re-use the two open cubicles as
// return passages. Three unpowered circuits share East Hall, and none of
// them needs the anomaly, the lift, or the switch in Duplicating.
const start=[22.12,8.05], hunter=[27.27,12.96], exit=[-29.31,1.2]
const north=[[22.12,2.15],[21.24,1.2]]
const typing=[[22.12,12.1],[21.42,12.84],[18.34,12.84],[17,14.04]]
const cut=[[18.31,12.84],[17.84,11.21],[17.27,10.8],[10.56,10.8]]
export const office = {
  rooms: [
    ['typing','打字室',6.1,3.6,2.5,1.6],
    ['tea','茶水间',8.6,3.6,1.7,1.6]
  ],
  edges: [['cloth','hall'],['hall','typing'],['stair','typing'],['typing','tea'],['tea','gate']],
  gates: {
    clothhall: [4.28,-3.6,2.24],
    halltyping: [10.56,6,2.2],
    stairtyping: [5.7,10.8,2.32],
    typingtea: [20.7,12.84,2.28],
    teagate: [22.12,6,2.18]
  },
  decorate(r,b) {
    const make=fittings[r.id]
    if(!make)return false
    make(b)
    return true
  },
  scenarios:[
    {label:'东廊折返',title:'避开东廊正面',start:[18.6,1.2],hunter:[9.5,1.2],dest:exit,exit:'西梯',tip:'东廊有人迎面走来。退到茶水间，借打字室高柜挡住视线。'},
    {label:'布草间脱身',title:'登记处传来脚步',start:[6,1.2],hunter:[-12.3,1.2],dest:exit,exit:'西梯',tip:'登记处有人。借北侧布草间高架遮住视线，听脚步绕远，再穿过复印间。'},
    {label:'身后脚步',title:'检修梯传来脚步',start:[18.6,1.2],hunter:[26.1,1.2],dest:exit,exit:'西梯',tip:'身后脚步越追越近。试着从打字室北门切入，绕到高柜后再折向等候区。'}
  ],
  runs: [
    {
      name:'北线 · 折进布草间',
      player:[start,...north,[6.85,1.2],[5.92,.35],[5.87,-1],[4.28,-2.75],[4.28,-5.6],[3.46,-6.36],[.65,-6.36],[.08,-7.15],[.08,-8.91],[-.67,-9.6],[-8.28,-9.6],[-9.53,-8.22],[-11.63,-8.22],[-12.3,-7.58],[-12.3,.59],[-12.94,1.2],exit],
      enemy:[hunter,[22.12,12.86],...north,[-25.9,1.2]],
      note:'拐进北侧布草间，用高柜挡住视线。脚步声还在沿东廊逼近，得抢先穿过登记处。',
      marks:[[22.12,8.05,'茶水间'],[5.81,0,'布草口'],[-12.3,-9.6,'复印间'],[-12.3,1.2,'抢先通过']]
    },
    {
      name:'南线 · 借道等候区',
      player:[start,...typing,[10.54,14.04],[9.99,13.41],[9.99,11.36],[9.42,10.8],[-19.86,10.8],[-20.5,10.2],[-20.5,8.6],[-21.09,8],[-28.63,8],[-29.31,7.3],exit],
      enemy:[hunter,...cut,[-19.83,10.8],[-20.5,10.15],[-20.5,8.61],[-21.13,8],[-25,8]],
      note:'它从中道抄近路，隔着文件柜只能听见脚步。抢过柜角，穿过会议室，从等候区绕回西梯。',
      marks:[[14,14,'柜后'],[9.99,10.8,'抢过柜角'],[-20.5,10.8,'等候区'],exit.concat('西梯')]
    },
    {
      name:'反绕 · 重返东廊',
      player:[[19.17,1.2],[21.31,1.2],[22.12,2.02],...typing,[11.28,14.04],[10.56,13.29],[10.56,2.04],[11.39,1.2],[29.73,1.2]],
      enemy:[[16.83,1.2],[21.45,1.2],[22.12,1.91],[22.12,12.09],[21.37,12.84],...cut,[10.56,2.2],[11.56,1.2],[26,1.2]],
      note:'先把它引进茶水间。隔着柜子听见它从中道追来，便从北门折回刚才的东廊，再过同一个路口进检修梯。',
      marks:[[22.12,1.2,'回到原点'],[13.72,10.8,'抄近路'],[10.56,6,'北门'],[29.73,1.2,'检修梯']]
    }
  ]
}

const sides=[-1,1]
function chair(b,x,z,dir=1){
  b.box(x,.46,z,.54,.079,.5,'white')
  b.box(x,.743,z+dir*.218,.54,.52,.071,'stone')
  b.cyl(x,.231,z,.065,.446,'steel')
  b.cyl(x,.049,z,.237,.074,'dark',8)
}
function cabinet(b,x,z,count,h=2.18){
  const w=count*1.09
  b.box(x,.072,z,w-.07,.14,.64,'steel')
  for(let j=0;j<count;j++){
    const X=x+(j-(count-1)/2)*1.09
    b.box(X,h*.5+.055,z,1.08,h-.11,.79,'stone')
    for(let i=0;i<5;i++){
      const y=.138+(i+.5)*(h-.18)/5
      b.box(X,y,z+.401,1.014,(h-.18)/5-.027,.043,'white')
      b.box(X,y+.033,z+.443,.28,.056,.066,'steel')
      b.box(X,y+.114,z+.427,.18,.069,.016,j===1&&i===2?'accent':'stone')
    }
  }
  b.box(x,h+.015,z,w+.041,.062,.847,'white')
}
const fittings={
  typing(b){
    // Tall lateral files with two return aisles and a narrower centre cut.
    // One bank ends early on the west to leave another route to the stair.
    // The checking desk occupies the east end of the filing bank.
    cabinet(b,-.28,1.58,3,2.06)
    cabinet(b,-4.86,1.58,2,1.83)
    for(const [x,n] of [[.93,3],[-4.86,1]]){
      const w=n*1.754
      b.box(x,.775,-2.33,w,.096,.994,'white')
      b.box(x,.452,-2.754,w-.074,.651,.071,'stone')
      b.box(x,1.51,-2.804,w,.101,.21,'accent')
      b.box(x,1.158,-2.811,w-.049,.621,.075,'white')
      for(let i=0;i<n;i++){
        const X=x+(i-(n-1)/2)*1.754
        b.box(X-.686,.403,-2.32,.308,.734,.795,'stone')
        b.box(X,.937,-2.28,.612,.211,.43,'steel')
        b.box(X,1.096,-2.396,.714,.106,.176,'dark')
        b.box(X,1.26,-2.44,.351,.294,.024,'chalk')
        b.box(X,.951,-1.969,.591,.049,.197,'dark')
        chair(b,X+.17,-1.5)
      }
      b.box(x+w*.5-.07,.4,-2.33,.076,.748,.918,'stone')
    }
    b.box(6.68,.854,-2.69,.924,1.71,2.99,'stone')
    for(let i=0;i<4;i++)b.box(6.195,1.04,-3.75+i*.72,.064,1.24,.645,'white')
  },
  tea(b){
    // The serving counter shields the alcove from the approaching entity;
    // the water cooler is visible through the open door from East Hall.
    const box=b.box
    box(.665,.484,-3.939,6.82,.949,.949,'stone')
    box(.665,.979,-3.93,6.96,.087,1.016,'white')
    for(let i=0;i<8;i++){
      const x=-2.265+.835*i
      box(x,.532,-3.45,.807,.781,.08,'white')
      box(x,.795,-3.381,.224,.045,.067,'steel')
      if(i===3||i===4)continue
      box(x,2.053,-4.161,.819,.813,.527,'stone')
      box(x,2.053,-3.883,.785,.761,.046,'white')
    }
    box(.23,1.025,-3.92,1.379,.032,.674,'steel')
    box(.23,1.049,-3.92,1.19,.023,.534,'dark')
    b.rod(.23,1.057,-4.317,.23,1.431,-4.317,.039,'steel')
    b.rod(.23,1.431,-4.317,.23,1.431,-4.023,.039,'steel')
    box(-1.928,.98,-1.05,1.125,1.96,2.68,'stone')
    for(let i=0;i<3;i++){
      box(-2.509,1.027,-1.913+.849*i,.065,1.735,.802,'white')
      box(-2.549,1.117,-2.168+.849*i,.042,.295,.064,'steel')
    }
    box(-1.928,1.98,-1.05,1.19,.091,2.718,'accent')
    b.cyl(-3.989,.568,3.73,.323,1.136,'white')
    b.cyl(-3.989,1.383,3.73,.249,.49,'glass')
    b.cyl(-3.989,1.611,3.73,.262,.043,'steel')
    for(let i=0;i<2;i++){
      const x=.15+2.257*i
      b.cyl(x,.757,-1.326,.837,.077,'white')
      b.cyl(x,.364,-1.326,.082,.712,'steel')
      b.cyl(x,.061,-1.326,.419,.073,'steel')
      for(const s of sides)chair(b,x,-1.326+s*1.009,s)
    }
    box(.314,.39,4,5.962,.769,.924,'white')
    box(.314,.882,4.334,5.962,.699,.2,'stone')
    for(let i=0;i<4;i++)box(-1.92+1.49*i,.801,3.928,1.474,.088,.805,'glass')
  },
  cloth(b){
    for(const s of sides){
      const x=s*2.75,z=s===1?.614:1.832
      b.box(x,.147,z,1.975,.143,1.76,'steel')
      for(const i of sides)for(const j of sides)b.cyl(x+.86*i,1.154,z+.721*j,.043,2.177,'steel')
      for(let i=0;i<4;i++){
        const y=.244+.623*i
        b.box(x,y,z,1.967,.062,1.728,'stone')
        for(let k=0;k<2&&i<3;k++){
          const h=.116*(2+(i+k)%3)
          b.box(x-.459+.911*k,y+.036+h/2,z,.859,h,1.549,'white')
          b.box(x-.459+.911*k,y+.061+h,z,.83,.052,1.521,'chalk')
        }
      }
    }
    for(const s of sides)cabinet(b,3.55*s,-4.985,3,1.61)
    b.box(2.75,2.196,.615,1.965,.084,1.779,'accent')
  },
  meet(b){
    // Leave both north–south and east–west door axes clear. The stack of
    // folded chairs on the near side hides the egress until the last turn.
    b.box(-2.88,.773,-2.414,4.612,.11,1.412,'white')
    for(const s of sides){
      b.box(-2.88+s*1.731,.359,-2.414,.193,.728,1.234,'stone')
      for(let i=0;i<4;i++)chair(b,-4.517+i*1.125,-2.414+s*1.146,s)
    }
    cabinet(b,3.25,2.13,4,2.042)
    cabinet(b,4.112,-3.51,3,1.4)
    for(let i=0;i<4;i++){
      const x=-4.73+.734*i
      for(let j=0;j<5;j++){
        b.box(x,.485+.127*j,2.371,.648,.098,.64,'stone')
        b.box(x,.778+.127*j,2.627,.648,.553,.11,'white')
      }
      for(const s of sides)b.box(x+.252*s,.227,2.371,.054,.444,.532,'steel')
    }
  },
  stair(b){
    // Turn south between the document cabinets to take the real stair.
    // A freestanding pinboard breaks the view into the equipment alcove.
    b.box(-.12,1.18,-1.733,5.08,2.36,.234,'white')
    b.box(-.12,2.365,-1.733,5.16,.079,.293,'stone')
    b.box(-.12,1.531,-1.592,3.67,.964,.079,'steel')
    for(let i=0;i<6;i++)b.box(-1.52+.56*i,1.59-(i%2)*.127,-1.536,.419,.561,.034,i===2?'accent':'chalk')
    for(const s of sides){
      cabinet(b,s*3.601,3.931,3,1.938)
      cabinet(b,s*2.466,-3.93,3,2.09)
    }
    b.box(0,.034,3.65,1.98,.05,2.12,'stone')
  }
}
