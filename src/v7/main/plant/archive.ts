import type { Kit } from '../../shared/kit'
import { graphic, type, fill, stain, serviceLabel, barcode, line, border } from '../../../print'
import { api as a, side, pi, paint, small, round, out, up, skin, along, tube, turned, screw, label, nicks, rng } from '../craft/shop'
import { plate, bulkhead, strip, zinc, charcoal, dot, stainAt, seep } from './fixtures'
import {archiveFinish} from './systems'
import {cabinets} from './storage'
import {tubing} from './serviceway'
import {archiveWear} from './storeFinish'

const iron=small(a.iron)
const disk=paint('plastic',0x282925,.37)
const lacquer=paint('enamel',0x687775,.52)
const rubber=small(a.ink)
const plastic=small(a.key)
const typeStyle='bold monospace'
const spool=graphic('B1:cassette',141,48,(g,w,h)=>{
  fill(g,'#c8c2a1',0,0,w,h)
  fill(g,'#8b352b',1,2,w-2,9)
  type(g,'07 / 98',w*.5,21,15,'#282923',w-12,typeStyle)
  type(g,'B1  •  CH  2',w*.5,38,11,'#756856',w-11,typeStyle)
  stain(g,w,h,.19)
})
function stock(k:Kit){
  // Working stock and the loose recordings are smaller than the VCR mouth.
  // Stacks rest on individual perimeter ridges, clear of the reel windows.
  for(let i=0;i<5;i++){
    const x=1.121+i*.042
    k.box(x,.94,-.292,.04,.212,.131,i%2?a.iron:a.ink)
    k.print(x,.938,-.225,.176,.032,spool,[0,0,pi/2])
  }
  for(let i=0;i<4;i++){
    const x=.914+Math.cos(i*2.46)*.013,y=.834+.026*i
    k.group(x,y,.262+.018*Math.sin(i*3.714),-.18+i*.09,t=>{
      t.box(0,.012,0,.189,.024,.103,disk)
      t.box(0,.012,-.052,.188,.023,.009,rubber)
      t.print(0,.012,.0521,.128,.017,spool)
      for(const s of side)t.box(0,.025,s*.045,.184,.002,.008,rubber)
      if(i!==3)return
      t.print(0,.0245,.003,.073,.039,spool,up)
      for(const s of side){
        t.box(.059*s,.024,0,.039,.001,.058,charcoal)
        t.cyl(.059*s,.0247,0,.016,.0014,plastic,16)
        t.cyl(.059*s,.0257,0,.007,.0013,rubber,9)
        t.box(.059*s,.0261,0,.038,.0009,.058,small(a.glass))
      }
    })
  }
}

// The two halves of the overnight receipt match the carbon left in
// changing room 04. The registry copy belongs on this desk from the start.
const receipt=graphic('B1:dispatch',281,366,(g,w,h)=>{
  const ink='#383e38',red='#803a2c',blue='#2e4356'
  fill(g,'#ded0ad',0,0,w,h)
  type(g,'OVERNIGHT TRANSFER',w*.5,48,20,ink,w-38,typeStyle)
  type(g,'VIDEO  CONTROL     /     B1',w*.5,68,11,ink,w-44,typeStyle)
  fill(g,ink,13,79,w-26,4)
  for(let i=0;i<6;i++){
    const v=99+i*33
    line(g,'#717766',1,12,v+17,w-13,v+17)
    type(g,['LOADED','FORMAT','FROM','RETURN','ORIGINAL','AUDIO'][i],23,v,12,ink,77,typeStyle,'left')
    type(g,['07/18/98  00.00','VHS    LP','CAM  D  /  B1','04    LOCKER 17','UNIT   04','DUB   CH  2'][i],112,v,15,blue,144,typeStyle,'left')
  }
  line(g,ink,1,102,84,102,280)
  barcode(g,19,298,91,22,718)
  type(g,'NO.  0718   /   2',66,336,11,ink,100,typeStyle)
  g.save()
  g.translate(196,310);g.rotate(-.156)
  border(g,red,-56,-20,112,40,3)
  type(g,'DUBBED',0,0,23,red,99,typeStyle)
  g.restore()
  stain(g,w,h,.163)
})
const jacket=graphic('B1:empty sleeve',239,119,(g,w,h)=>{
  fill(g,'#d9d4be',0,0,w,h);fill(g,'#653721',0,9,w,8)
  type(g,'07 / 18   00.00',87,35,16,'#323733',154,typeStyle)
  type(g,'B1    –    17',w*.5,79,43,'#653721',w-25,'italic bold serif')
  stain(g,w,h,.154)
})
const wick=small(paint('fabric',0x98271a,.73))
function dispatch(k:Kit){
  k.group(-.973,.834,.274,-.123,b=>{
    skin(b,[0,.001,0],[[.262,.364,.016,0],[.262,.364,.016,.008]],a.walnut)
    b.box(0,.011,-.002,.233,.004,.327,a.carbon,.018)
    b.box(.002,.014,-.002,.231,.002,.319,a.paper)
    b.print(.002,.0156,-.002,.229,.317,receipt,up)
    b.box(0,.019,-.149,.151,.007,.039,iron)
    b.cyl(0,.024,-.155,.011,.125,zinc,11,along)
    for(const s of side)b.rod(.057*s,.027,-.154,.057*s,.019,-.134,.004,zinc,7)
    b.cyl(0,.019,-.134,.004,.123,zinc,8,along)
    b.cyl(.106,.021,.051,.005,.143,small(a.blacktop),8,out)
    b.cyl(.106,.021,.125,.006,.029,small(a.steel),8,out)
    b.box(.106,.025,.107,.005,.004,.05,zinc)
  })
  // Only after insertion is the slipcase set aside. The worn cord passes
  // through the punched corner and has a loose tail below the table lip.
  k.motion({key:'record',show:true},m=>{
    m.group(-.955,.834,-.025,.092,b=>{
      for(const y of [.002,.039])b.box(0,y,0,.206,.004,.116,a.paper)
      for(const s of side)b.box(.101*s,.021,0,.004,.036,.112,a.manila)
      b.box(0,.021,-.056,.203,.036,.004,a.manila)
      b.print(0,.0417,0,.204,.113,jacket,up)
      b.cyl(-.085,.041,.043,.009,.002,iron,10)
      b.cyl(-.085,.042,.043,.005,.002,rubber,9)
      tube(b,[[-.085,.042,.043],[-.094,.057,.068],[-.171,.012,.08],[-.184,.005,.14],
        [-.236,.004,.173],[-.286,.002,.179],[-.292,-.069,.177],[-.283,-.152,.189]],.0037,wick,24,6)
    })
  })
}

const deckFace=graphic('B1:deck legend',504,108,(g,w,h)=>{
  const tint='#c4c0ae'
  fill(g,'#252725',0,0,w,h)
  for(let i=0;i<9;i++){
    const x=28+i*56
    type(g,['EJECT','REW','PLAY','F.FWD','REC','STOP','PAUSE','DUB','CH 2'][i],x,21,13,tint,50,typeStyle)
  }
  stain(g,w,h,.078)
})
const scale=graphic('B1:selector',187,78,(g,w,h)=>{
  fill(g,'#292c27',0,0,w,h)
  for(let i=0;i<=18;i++){
    const x=17+i*8.5
    line(g,i>14?'#b1473a':'#d0c6a4',2,x,50,x,i%3?38:26)
  }
  type(g,'−20    −10     0    +3',w*.5,13,11,'#ddcb9e',173,typeStyle)
  type(g,'VU',w*.5,63,14,'#d4c6ab',31,typeStyle)
  stain(g,w,h,.073)
})
function recorderControls(k:Kit){
  // Three rack sections. A 19 cm cassette enters through the spring flap.
  // The time counter remains parallel to the CRT raster's second quad.
  for(const x of [-.359,.273])k.box(x,1.007,.495,.012,.271,.009,rubber)
  k.box(-.069,1.061,.498,.249,.068,.014,small(a.black))
  k.box(-.069,1.068,.506,.229,.045,.007,iron)
  k.print(-.069,1.068,.51,.179,.032,label('VHS    •    IN','','#33352f','#c8bc9c',153,26))
  for(const s of side){
    k.cyl(-.069+.121*s,1.078,.508,.006,.018,zinc,8,out)
    const x=-.069+.207*s
    k.box(x,1.061,.497,.112,.055,.01,rubber)
    k.print(x,1.061,.503,.103,.044,scale)
    k.box(x,1.054,.505,.0017,.029,.003,zinc,[0,0,s*.39])
    k.box(x,1.061,.51,.102,.044,.005,small(a.glass))
  }
  k.print(-.518,1.057,.495,.231,.101,label('VHS','TIME LAPSE','#272724','#d1cdbb',138,61))
  k.print(.494,1.068,.495,.284,.052,label('MONITOR    B1','','#252522','#c0c5bc',214,41))
  k.box(-.509,.948,.504,.278,.064,.025,rubber)
  k.motion({key:'power',show:true},m=>{
    m.print(-.509,.948,.518,.252,.043,label('00:00:00   LP','','#0c1916','#74edbd',183,31),0,dot(0xffffff,1.356))
    m.cyl(.657,1.211,.467,.008,.019,dot(0x99de86,1.04),9,out)
  })
  for(const s of side){
    const x=.32+.061*(s+1)*.5
    k.cyl(x,.943,.498,.009,.008,rubber,11,out)
    k.motion({key:s<0?'preview':'record',show:true},m=>{
      m.cyl(x,.943,.504,.006,.008,dot(s<0?0xe5aa53:0x8ae086,1.72),9,out)
    })
  }
  k.print(.35,.978,.495,.111,.022,label('A     •     B','','#252522','#c0c5bc',92,20))
  k.print(-.042,.946,.496,.58,.124,deckFace)
  for(let i=0;i<9;i++){
    const x=-.042+(i-4)*.0644
    k.box(x,.947,.507,.054,.046,.021,round(i===4?a.red:a.rim,.0035))
    const key=graphic('B1:key'+i,49,36,(g,w,h)=>{
      type(g,['▲','◀◀','▶','▶▶','●','■','Ⅱ','DUB','⇅'][i],w*.5,20,24,'#dbd6c1',w-8)
    })
    k.print(x,.946,.5185,.039,.031,key)
    k.box(x,.964,.518,.025,.002,.003,i===2?plastic:iron)
    if(i===2||i===5)nicks(k,x,.93,.5175,.044,218+i,zinc)
  }
  for(const x of [.482,.595]){
    k.cyl(x,.942,.505,.048,.024,rubber,20,out)
    k.cyl(x,.942,.529,.039,.042,iron,22,out)
    k.cyl(x,.942,.551,.035,.005,zinc,22,out)
    k.box(x,.961,.554,.004,.022,.003,rubber)
    for(let i=0;i<12;i++){
      const a=2*pi*i/12
      k.box(x+.038*Math.sin(a),.942+.038*Math.cos(a),.529,.004,.004,.032,zinc,[0,0,-a])
    }
  }
  for(const s of side)for(const y of [.888,1.125])screw(k,.681*s,y,.495,.005)
}

function tapeConsole(b:Kit){
  const body=paint('plastic',0x4c4f4e,.36)
  // The operator faces north. Local zero is the floor under the CRT's
  // optical centre. The exposed transport sits on a separate rack shelf.
  b.group(18.15,0,-11.01,0,k=>{
    k.box(0,1.001,-.021,1.403,.29,.971,round(a.rim,.009))
    k.box(0,1.005,.464,1.428,.302,.057,round(disk,.006))
    recorderControls(k)
    dispatch(k)
    for(const s of side)k.box(.584*s,.845,-.032,.128,.031,.811,rubber)

    // The rounded escutcheon returns inward. The tube glass is slightly
    // crowned, so head movement displaces its reflection relative to the scan.
    k.box(0,1.643,-.156,1.423,.955,.774,round(body,.034))
    k.box(0,1.645,.232,1.472,1.007,.154,round(disk,.033))
    skin(k,[0,1.646,.311],[[1.48,1.01,.065,0],[1.469,.994,.059,.119],
      [1.406,.945,.051,.145],[1.22,.867,.079,.145],[1.181,.841,.076,.111]],body,0,5,false)
    k.box(0,1.645,.359,1.343,.957,.096,rubber)
    k.box(0,1.645,.405,1.175,.831,.018,paint('enamel',0x2b3733,.23))
    // The live raster sits between the phosphor coat and the tube skin.
    skin(k,[0,1.646,.423],[[1.206,.858,.07,0],[1.17,.832,.088,.012],
      [.932,.657,.126,.028],[.578,.411,.129,.039],[.184,.132,.054,.045]],small(a.glass),0,8,'last')
    k.cyl(.657,1.211,.455,.011,.012,charcoal,10,out)
    for(const s of side)for(let j=0;j<12;j++)
      k.box(s*.713,1.824,-.438+j*.041,.009,.238,.019,rubber)
    k.box(-.656,1.23,.458,.051,.041,.008,a.steel)
    for(const s of side)k.group(.712*s,1.341,-.23,s*pi/2,m=>{
      m.print(0,0,.001,.236,.108,serviceLabel('B1-T07','MONITOR','1992'))
      for(const u of side)for(const t of side)screw(m,.156*u,.107*t,.001,.006)
      m.box(0,.112,.014,.223,.023,.028,iron)
      for(const c of side)m.box(c*.111,.088,.009,.023,.068,.018,iron)
    })
    for(const s of side)k.box(.574*s,1.156,-.116,.111,.023,.53,rubber)
    k.group(0,1.844,-.543,pi,b=>{
      b.print(-.383,-.034,.002,.34,.161,serviceLabel('T-07-92','110V    AC','60Hz'))
      for(let j=0;j<8;j++)b.box(.262,.114-.028*j,.002,.57,.011,.004,rubber)
      for(const s of side)screw(b,.619*s,.146,.003,.008)
      b.box(.04,-.322,.004,.353,.204,.008,a.rim)
    })
    k.block(0,1.499,-.034,1.475,1.339,1.025,'console:crt')
    k.box(1.346,1.031,.072,.431,.387,.532,round(body,.008))
    for(let i=0;i<6;i++)k.box(1.346,1.131+i*.011,.339,.365,.005,.006,rubber)
    k.print(1.346,1.063,.34,.311,.065,label('AUDIO   /   SELECT','','#212320','#e1d0af',198,41))
    for(const s of side){
      k.cyl(1.346+s*.091,.958,.367,.045,.056,zinc,20,out)
      k.box(1.346+s*.091,.979,.397,.004,.032,.005,a.ink)
    }
    k.block(1.346,1.036,.111,.437,.399,.571,'console:audio')
    stock(k)
    for(const s of side){
      const x=1.346+s*.091
      screw(k,1.346+s*.19,1.192,.34,.005)
      // Red and black audio plugs serve the selector under the monitor.
      const u=.512+s*.053,v=1.072+s*.027
      k.cyl(x,v,-.219,.012,.055,zinc,9,out)
      k.cyl(u,v,-.528,.012,.046,zinc,9,out)
      for(const [a0,z] of [[x,-.256],[u,-.569]])k.cyl(a0,v,z,.014,.042,s>0?a.red:rubber,9,out)
      tube(k,[[x,v,-.273],[x,v,-.443],[1.079,v-.068,-.519],
        [.743,v-.137,-.552],[u,v-.071,-.681],[u,v,-.581]],.006,rubber,20,6)
      k.print(x,.864,.34,.095,.021,label(s<0?'CH    1':'CH    2','','#212320','#e1d0af',79,19))
    }
    // Coax patch and mains conduit terminate above the signal rack.
    for(const s of side){
      const q=s*.079
      k.cyl(q,1.458,-.56,.022,.037,zinc,9,out)
      k.cyl(q,1.458,-.586,.015,.035,charcoal,9,out)
      tube(k,[[q,1.458,-.589],[q,1.46,-.753],[.68+q,1.124,-.668],[1.609+q,.971,-.566],
        [1.788+q,1.033,-.522],[1.805+q,1.35,-.423]],.012,rubber,28,7)
      k.cyl(1.805+q,2.357,-.423,.016,2.073,a.iron,9)
      k.cyl(1.805+q,1.345,-.423,.027,.068,zinc,9)
    }
    k.box(1.81,3.344,-.418,.496,.108,.213,a.sage)
    k.box(1.81,.679,-.483,.096,1.344,.05,a.rim)
    k.box(1.81,.021,-.416,.376,.042,.225,a.rim)
    k.box(1.81,.843,-.483,.169,.018,.11,a.iron)
    k.box(1.81,1.241,-.48,.277,.202,.064,lacquer)
    k.box(1.81,1.247,-.441,.26,.171,.016,iron)
    for(const s of side){
      k.cyl(1.805+s*.079,1.339,-.424,.032,.082,charcoal,11)
      screw(k,1.81+s*.093,1.266,-.432,.006)
    }
    k.block(1.806,1.67,-.423,.332,3.34,.187,'console:feeds')
  })
}

const binding=small(paint('vinyl',0x343b35,.54))
const upholstery=paint('vinyl',0x4d6757,.388)
// Pressed pan, double vinyl welt, height lock and nylon twins. The gas-lift
// spigot is inside the five-arm hub. Each spindle joins a real fork.
function seat(k:Kit){
  turned(k,[0,0,0],[[.041,.09],[.072,.103],[.078,.158],[.051,.168],[.051,.283],
    [.062,.284],[.061,.309],[.029,.312],[.029,.38]],a.rim,17)
  k.cyl(0,.347,0,.033,.076,zinc,13)
  k.cyl(0,.373,0,.068,.027,iron,15)
  for(let i=0;i<5;i++){
    k.group(0,0,0,i*2*pi/5,b=>{
      b.rod(0,.137,.041,0,.094,.266,.023,iron,9)
      b.rod(0,.154,.041,0,.114,.263,.011,zinc,7)
      b.cyl(0,.091,.265,.025,.056,iron,9)
      b.group(0,0,.265,.404+i*.351,c=>{
        c.cyl(0,.065,0,.009,.026,zinc,7)
        c.box(0,.047,.009,.023,.028,.043,iron,[-.628,0,0])
        c.cyl(0,.034,.021,.009,.079,zinc,9,along)
        for(const s of side){
          c.cyl(.023*s,.034,.021,.034,.021,charcoal,13,along)
          c.cyl(.034*s,.034,.021,.017,.003,iron,9,along)
        }
      })
    })
  }
  k.box(0,.387,0,.258,.042,.219,a.rim)
  k.rod(.064,.388,0,.229,.354,-.023,.008,zinc)
  k.rod(.218,.356,-.021,.275,.344,-.031,.016,rubber,10)
  k.box(0,.391,.15,.079,.027,.193,iron)
  k.box(0,.611,.249,.064,.445,.028,iron,[-.082,0,0])
  k.box(0,.635,.247,.091,.134,.042,lacquer,[-.082,0,0])
  k.cyl(0,.662,.277,.028,.03,rubber,13,out)
  k.box(0,.662,.295,.036,.008,.009,zinc)
  const pan=small(a.blacktop)
  skin(k,[0,.395,0],[[.444,.398,.114,0],[.527,.448,.083,.018],[.53,.45,.079,.028]],pan)
  skin(k,[0,.417,0],[[.508,.424,.077,0],[.546,.453,.093,.012],[.554,.459,.099,.044],
    [.542,.45,.101,.072],[.473,.41,.126,.089],[.286,.286,.132,.082]],{...upholstery,shadow:true},up,5)
  skin(k,[0,.417,0],[[.551,.457,.095,.026],[.557,.463,.095,.031],[.55,.458,.097,.034]],binding,up,6,false)
  // At mid-height the cushion wraps the shoulder. The pressed back panel
  // picks up the chair post on the outside without cutting into the vinyl.
  skin(k,[0,.85,.138],[[.361,.229,.097,0],[.496,.307,.091,.013],[.54,.329,.089,.042],
    [.533,.31,.088,.079],[.483,.29,.082,.091]],{...upholstery,shadow:true},0,6)
  skin(k,[0,.85,.138],[[.539,.325,.087,.034],[.544,.333,.089,.038],[.539,.328,.089,.042]],binding,0,5,false)
  skin(k,[0,.85,.225],[[.479,.286,.082,0],[.447,.268,.078,.016]],pan,0,5)
  k.box(0,.835,.247,.13,.207,.013,a.rim)
  k.box(0,.832,.257,.077,.149,.016,iron)
  for(const h of [.773,.892])screw(k,0,h,.265,.008)
  k.print(-.127,.804,.242,.092,.043,serviceLabel('CH-82','STORES','1986'))
  nicks(k,.026,.775,.265,.019,108,zinc)
  k.block(0,.506,0,.571,1.018,.552,'console:chair')
}

const scuff=graphic('B1:chair paths',271,244,(g,w,h)=>{
  const rand=rng(911)
  for(let j=0;j<8;j++){
    g.save()
    g.translate(67+rand()*(w-134),37+rand()*(h-71))
    g.rotate(-1.22+rand()*2.1)
    for(const s of side){
      for(let i=0;i<43;i++){
        const x=rand()*84-43
        const y=s*4.8+(rand()-.5)*4.7+.0029*x*x
        if(rand()<Math.abs(x)/58)continue
        line(g,i%4?'#9c9e8a':'#8b8879',rand()*.67+.32,x,y,x+rand()*5.1,y+x*.021)
      }
    }
    g.restore()
  }
})
const skid=graphic('B1:rack moved',303,111,(g,w,h)=>{
  const rand=rng(115)
  for(let i=0;i<108;i++){
    const x=rand()*w,y=rand()**2*h*.7+19,l=Math.min(w-x,rand()**3*83)
    line(g,i%3?'#8f7356':'#c0a281',rand()**2+.26,x,y,x+l,y-2)
  }
})
function deskWear(k:Kit){
  for(const s of side){
    k.box(s*1.658,.784,0,.008,.065,1.146,iron)
    for(const t of side){
      screw(k,1.51*s+.04*t,.79,.583,.006)
      k.cyl(1.513*s,.051,t*.431,.054,.014,a.rim,10)
      k.box(1.513*s,.703,t*.43,.09,.115,.091,iron)
      screw(k,1.513*s,.698,t*.43+.046,.009)
    }
    k.print(-.45+s*.728,.835,-.23,.354,.137,skid,up)
  }
  k.print(-.32,.835,.497,.479,.132,skid,up)
  k.print(.261,.0021,.985,1.658,1.494,scuff,up,paint('trace',0xded9cc,.38))
}

function desk(b:Kit){
  b.group(18.60,0,-11.05,0,k=>{
    k.box(0,.79,0,3.32,.088,1.146,{...round(a.ash,.006),contact:124})
    k.box(0,.79,.577,3.317,.086,.009,small(a.iron))
    k.block(0,.791,0,3.32,.089,1.151,'console:top')
    k.box(0,.681,-.38,3.16,.122,.062,lacquer)
    for(const s of side){
      k.box(1.513*s,.406,0,.083,.53,.079,lacquer)
      for(const t of side){
        k.box(1.513*s,.383,.431*t,.077,.733,.078,lacquer)
        k.box(1.513*s,.017,.431*t,.102,.034,.109,rubber)
      }
      k.box(1.513*s,.704,0,.096,.087,1.003,lacquer)
      k.box(1.513*s,.107,0,.086,.076,.948,lacquer)
      k.block(1.513*s,.377,0,.108,.756,.993,'console:trestle')
    }
    deskWear(k)
    nicks(k,-.532,.794,.582,.427,77,zinc)
    k.print(-1.282,.79,.583,.294,.061,label('CCTV    CONTROL','','#2c372f','#c7b893',189,38))
  })
  // A half-turned drafting chair leaves the loading slot and rewind key
  // reachable from the aisle while retaining the measured operator station.
  b.group(18.871,0,-9.996,.316,seat)
  tapeConsole(b)
}

export function archives(b:Kit){
  archiveFinish(b)
  archiveWear(b)
  for(const tv of [false,true]){
    cabinets(b,tv)
    tubing(b,tv?12.9:-12.9)
  }
  plate(b,-.103,2.817,-10.85,-pi/2,1.902,.374,'VIDEO CONTROL','CLOSED CIRCUIT','B1',true,true)
  plate(b,.103,2.817,-10.85,pi/2,1.902,.374,'SWITCH ROOM','TO GARAGE','B1')
  plate(b,-12.9,2.86,-5.351,pi,1.819,.374,'PARKING','LOADING DOCK','B1')
  bulkhead(b,-12.91,2.507,-6.767,0,.365)
  b.box(-12.91,2.4735,-6.863,.068,1.381,.089,a.iron)
  b.box(-12.91,1.7715,-6.898,.256,.023,.201,a.iron)
  for(const s of side)b.cyl(-12.91+s*.087,1.788,-6.938,.012,.01,zinc,6)
  b.box(-12.91,2.504,-6.802,.526,.223,.07,lacquer)
  // A fixed recorder service light is fed by the activated branch.
  strip(b,18.04,-9.41,false,.389,0xcbdedb)
  desk(b)
  seep(b,20.496,3.338,-16.297,0,.887,2.424,1)
  stainAt(b,-16.82,-11.376,1.733,.855,3)
}
