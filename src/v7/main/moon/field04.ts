import type {Kit} from '../../shared/kit'
import {graphic,type,line,fill,stain,serviceLabel,border,circle} from '../../../print'
import {api as a,side,pi,small,paint,round,out,along,screw,ring,tube,turned,label,nicks,skin,rng} from '../craft/shop'
import {iron,pin,black} from './fittings'

const film=paint('plastic',0x292d2a,.37),cover=paint('plastic',0xd0cbb7,.492)
const stand=paint('enamel',0x434c49,.44),zinc=small(iron)
const rubber=small(a.ink),slot=small(paint('rubber',0x151816,.87))
const keys=small(paint('plastic',0x40423d,.4)),white=small(paint('plastic',0xe2dbbd,.39))
const dark=small(paint('plastic',0x292b25,.24)),rim=small(paint('steel',0x5b615b,.39))
const led={mat:'led' as const,color:0xff4024,emit:4.923,circuit:9,shadow:false}
const red=paint('plastic',0x7f2216,.19)

const masterLabel=graphic('00:master',216,66,(g,w,h)=>{
  fill(g,'#e1d8bd',0,0,w,h)
  fill(g,'#883524',0,0,w,16)
  type(g,'ORIGINAL',40,8,11,'#e9dfc7',69)
  type(g,'04   /   17  JUL',w/2,38,24,'#2c342c',w-21,'bold monospace')
  line(g,'#615449',1,10,56,w-10,56)
  stain(g,w,h,.167)
})

// The 219 × 91 × 37 mm cassette reappears on 05. The fixed well has a
// back, upper and lower lips and two guide rails. Its sprung carrier
// stops with 22 mm still engaged while the tape continues towards us.
function transport(k:Kit){
  const x=-.079
  k.box(x,1.566,-.02,.586,.204,.442,round(stand,.013))
  k.box(x,1.64,.234,.586,.056,.066,stand)
  k.box(x,1.477,.234,.586,.026,.066,stand)
  k.box(x,1.55,.205,.248,.122,.008,slot)
  k.box(x,1.614,.266,.256,.004,.053,rubber)
  k.box(x,1.488,.263,.255,.004,.059,rubber)
  for(const s of side){
    k.box(x+.209*s,1.551,.234,.168,.122,.066,stand)
    k.box(x+.176*s,1.555,.271,.099,.141,.013,round(rubber,.006))
    k.box(x+.122*s,1.551,.255,.009,.117,.084,rim)
    k.box(x+.1188*s,1.552,.254,.003,.008,.085,slot)
    k.rod(x+s*.082,1.4934,.206,x+s*.082,1.4934,.301,.004,iron,8)
    k.cyl(x+.064*s,1.554,.211,.024,.009,keys,16,out)
    k.cyl(x+.064*s,1.554,.223,.011,.023,black,12,out)
    for(let j=0;j<3;j++){
      const u=j*pi/3
      k.box(x+.064*s,1.554,.227,.027,.003,.015,rim,[0,0,u])
    }
    k.cyl(x+.064*s,1.554,.235,.007,.003,keys,11,out)
    k.cyl(x+.176*s,1.565,.287,.034,.023,zinc,18,out)
    k.cyl(x+.176*s,1.565,.302,.024,.013,keys,18,out)
    k.box(x+.176*s,1.565,.309,.004,.031,.003,slot,[0,0,s*.54])
    k.print(x+.176*s,1.505,.2783,.064,.016,label('LOCK','','#181b18','#b7b8a7',88,24))
    for(const t of side)screw(k,x+.265*s,1.565+.069*t,.267,.0058)
    k.box(x+.249*s,1.501,.166,.047,.009,.223,rim)
  }
  k.print(x,1.642,.268,.231,.036,label('MASTER    •    EJECT','','#1a2422','#d8c8a4',224,39))
  k.motion({key:'master',move:[0,0,.14],clip:.49},m=>{
    m.box(x,1.502,.271,.234,.009,.122,a.steel)
    for(const s of side){
      m.box(x+.1135*s,1.556,.271,.007,.101,.122,a.iron)
      m.box(x+.1135*s,1.602,.323,.007,.008,.014,white)
      m.box(x+.104*s,1.507,.271,.012,.002,.118,slot)
      m.box(x+.082*s,1.5069,.272,.009,.001,.119,rim)
      m.box(x+.06*s,1.502,.333,.057,.005,.003,rim)
    }
  })
  k.motion({key:'master',move:[0,0,.178],hide:true},m=>{
    m.box(x,1.5535,.302,.219,.091,.037,round(film,.004))
    m.print(x,1.5535,.3212,.174,.054,masterLabel)
    for(const s of side)for(let j=0;j<4;j++)m.box(x+.099*s,1.5535+(j-1.5)*.017,.321,.011,.005,.0008,slot)
  })
  k.group(.215,1.556,-.012,pi/2,m=>{
    m.box(0,0,.004,.361,.162,.013,round(dark,.007))
    for(const s of side)for(const t of side)screw(m,s*.161,t*.058,.011,.0047)
    m.print(0,.003,.0116,.185,.086,label('04','NORTH BANK','#27332f','#e6dcba',187,84))
    for(const s of side)for(let i=-3;i<=3;i++)m.box(.125*s,.014*i,.012,.032,.006,.004,slot)
  })
  k.group(-.3724,1.561,-.009,-pi/2,m=>{
    m.box(0,0,.004,.363,.143,.008,round(stand,.004))
    m.box(0,.009,.009,.272,.078,.004,slot)
    for(let i=-2;i<=2;i++)m.box(0,.009+.014*i,.013,.274,.007,.012,stand,[.44,0,0])
    for(const s of side)for(const t of side)screw(m,.16*s,.049*t,.008,.0054)
    m.print(0,-.047,.009,.139,.022,label('DC  IN    12 V','','#2a2b23','#d3c9ac',125,24))
  })
  k.block(-.078,1.571,.019,.599,.229,.538,'camera:deck')
}

// Distances on the etched overlay are set by the shaft centres and button
// punches in millimetres. Text is legible with the camera's optical zoom.
const centres=[.094,.188,.28]
const legends=['REW','PLAY','FF','STOP','PAUSE','REC']
const panel=graphic('00:control',831,369,(g,w,h)=>{
  const x=(u:number)=>u*1000+491.5,y=(v:number)=>2071.5-v*1000
  const ivory='#d2d1b9',silver='#b7b7ab',tobacco='#ba944e'
  const r=rng(83092)
  fill(g,'#51574f',0,0,w,h)
  fill(g,'#333930',x(.041),y(2.045),276,229)
  fill(g,'#252825',x(-.439),y(1.839),510,84)
  border(g,'#95998e',9,8,w-17,h-16,1.6)
  border(g,'#20231f',11,10,w-21,h-20,1.3)
  for(let i=0;i<6;i++){
    const u=x(-.383+i*.082)
    type(g,legends[i],u,y(1.825),13,i===5?'#f4ba72':ivory,64)
    if(i>0)line(g,'#6b6e5e',1,u-41,y(1.824),u-41,y(1.764))
  }
  type(g,'CAMERA    /    VTR',x(.195),y(1.757),22,ivory,190,'bold sans-serif')
  line(g,tobacco,3,x(.107),y(1.784),x(.288),y(1.784))
  for(let j=0;j<3;j++){
    const u=x(centres[j]),v=y(1.886)
    circle(g,'#20261f',u,v,33)
    for(let i=-5;i<=5;i++){
      const a=i*.414,dx=Math.sin(a),dy=-Math.cos(a),end=i%5?42:47
      line(g,i===0?tobacco:silver,i%5?1.4:2.9,u+37*dx,v+37*dy,u+end*dx,v+end*dy)
    }
    type(g,['GAIN','IRIS','AUDIO'][j],u,y(1.829),13,ivory,76)
  }
  for(const [u,v] of [[-.419,2.021],[-.389,1.87],[-.41,1.988],[-.409,1.939]])
    fill(g,'#5e6058',x(u),y(v),19,3)
  type(g,'REC',x(.278),y(2.023),16,ivory,53)
  type(g,'LEVEL      −20     −10      0     +3',x(.152),y(2.022),12,silver,164,'bold monospace')
  // The paint is missing around the transport bank, away from the scales.
  for(let i=0;i<146;i++){
    const u=x(-.437)+r()*517,v=y(1.747)+r()*11
    line(g,i%4?'#757569':'#3b3d34',r()*2+.4,u,v,u+2+5*r(),v-1)
  }
  stain(g,w,h,.117)
})

const keycap=(i:number)=>graphic('00:key'+i,81,34,g=>{
  const col=i===5?'#ffdcc1':'#d0cdbb'
  if(i===3)fill(g,col,30,7,21,21)
  else if(i===4)for(const x of [28,45])fill(g,col,x,6,8,22)
  else if(i===5)circle(g,col,40,17,11)
  else{
    g.translate(40,17)
    if(!i)g.scale(-1,1)
    for(const x of i===1?[0]:[-9,9]){
      g.fillStyle=col;g.beginPath();g.moveTo(x-8,-10);g.lineTo(x+9,0);g.lineTo(x-8,10);g.fill()
    }
  }
})
function controls(k:Kit){
  k.box(-.076,1.887,.306,.84,.377,.012,round(a.iron,.005))
  k.print(-.076,1.887,.3126,.831,.369,panel)
  k.box(-.134,1.943,.32,.341,.191,.014,round(iron,.007))
  k.print(-.134,1.988,.328,.312,.083,label('04    NORTH','','#19231f','#d5cea2',295,75))
  k.print(-.134,1.889,.328,.191,.068,serviceLabel('VTR-04','DVC','1997'))
  for(const s of side){
    k.box(-.073,1.716,s*.309,.841,.028,.021,stand)
    for(const h of [1.746,2.051])screw(k,-.076+s*.394,h,.313,.0059)
    k.box(-.464,1.928,s*.312,.011,.376,.022,a.steel)
    screw(k,-.134+s*.151,1.876,.328,.0048)
  }
  k.box(-.38,1.942,.314,.079,.181,.004,slot)
  for(let i=0;i<7;i++)k.box(-.38,1.87+i*.024,.321,.079,.012,.016,stand,[.5,0,0])
  for(let i=0;i<6;i++){
    const x=-.383+i*.082
    k.box(x,1.787,.316,.076,.043,.007,slot)
    const key=(m:Kit,z:number)=>{
      m.box(x,1.787,z,.067,.033,.027,round(i===5?a.red:keys,.004))
      m.print(x,1.787,z+.0141,.045,.019,keycap(i))
    }
    if(i===5)k.motion({key:'master',move:[0,0,.009]},m=>key(m,.319))
    else key(k,.327)
  }
  for(let i=0;i<3;i++){
    const x=centres[i],theta=[.47,-.733,-.214][i]
    k.cyl(x,1.886,.317,.034,.009,rim,17,out)
    k.cyl(x,1.886,.326,.021,.012,rubber,15,out)
    k.cyl(x,1.886,.346,.029,.031,film,18,out)
    k.cyl(x,1.886,.362,.024,.002,dark,19,out)
    for(let j=0;j<12;j++){
      const a=j*pi/6
      k.box(x+Math.sin(a)*.029,1.886+.029*Math.cos(a),.346,.004,.002,.026,rubber,[0,0,-a])
    }
    k.box(x+Math.sin(theta)*.018,1.886+.018*Math.cos(theta),.3635,.004,.019,.0014,white,[0,0,-theta])
  }
  k.box(.155,1.981,.317,.174,.037,.008,dark)
  for(let i=0;i<9;i++)k.box(.083+i*.018,1.981,.322,.015,.015,.002,i<6?stand:red)
  k.cyl(.277,1.981,.319,.021,.013,rim,18,out)
  k.cyl(.277,1.981,.329,.015,.008,red,15,out)
  k.box(.38,2.229,.182,.063,.153,.116,a.rim)
  k.box(.398,2.325,.182,.111,.012,.12,a.rim)
  k.box(.407,2.284,.183,.05,.061,.078,red)
  k.motion({key:'master',hide:true},m=>{
    m.box(.426,2.284,.183,.022,.056,.075,led)
    m.cyl(.438,2.286,.181,.021,.006,led,15,along)
    m.cyl(.277,1.981,.334,.013,.004,led,13,out)
    for(let i=0;i<4;i++)m.box(.083+i*.018,1.981,.3236,.013,.012,.002,
      {...led,color:i===3?0xffbe59:0x7dce91,emit:1.47})
  })
}

const packLabel=graphic('00:pack',296,183,(g,w,h)=>{
  const r=rng(8912)
  fill(g,'#b7b39a',0,0,w,h)
  border(g,'#3f4237',6,6,w-12,h-12,2)
  type(g,'Ni-Cd',75,47,34,'#343732',105,'bold sans-serif')
  type(g,'12 V',226,47,34,'#343732',85,'bold sans-serif')
  line(g,'#4e5148',2,17,76,279,76)
  type(g,'BATTERY PACK   /   5.0 Ah',148,95,18,'#444239',239,'bold monospace')
  type(g,'FUSED    •    60 Wh',148,119,15,'#444239',222,'bold monospace')
  fill(g,'#53574a',17,137,262,28)
  type(g,'DO NOT SHORT TERMINALS',148,151,15,'#dedcb6',246,'bold monospace')
  for(let i=0;i<95;i++){
    const x=279+r()*21-r()*r()*26,y=171-r()*r()*162
    line(g,i%3?'#8d856e':'#e0d5b6',.25+1.77*r(),x,y,x-8*r(),y+r()*3)
  }
  stain(g,w,h,.27)
})
function power(k:Kit){
  // Spring shoe and the worn release catch on the Ni-Cd battery pack.
  k.box(-.534,1.882,0,.033,.383,.48,stand)
  k.box(-.596,1.882,0,.105,.359,.467,round(film,.018))
  k.block(-.582,1.882,0,.14,.363,.471,'camera:battery')
  k.group(-.649,1.882,0,-pi/2,m=>{
    m.box(0,0,.004,.297,.232,.008,round(dark,.005))
    m.print(0,.013,.0089,.249,.147,packLabel)
    m.print(0,-.086,.0089,.224,.031,label('USE MATCHED CHARGER','','#792c23','#ebd4b0',203,36))
    for(const s of side){
      for(let j=0;j<7;j++)m.box(.185*s,.038*(j-3),.004,.043,.021,.009,keys)
      for(const t of side)screw(m,s*.211,t*.158,.001,.0052)
      m.box(0,.14*s,.003,.311,.01,.007,rim)
    }
    m.box(0,.186,-.068,.098,.019,.07,a.stone)
    for(let j=-2;j<=2;j++)m.box(0,.196,-.068+.011*j,.082,.004,.005,rim)
  })
  // Captive XLR lead. The ferrule sits on the battery end plate. Both
  // bends begin after the last rib of the moulded strain relief.
  k.box(-.581,1.802,.241,.082,.113,.017,round(a.iron,.006))
  for(const s of side)for(const t of side)screw(k,-.581+.031*s,1.802+t*.045,.25,.0034)
  k.cyl(-.581,1.802,.262,.034,.027,black,18,out)
  k.cyl(-.581,1.802,.289,.026,.032,zinc,17,out)
  k.cyl(-.581,1.802,.318,.019,.027,rubber,15,out)
  k.box(-.581,1.832,.284,.019,.011,.026,pin)
  for(let i=0;i<5;i++)k.cyl(-.581,1.802,.331+i*.006,.018-.0013*i,.0045,rubber,12,out)
  k.cyl(-.234,1.458,.152,.028,.018,rim,16)
  k.cyl(-.234,1.427,.152,.021,.048,rubber,13)
  for(let i=0;i<5;i++)k.cyl(-.234,1.402-i*.006,.152,.017-.001*i,.004,rim,10)
  tube(k,[[-.581,1.802,.308],[-.581,1.802,.372],[-.589,1.785,.422],
    [-.604,1.722,.451],[-.61,1.41,.433],[-.53,1.248,.37],[-.416,1.187,.279],
    [-.293,1.225,.198],[-.24,1.312,.158],[-.234,1.38,.152],[-.234,1.436,.152]],.0107,rubber,42,9)
}

function visor(k:Kit){
  k.box(-.231,2.103,-.322,.396,.101,.321,a.iron)
  k.cyl(-.432,2.107,-.439,.073,.391,black,20,along)
  for(const [x,r] of [[-.556,.076],[-.585,.078],[-.616,.083]])
    k.cyl(x,2.107,-.439,r,.014,rim,18,along)
  k.group(-.633,2.107,-.439,-pi/2,m=>{
    m.cyl(0,0,-.005,.063,.019,dark,22,out)
    turned(m,[0,0,0],[[.061,0],[.065,.013],[.063,.027],[.091,.089],[.09,.102],[.082,.107],[.071,.107],
      [.065,.088],[.051,.018]],rubber,24,out)
    m.cyl(0,0,.012,.049,.012,small(paint('glass',0x647965,.13)),23,out)
    ring(m,[0,0,.019],.041,.003,rim,0,19)
  })
  k.block(-.441,2.101,-.407,.611,.207,.238,'camera:viewfinder')
  k.group(-.047,1.907,-.305,pi,m=>{
    m.box(0,0,.006,.713,.273,.012,round(stand,.009))
    m.box(0,.013,.015,.27,.139,.007,dark)
    m.print(0,.015,.019,.239,.103,label('04   NORTH','VTR   /   FIELD UNIT','#c6bd96','#252a23',239,102))
    for(const s of side){
      for(const t of side)screw(m,.332*s,.112*t,.013,.0054)
      for(let j=-4;j<=4;j++)m.box(.233*s,.019*j,.014,.106,.009,.007,rubber)
    }
  })
}

export function field04(k:Kit){
  transport(k)
  skin(k,[-.066,1.924,0],[[.906,.486,.024,-.302],[.931,.511,.029,-.294],
    [.932,.512,.03,.294],[.908,.488,.022,.3025]],{...cover,density:15},0,4)
  k.block(-.066,1.92,0,.941,.541,.632,'camera:case')
  k.box(-.067,2.127,0,.954,.012,.619,rubber)
  k.box(-.067,2.159,0,.974,.061,.643,round(a.sage,.012))
  for(let i=0;i<9;i++)k.box(-.481+i*.043,2.159,.324,.031,.007,.007,rubber)
  for(const s of side){
    const x=-.156+s*.166
    k.box(x,2.256,0,.056,.163,.074,a.rim)
    k.box(x,2.206,0,.094,.034,.106,stand)
    for(const t of side)k.cyl(x+.036*t,2.225,0,.005,.007,zinc,9)
  }
  k.box(-.156,2.344,0,.396,.054,.088,round(film,.013))
  nicks(k,-.364,2.181,.324,.126,33)
  controls(k)
  power(k)
  visor(k)
}
