import type { Kit } from '../../shared/kit'
import { serviceLabel } from '../../../print'
import { api as a, up, side, pi, out, along, round, small, paint, label, screw, ring, turned, barrel, nicks, danger, bail } from './shop'
import { loan, loanHeader } from './paper'

export { gate } from './switchgear'

export function indicator(k:Kit,x:number,y:number,z:number,key:string,lit=true){
  k.cyl(x,y,z+.006,.021,.014,a.rim,16,out)
  k.cyl(x,y,z+.014,.018,.005,a.nickel,16,out)
  const on=lit?0x91fbac:0xfc4921,off=lit?0x214c35:0x57251b
  for(const state of [false,true])k.motion({key,show:state,hide:!state},u=>{
    u.cyl(x,y,z+.018,.014,.009,{mat:'led',emit:state===lit?1.9:0,circuit:9,color:state===lit?on:off,shadow:false},15,out)
  })
}

// Local origin is the cover's outer face. The insulated bail actually swings
// about the spindle. Arm length and stops are shared by both states.
export function disconnect(k:Kit,key:string){
  const col=paint('enamel',0x626f66)
  k.box(0,0,-.094,.386,.558,.185,round(col,.011))
  k.box(0,0,-.009,.395,.564,.018,round(a.sage,.005))
  k.box(0,.199,.004,.221,.081,.008,a.brass)
  k.print(0,.199,.009,.215,.075,label(key==='fuse'?'EAST LIGHTS':'RECORDING','120 V     •     60 Hz','#282c27','#eadfbf'))
  for(const x of [-.174,.174])for(const y of [-.255,.255])screw(k,x,y,0,.006)
  for(const s of side){
    barrel(k,-.196,.17*s,.002,.058,.005)
    indicator(k,s*.143,.193,.001,key,s===-1)
  }
  k.box(0,-.026,.014,.241,.224,.029,round(a.rim,.009))
  k.box(0,-.026,.034,.224,.201,.029,round(a.blacktop,.008))
  k.print(0,-.198,.001,.16,.086,danger())
  k.print(.158,-.103,.001,.061,.038,serviceLabel('E-12','DISCONN.','1987'))
  for(const s of side){
    k.box(s*.084,-.021,.064,.051,.139,.076,round(a.iron,.01))
    k.box(s*.084,-.021,.105,.035,.081,.018,a.black)
    k.cyl(s*.118,-.021,.091,.019,.029,a.steel,10,along)
    k.print(-.151,s*.109,.001,.054,.032,label(s>0?'ON':'OFF','','#29362f','#dedcc5',76,37))
  }
  k.cyl(0,-.021,.091,.011,.276,a.steel,16,along)
  k.motion({key:key==='fuse'?'fuseHandle':key,pivot:[0,-.021,.091],turn:[-1.42,0,0]},q=>{
    for(const s of side){
      q.rod(s*.083,-.021,.091,s*.083,-.143,.233,.016,a.rim,9)
      q.cyl(s*.084,-.143,.233,.025,.032,a.iron,13,along)
      q.cyl(s*.096,-.143,.233,.018,.015,a.brass,11,along)
    }
    q.cyl(0,-.143,.233,.021,.155,a.red,19,along)
    for(let i=-6;i<=6;i++)q.cyl(i*.01,-.143,.233,.0218,.003,small(a.red),16,along)
    q.cyl(0,-.143,.233,.012,.215,a.steel,12,along)
  })
  nicks(k,-.152,-.181,.001,.054,12)
}
export function fuse(b:Kit){
  // West of the first typewriter. The old free-floating test box sat on
  // the north doorway axis. Two struts carry this one outside the run.
  b.group(11.6,1.34,9.20,0,k=>{
    for(const x of [-.158,.49]){
      k.box(x,-.294,-.209,.048,2.093,.046,a.iron)
      k.box(x,-1.334,-.169,.131,.012,.142,a.steel)
      for(const s of side)k.cyl(x+s*.041,-1.323,-.124,.008,.011,small(a.iron),6)
      k.block(x,-.295,-.209,.066,2.09,.069,'switch-post')
    }
    k.box(.17,.071,-.193,.79,.875,.027,a.iron)
    k.block(.17,.071,-.105,.791,.875,.214,'branch-panel')
    // From the north door this is the first side a clerk can see.
    // An old embossed instruction between the two channels points to
    // the clear side aisle, not through the operator's desk.
    k.group(.166,.068,-.2065,pi,u=>{
      u.box(0,.16,.004,.496,.138,.008,round(a.rim,.0025))
      u.print(0,.16,.0089,.479,.119,label('EAST LIGHTS    →','DISCONNECT ON OTHER SIDE','#e1c062','#24271f',346,87))
      u.box(0,-.044,.002,.231,.096,.004,a.nickel)
      u.print(0,-.044,.0046,.219,.085,serviceLabel('E-12','LIGHTING','1987'))
      for(const s of side){
        for(const t of side)screw(u,.234*s,.16+.052*t,.008,.0045)
        for(const t of side){
          u.cyl(.324*s,.032+.328*t,.028,.016,.006,a.steel,12,out)
          u.cyl(.324*s,.032+.328*t,.035,.009,.012,a.iron,6,out)
        }
        // Pressed knockouts, paint broken by an old conduit bushing.
        for(const t of side){
          u.cyl(.214*s,-.227+t*.044,.002,.031,.004,a.rim,19,out)
          u.cyl(.214*s,-.227+t*.044,.004,.028,.003,a.iron,19,out)
        }
      }
      nicks(u,-.054,-.143,.0008,.27,33)
    })
    k.box(.17,.487,-.083,.819,.049,.288,round(a.sage,.006))
    k.print(.17,.486,.062,.473,.038,label('PANEL E   /   SERVICE STAIR   C','','#253d37','#e4d6b0',344,36))
    for(const x of [-.121,.019,.398]){
      k.cyl(x,1.141,-.114,.016,1.334,a.iron,12)
      for(const y of [.541,.93,1.774])k.cyl(x,y,-.114,.022,.052,a.steel,12)
      k.cyl(x,.375,-.114,.016,.189,a.steel,12)
    }
    k.box(.127,1.779,-.114,.684,.057,.129,a.sage)
    disconnect(k,'fuse')
    // The return location is covered by a hinged flap until line power trips.
    k.box(.357,.118,-.093,.286,.521,.176,round(a.lake,.01))
    k.box(.355,.145,-.004,.255,.337,.016,a.steel)
    const upper=.307*loanHeader.h/452,lower=.307-upper
    k.print(.355,.145+lower/2,.005,.244,upper,loanHeader)
    for(const wait of [false,true])k.motion({key:'waitKey',show:wait,hide:!wait},q=>{
      q.print(.355,.145-upper/2,.005,.244,lower,loan(wait))
    })
    for(const s of side)screw(k,.355+s*.106,.284,.005,.006)
    k.motion({key:'fuseCover',pivot:[.502,.109,.016],turn:[0,2.176,0]},u=>{
      u.box(.357,.051,.015,.278,.158,.012,round(a.shell,.004))
      u.print(.357,.052,.022,.244,.103,label('KEY RETURN','RESET TO READ','#5d3927'))
    })
    for(const y of [.003,.095])barrel(k,.501,y,.016,.056,.005)
    // The transmitter lifts free with the return slip. Leave the cradle,
    // its contact pins and the polished path of the case on the panel.
    k.box(.349,-.19,-.058,.21,.22,.139,a.rim)
    k.box(.352,-.191,.014,.163,.213,.005,round(a.iron,.001))
    k.print(.352,-.15,.017,.132,.056,label('TEST BELL','R   /   REMOTE','#282c27','#dfcf9d',152,64))
    k.box(.352,-.303,.039,.202,.017,.065,round(a.rim,.0027))
    for(const s of side){
      k.box(.352+s*.092,-.231,.035,.012,.145,.059,round(a.steel,.002))
      k.box(.352+s*.094,-.227,.067,.014,.073,.006,a.rim)
      k.cyl(.352+s*.037,-.244,.0167,.009,.0015,small(a.brass),10,out)
      screw(k,.352+s*.071,-.101,.0165,.004)
    }
    k.motion({key:'testRadio',hide:true,pivot:[.352,-.19,.041],move:[0,.005,.455],turn:[-.094,0,0]},u=>{
      u.box(.352,-.187,.041,.17,.214,.047,round(a.blacktop,.009))
      u.box(.352,-.184,.065,.156,.193,.005,round(a.rim,.004))
      u.print(.352,-.135,.068,.14,.057,label('TEST BELL','REMOTE  •  R','#c3a967','#302b26',164,67))
      u.cyl(.352,-.219,.076,.043,.018,a.steel,20,out)
      u.cyl(.352,-.219,.087,.036,.009,small(a.black),20,out)
      u.cyl(.352,-.219,.096,.031,.014,a.red,20,out)
      u.cyl(.287,-.076,.044,.01,.009,small(a.steel),9)
      u.cyl(.287,-.053,.044,.005,.04,a.rim,10)
      for(const s of side)screw(u,.352+s*.067,-.269,.068,.0035,a.iron)
    })
  })
}

export function testBell(b:Kit,x:number,z:number,angle:number){
  b.group(x,2.5,z,angle,k=>{
    k.box(0,.624,0,.286,.043,.21,a.iron)
    k.cyl(0,.381,0,.022,.475,a.steel,13)
    k.cyl(0,.17,0,.034,.067,a.iron,11)
    k.box(0,.012,0,.249,.309,.096,round(a.rim,.011))
    turned(k,[0,0,.049],[[.142,0],[.143,.052],[.139,.063],[.121,.076],[.067,.088],[.018,.092],[0,.092]],a.red,26,out)
    k.cyl(0,0,.149,.016,.017,a.nickel,12,out)
    k.rod(.117,.03,.011,.181,.029,.077,.006,a.steel)
    k.ball(.177,.029,.078,.017,a.nickel,10)
    k.print(0,.105,-.049,.166,.057,label('BELL TEST','','#cfbe90','#4c3830',120,36),pi)
  })
}

// The keyway is in the right hand C leaf. Translation and the throw
// of the plug are distinct phases. The split ring is free to hang plumb
// during the quarter-turn. Withdraw the key before the doors can swing.
export function insertedKey(b:Kit){
  b.group(30.9-.075,.916,1.2+.108,-pi/2,k=>{
    function blade(q:Kit,z:number,horizontal:boolean){
      const w=horizontal?.009:.003,h=horizontal?.003:.009
      q.box(0,0,z-.023,w,h,.043,small(a.brass))
      for(const i of [0,1,2]){
        const d=.005+i*.001
        q.box(horizontal?.004:0,horizontal?0:-.004,z-.03-i*.005,
          horizontal?d:.003,horizontal?.003:d,.003,small(a.brass))
      }
      q.cyl(0,0,z,.013,.004,small(a.brass),20,horizontal?0:along)
      q.cyl(0,0,z+.006,.003,.0043,small(a.ink),10,horizontal?0:along)
    }
    k.motion({key:'keySlide',show:true,move:[0,0,-.118]},q=>blade(q,.14,false))
    k.motion({key:'keyTurn',show:true,pivot:[0,0,0],turn:[0,0,-pi]},q=>{
      // Half travel is the vertical entry position.
      q.cyl(0,0,.0004,.024,.0017,small(a.brass),22,out)
      q.box(0,0,.0016,.027,.004,.0009,small(a.ink))
      blade(q,.022,true)
    })
    k.motion({key:'keyTag',show:true,move:[0,0,-.118]},q=>{
      ring(q,[0,-.02,.146],.021,.0019,a.nickel,[0,0,0])
      q.box(0,-.041,.146,.007,.013,.004,small(a.brass))
      q.cyl(0,-.066,.146,.026,.004,small(a.brass),22,out)
      q.print(0,-.066,.1486,.031,.029,label('C','','#c79e54','#583923',64,61))
      ring(q,[0,-.066,.1484],.023,.0007,a.brass,[0,0,0])
    })
  })
}

// Gold-plated tag, split ring, shoulder, bit and three notches. The prize
// moves with its tray only while that tray contains the C key.
export function keyDrawer(b:Kit,copy:boolean){
  const d=.273
  b.box(0,0,-.297,.355,.125,.016,a.ink)
  for(const s of side){
    b.box(s*.174,0,-.15,.013,.125,.303,a.ink)
    b.box(s*.164,-.041,-.15,.006,.018,.291,a.steel)
  }
  b.box(0,.062,-.15,.339,.009,.303,a.ink)
  b.box(0,-.056,-.15,.339,.009,.303,a.ink)
  // The light is sampled at the retracted pose, so give the recess a pilot
  // lamp above the tag. The internal liner otherwise bakes in total shadow.
  b.box(-.026,.055,-.119,.139,.006,.036,{mat:'led',color:0xffdeaa,circuit:9,emit:1.28,shadow:false})
  b.light({x:-.026,y:.051,z:-.119,w:.137,d:.035,power:.0041,circuit:9,color:0xffebc9})
  b.motion({key:copy?'takeCopy':'takeWait',move:[0,0,d]},k=>{
    k.box(0,-.044,-.14,.317,.012,.287,a.iron)
    // A shallow cork insert keeps the key near the lip, above the slides.
    const lift=copy?0:.023
    k.box(0,-.014+lift/2,-.145,.296,.048+lift,.269,round(a.ash,.005))
    k.box(-.021,.011+lift,-.115,.193,.002,.137,a.paper,-.064)
    for(const s of side)k.box(s*.154,-.001,-.146,.011,.085,.284,a.steel)
    k.box(0,0,.009,.352,.116,.017,round(copy?a.abs:a.lake,.004))
    bail(k,0,0,.019,.121)
    k.print(-.116,.014,.018,.078,.038,label('OUT','','#e4d6b7','#312c22',78,38))
    k.block(0,0,.02,.352,.116,.076,'tray')
  })
  b.motion({key:copy?'copyPrize':'waitPrize',move:[0,0,d],show:true},k=>{
    k.group(0,copy?.012:.035,-.117,copy?-.37:-.133,q=>{
      ring(q,[-.036,.004,0],.021,.002,a.nickel)
      q.cyl(-.077,.003,0,.026,.004,a.brass,20)
      q.print(-.077,.0057,0,.031,.029,label('C','','#c79e54','#583923',64,61),up)
      q.box(-.05,.003,0,.014,.003,.008,a.brass)
      q.cyl(-.007,.0035,0,.013,.004,a.brass,14)
      q.box(.018,.003,0,.038,.003,.009,a.brass)
      for(const i of [0,1,2])q.box(.023+i*.005,.003,.005,.004,.003,.006+i*.001,a.brass)
      q.box(.001,.001,0,.078,.002,.001,small(a.brass))
    })
  })
}
