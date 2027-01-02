// Night desk. The incoming telephone channel and the 04 original share a
// monitoring station. Only the field cassette and the brass office tag travel
// back from the pool. H+2 reverses X; artwork is corrected during packing.
import type {Kit,Surface,XYZ} from '../../shared/kit'
import {graphic,fill,type,line,stain,serviceLabel,circle} from '../../../print'
import {api as a,side,pi,up,out,round,small,paint,label,ring,tube,screw,turned,rng,nicks} from '../craft/shop'
import {phone} from '../craft/machines'
import {gold,bronze} from './lamps'

const shell=paint('enamel',0x575e53,.40),lid=paint('enamel',0x989681,.38)
const rim=small(paint('steel',0x9a9a91,.32)),rubber=small(a.ink),slot=small(a.rim)
const ivory=small(paint('plastic',0xc9bc95,.44)),keys=small(paint('plastic',0x3a403a,.35))
const oxide=small(paint('rust',0x705338))
const screen=small(paint('plastic',0x101f1c,.145))
const glass=small(paint('glass',0x92b4a8,.137))
const indicator=(color:number,emit:number):Surface=>({mat:'led',color,emit,circuit:9,shadow:false,density:0})
const cab=paint('fabric',0x353830,.80)

const reelLabel=graphic('05:source04',216,66,(g,w,h)=>{
  fill(g,'#e1d8bd',0,0,w,h);fill(g,'#883524',0,0,w,16)
  type(g,'ORIGINAL',40,8,11,'#e9dfc7',69)
  type(g,'04   /   17  JUL',w/2,38,24,'#2c342c',w-21,'bold monospace')
  line(g,'#615449',1,10,56,w-10,56)
  stain(g,w,h,.167)
})
const dial=graphic('05:monitor-vu',174,128,(g,w,h)=>{
  fill(g,'#c3b590',0,0,w,h)
  const x=w/2,y=h-9
  for(let i=0;i<=24;i++){
    const t=(i/24-.5)*1.56,R=i%3?80:72
    const col=i<18?'#342718':'#992020'
    line(g,col,i%3?1.25:2.9,x+Math.sin(t)*R,y-Math.cos(t)*R,x+Math.sin(t)*88,y-Math.cos(t)*88)
    if(i%6===0)type(g,['20','10','5','0','+3'][i/6],x+Math.sin(t)*100,y-Math.cos(t)*100,14,col,26,'bold serif')
  }
  type(g,'VU',w/2,74,18,'#463724',62,'bold serif')
  line(g,'#7f6550',1,35,103,w-35,103)
  stain(g,w,h,.178)
})
// Recessed segmented fluorescent readout. Lit and unlit phosphor are
// printed together, keeping the gaps dark through the camcorder optics.
const display=(master:boolean)=>graphic('05:display-'+master,507,76,(g,w,h)=>{
  const tint=master?'#83deb9':'#f3ad54'
  fill(g,'#091511',0,0,w,h)
  type(g,master?'17 JUL':'16 JUL',88,38,42,tint,158,'bold monospace')
  line(g,'#577355',2.4,181,12,181,h-12)
  let x=202
  for(const char of '23:10:32'){
    if(char===':'){
      for(const y of [22,46])fill(g,tint,x-1,y,8,8)
      x+=18
      continue
    }
    const live=[63,6,91,79,102,109,125,7,127,111][Number(char)]
    const bars=[[4,9,27,9],[31,14,31,33],[31,43,31,62],[4,67,27,67],
      [0,43,0,62],[0,14,0,33],[4,38,27,38]]
    bars.forEach(([u,y,v,z],i)=>line(g,live&(1<<i)?tint:'#172d27',7.2,x+u,y,x+v,z))
    x+=44
  }
  for(let y=3;y<h;y+=4)fill(g,'#00080924',0,y,w,.7)
})
// A narrow rubbed border picks up the dirt pushed against the equipment
// feet. The broad penumbra and wall bounce still come from the lightmap.
const dirt=graphic('05:table-edges',193,152,(g,w,h)=>{
  const r=rng(952)
  for(let i=0;i<18;i++){
    const u=i/18
    fill(g,'rgba(38,22,13,'+(.006+.083*u*u)+')',i*.78,i*.8,w-i*1.56,h-i*1.6)
  }
  for(let i=0;i<163;i++){
    const x=w*r(),y=r()<.5?4+r()*9:h-r()*13
    fill(g,'#55382559',x,y,r()*3+.2,r()*1.2+.5)
  }
})
function contact(k:Kit,w:number,d:number,y=0){
  k.print(0,y+.00032,0,w*1.14,d*1.17,dirt,up,{mat:'trace',color:0x372518,rough:.94})
}
// Each meter has a real pivot behind the bezel. Its 45 mm needle stays on
// the graduated arc during a knock and returns under a damped spring.
function meter(k:Kit,x:number,master:boolean){
  const y=.204,z=-.077
  k.box(x,y,z,.101,.083,.017,round(a.blacktop,.004))
  k.print(x,y,z+.0089,.091,.069,dial,0,{mat:'paper',color:0xfff4cd,emit:.38,circuit:9})
  const pivot:XYZ=[x,y-.029,z+.011]
  k.motion({key:'meter',pivot,turn:[0,0,master?1.47:1.414]},q=>{
    q.rod(...pivot,x+.031,y+.003,z+.011,.00089,rubber,6)
  })
  k.cyl(...pivot,.0056,.003,slot,10,out)
  for(const s of side)screw(k,x+.046*s,y-.037,z+.008,.0026)
  k.box(x,y,z+.0135,.094,.07,.0014,glass)
  k.print(x,.143,z+.003,.09,.018,label(master?'04   TAPE':'00   LINE','','#3a413d','#d2c9ab',124,34))
}
function head(k:Kit){
  k.box(0,.197,-.122,.544,.201,.078,round(shell,.007))
  k.box(0,.197,-.079,.53,.185,.009,round(a.rim,.003))
  k.box(-.103,.2,-.072,.313,.133,.009,round(screen,.003))
  k.print(-.105,.28,-.073,.306,.013,label('PLAYBACK                DATE          /          TIME','','#434a43','#d2c5a3',302,22))
  for(const s of side){
    const y=.201+.032*s,master=s>0
    k.box(-.103,y,-.067,.301,.053,.003,screen)
    k.print(.022,y,-.0648,.044,.036,label(master?'04':'00','','#31362c',master?'#d5dfc8':'#f1b575',54,46))
    k.motion({key:master?'master':'syncTape',show:true},q=>{
      q.print(-.127,y,-.0648,.235,.041,display(master),0,{mat:'paper',color:0xffffff,emit:.65,circuit:9})
    })
    k.box(-.103,y,-.063,.297,.049,.001,glass)
    for(const h of [.12,.273])screw(k,s*.258,h,-.074,.003)
    k.box(.271*s,.195,-.123,.017,.188,.089,round(slot,.003))
    for(let j=0;j<4;j++)k.box(s*.28,.168+j*.018,-.123,.001,.006,.056,rubber)
  }
  meter(k,.107,true);meter(k,.215,false)
  k.print(.161,.268,-.0737,.194,.021,label('LINE   MONITOR   /   2 CH','','#343b34','#daccaa',217,28))
  k.group(-.129,.199,-.162,pi,t=>{
    for(const dx of [-.369,.107])for(const dy of [-.076,.076])screw(t,dx,dy,.00052,.0042)
    t.print(0,0,.0004,.142,.069,serviceLabel('PA-0605','LINE MONITOR','1995'))
    for(let j=0;j<14;j++)t.box(-.339+.012*j,0,.0009,.006,.086,.001,rubber)
  })
}
function field(k:Kit){
  // 219 x 91 x 37 mm, including the protective tape sled on 04.
  k.box(0,.098,0,.233,.018,.106,rubber)
  k.motion({key:'seatTape',move:[0,-.022,0]},q=>{
    q.box(0,.131,0,.227,.005,.099,slot)
    for(const s of side)q.box(.113*s,.14,0,.004,.022,.1,rim)
    q.box(0,.133,-.048,.219,.019,.002,rim)
  })
  for(const s of side){
    k.box(.12*s,.111,0,.007,.037,.106,keys)
    for(const t of side)k.cyl(.113*s,.118,.033*t,.0029,.022,rim,8)
  }
  k.motion({key:'master',show:true,carrier:{key:'seatTape',rise:-.022}},q=>{
    q.box(0,.152,0,.219,.037,.091,round(paint('plastic',0x292d2a,.37),.004))
    q.print(0,.171,0,.174,.054,reelLabel,up)
    for(const s of side)for(let j=0;j<4;j++)q.box(.099*s,.171,(j-1.5)*.017,.011,.0008,.005,slot)
  })
}
function transport(k:Kit){
  // A standard compact logger cassette stays in the fixed PBX channel.
  k.box(0,.109,0,.133,.011,.084,slot)
  k.box(0,.121,0,.105,.013,.065,round(rubber,.003))
  k.box(0,.128,0,.089,.0018,.047,ivory)
  k.print(0,.1298,.018,.081,.009,label('00     •     PBX','','#a1462c','#f6d796',124,23),up)
  for(const s of side){
    const x=.024*s,z=-.005
    k.cyl(x,.13,z,.014,.002,slot,14)
    k.cyl(x,.131,z,.008,.003,ivory,12)
    k.motion({key:'reel',pivot:[x,.133,z],turn:[0,2*pi*(s<0?2.08:1.34),0]},q=>{
      for(let j=0;j<3;j++)q.box(x,.133,z,.002,.0011,.012,rubber,[0,j*pi/3,0])
      q.box(x+.009,.133,z,.007,.0011,.002,ivory)
    })
  }
  k.box(0,.137,0,.111,.002,.066,glass)
  for(const s of side)k.box(.057*s,.127,0,.004,.023,.073,keys)
}
function recorder(k:Kit){
  contact(k,.537,.345)
  for(const s of side)for(const t of side)k.cyl(.221*s,.006,.133*t,.021,.012,rubber,11)
  k.box(0,.031,0,.533,.038,.339,round(a.blacktop,.007))
  k.box(0,.067,0,.561,.043,.36,round(shell,.006))
  k.box(0,.097,0,.553,.017,.351,round(lid,.003))
  head(k)
  k.group(-.137,0,.008,0,field)
  k.group(.116,0,.004,0,transport)
  for(let i=0;i<8;i++)k.box(.018,.106,-.025+.009*i,.038,.001,.004,rubber)
  for(const x of [.212,.256]){
    k.cyl(x,.108,.012,.017,.005,slot,14)
    k.cyl(x,.12,.012,.014,.023,keys,14)
    k.cyl(x,.132,.012,.012,.002,lid,14)
    k.box(x+(x>.24?-.004:.003),.1331,.006,.0023,.0006,.008,rubber,[0,x>.24?.47:-.38,0])
  }
  for(const x of [.212,.256]){
    for(let i=0;i<=8;i++){
      const a=-2.16+.54*i
      k.box(x+.019*Math.sin(a),.10594,.012-.019*Math.cos(a),.00093,.00066,i%4?.0028:.0048,rubber,[0,-a,0])
    }
  }
  k.print(.234,.1061,-.029,.077,.023,label('L     •     R','','#474b40','#d4c7a3',111,34),up)
  k.box(-.131,.108,.122,.251,.006,.059,slot)
  const titles=['EJECT','STOP','REW','PLAY','FWD','SYNC']
  for(let i=0;i<6;i++){
    const x=-.232+i*.04
    const key=(b:Kit)=>{
      b.box(x,.12,.121,.037,.018,.048,round(i===1?a.red:i===3?a.teal:ivory,.003),[.099,0,0])
      b.print(x,.1298,.123,.032,.015,label(titles[i],'',i===1?'#8c4428':i===3?'#254540':'#c9c1a4',i===1||i===3?'#e7ddbe':'#292e28',72,30),[-pi/2+.099,0,0])
    }
    if(i===3||i===5)k.motion({key:i===3?'syncTape':'seatTape',move:[0,-.008,0]},key)
    else key(k)
  }
  k.print(.109,.1069,.12,.158,.047,label('COMPARE','00  •  PBX    /   04  •  MASTER','#253932','#e3d6ae',244,78),up)
  for(let i=0;i<6;i++)k.box(.236,.1063,.079+i*.012,.056,.0014,.005,rubber)
  k.print(-.011,.066,.181,.388,.028,label('PORT  ALDER     /     PA - 0605      LINE   RECORDER','','#313631','#d1c6a7',424,39))
  for(const s of side){
    screw(k,s*.255,.066,.18,.0041)
    k.box(s*.279,.061,.071,.006,.029,.138,keys)
  }
  nicks(k,-.139,.048,.179,.14,712,small(rim))
  k.cyl(.219,.064,.184,.012,.012,slot,12,out)
  k.cyl(.219,.064,.191,.008,.004,indicator(0xb1de71,.82),12,out)
}
// A captive long-frame jack slides in the upper guide. The knurled part
// stays in the hand; the metal barrel disappears up the spring sleeve. The
// line from the sleeve to the recorder never follows the travelling plug.
function jack(k:Kit){
  contact(k,.157,.218)
  const z=.025
  k.box(0,.032,0,.156,.064,.218,round(a.blacktop,.009))
  k.box(0,.066,0,.15,.007,.214,round(shell,.003))
  k.box(0,.171,-.081,.131,.205,.036,round(shell,.005))
  k.box(0,.251,-.021,.131,.046,.156,round(shell,.005))
  k.box(0,.277,.014,.124,.007,.083,lid)
  k.print(0,.281,.014,.079,.069,label('00','PBX','#7c3120','#eed39b',102,87),up)
  k.print(0,.25,.0577,.114,.034,label('PULL  UP','','#922e19','#eadab5',128,37))
  nicks(k,.002,.227,.056,.105,835,rim)
  k.cyl(0,.212,z,.016,.033,slot,17)
  k.cyl(0,.196,z,.014,.007,gold,16)
  k.cyl(0,.191,z,.01,.004,rubber,17)
  for(const s of side){
    k.cyl(.051*s,.283,.014,.004,.004,rim,8)
    k.rod(.056*s,.069,-.046,.056*s,.229,-.046,.005,rim,8)
    k.cyl(.056*s,.073,-.046,.008,.008,slot,9)
    screw(k,.064*s,.035,.109,.004)
  }
  k.box(0,.153,-.06,.112,.122,.006,round(a.ink,.0025))
  for(const s of side){
    k.box(.042*s,.154,-.0565,.002,.071,.001,bronze)
    for(const y of [.11,.133,.156,.179,.202])k.box(.046*s,y,-.0563,.01,.0017,.001,bronze)
  }
  for(const s of side){
    k.cyl(s*.054,.0698,-.002,.0045,.002,rim,8)
    k.rod(.051*s,.071,-.004,.057*s,.071,.0005,.00063,slot,5)
  }
  k.print(0,.035,.1095,.107,.039,label('00    RETURN','DISCONNECT','#54322d','#eee0bf',144,54))
  k.cyl(0,.074,z,.026,.009,gold,17)
  ring(k,[0,.079,z],.0185,.002,rim)
  k.cyl(0,.079,z,.012,.002,rubber,16)
  k.print(.048,.0701,.076,.043,.028,label('00','','#d9c69a','#39372f',64,42),up)
  k.cyl(-.049,.071,.076,.01,.006,keys,14)
  k.motion({key:'pullCord',hide:true},q=>{
    q.cyl(-.049,.076,.076,.006,.004,indicator(0xed5b2e,2.5),14)
  })
  // The tip rests 23 mm inside the socket. After the lift the 00 jack
  // is completely clear and the upper shaft still occupies the guide.
  k.motion({key:'pullCord',move:[0,.050,0]},q=>{
    q.cyl(0,.076,z,.0066,.032,gold,15)
    q.cyl(0,.060,z,.00595,.006,a.brass,14)
    q.cyl(0,.066,z,.0068,.002,slot,13)
    q.cyl(0,.087,z,.015,.01,rim,16)
    turned(q,[0,.091,z],[[.017,0],[.021,.003],[.021,.01],[.018,.014],[.015,.03],
      [.018,.035],[.019,.04],[.019,.044],[.009,.046]],paint('plastic',0x972612,.38),18)
    for(const y of [.098,.102,.126])ring(q,[0,y,z],y===.126?.018:.021,.0011,a.red,up,14)
    q.cyl(0,.17,z,.0065,.068,rim,12)
    q.cyl(0,.136,z,.012,.004,slot,12)
  })
  k.rod(.038,.18,-.093,.038,.18,-.132,.009,rubber,9)
  k.rod(-.219,.061,-.181,-.219,.061,-.152,.008,rubber,9)
  tube(k,[[.038,.18,-.132],[.039,.168,-.151],[.017,.03,-.209],[-.032,.007,-.224],
    [-.148,.005,-.226],[-.208,.025,-.215],[-.219,.061,-.191],[-.219,.061,-.172]],.0046,small(cab),30,6)
}
// Water squeezes out of the salvaged cord into the felt. Keep most of the
// mark under the cord and plate, with just a darker nap along their edges.
const soaked=graphic('05:water-on-felt',201,352,(g,w,h)=>{
  const r=rng(9337)
  g.save()
  g.translate(103,218)
  g.rotate(-.063)
  for(let i=0;i<12;i++){
    g.fillStyle='#071b191b'
    g.fillRect(i*.7-88,i*.8-105,176-i*1.4,210-i*1.6)
  }
  g.restore()
  for(let i=0;i<97;i++){
    const a=r()*.96+.015
    circle(g,'#0c21196d',w*a,44+r()*87,1+r()*12)
  }
  for(let i=0;i<23;i++){
    const x=r()>.46?5+r()*13:w-5-r()*13,y=37+r()*(h-54)
    circle(g,'#051511c2',x,y,1.6+r()*3.9)
    circle(g,'#8d99937a',x-.6,y-.95,.7+r()*.5)
  }
})
const badgeFace=graphic('05:brass-041',235,239,(g,w,h)=>{
  const brass='#3b2916'
  type(g,'POOL   03',w/2,48,24,brass,w-32,'bold serif')
  line(g,brass,2,29,72,206,72)
  type(g,'041',w/2,132,99,brass,w-36,'bold serif')
  line(g,brass,2,29,186,206,186)
  type(g,'STAFF',w/2,207,18,brass,112,'bold serif')
})
function receipt(k:Kit){
  contact(k,.263,.482)
  const velvet=paint('fabric',0x264239,.86)
  k.box(0,.008,0,.262,.016,.482,round(a.walnut,.007))
  k.box(0,.018,0,.247,.005,.466,velvet)
  for(const s of side){
    k.box(.125*s,.023,0,.012,.022,.479,bronze)
    k.box(0,.023,.235*s,.239,.022,.011,bronze)
  }
  k.print(0,.021,.188,.197,.046,label('BRASS TAG','RETURN HERE','#2c4636','#c8ac77',207,52),up)
  k.print(0,.021,-.206,.169,.034,label('LOSS    /    041','','#ac9d79','#72392b',186,38),up)
  for(const s of side)for(const t of side)
    k.cyl(.125*s,.0341,.214*t,.004,.00076,gold,11)
  // The recovered tag is moved across the felt, not placed on the line
  // connector. Keep the two pits and the asymmetric burr from the rail.
  k.motion({key:'done',show:true},q=>{
    q.print(0,.02085,-.019,.224,.349,soaked,up,{mat:'trace',color:0x607771,rough:.52})
  })
  // Visibility starts at k=.5 as the tag clears the apron, 121 mm up.
  // It comes from the visitor side and settles 0.1 mm above the felt.
  k.motion({key:'consign',show:true,move:[0,-.241,-.489]},q=>{
    q.group(0,.2716,.519,.064,b=>{
      b.box(0,0,0,.166,.020,.197,round(paint('brass',0xb69660,.33),.009))
      b.box(0,.011,0,.153,.005,.181,round(a.brass,.005))
      b.print(0,.0146,.001,.143,.151,badgeFace,up)
      for(const [x,y] of [[-.073,.051],[-.069,.023]]){
        b.cyl(x,.015,-y,.007,.003,oxide,8)
        b.rod(x-.006,.018,.003-y,x+.002,.018,.005-y,.0018,rim,6)
      }
      b.rod(-.049,.016,.047,.072,.016,.025,.0023,oxide,7)
      b.rod(-.05,.0162,.05,.071,.0162,.028,.0008,rim,6)
      for(const [x,z,r] of [[-.05,-.076,.0035],[.062,.054,.0022],[.032,-.077,.0029],[.043,-.081,.0017]])
        b.ball(x,.0138,z,r,glass,7)
      ring(b,[0,.005,-.119],.027,.004,gold,up,21)
      b.box(0,.007,-.104,.017,.009,.044,gold)
      const cord=small(paint('fabric',0x92271d,.62))
      // The last turns stayed attached. The wet strands trail behind
      // the ring, so the stamped face and old scrape stay readable.
      const strand:XYZ[]=[[.009,.0036,-.116],[.012,.018,-.147],[.043,.008,-.172],[.076,.004,-.158],
        [.078,.004,-.129],[.042,.008,-.131],[.012,.007,-.175],[-.043,.009,-.187],
        [-.089,.004,-.155],[-.067,.008,-.134],[-.037,.022,-.158],[-.011,.014,-.142],
        [-.008,.0036,-.116]]
      tube(b,strand,.0124,cord,58,10)
      tube(b,strand.map(([x,y,z])=>[x+.003,y+.011,z+.005]),.0024,
        small(paint('fabric',0xb6402c,.56)),52,5)
    })
  })
}
function wiring(k:Kit){
  // Data and power enter underneath the writing shelf through a grommet.
  for(const s of side){
    const x=.054*s
    k.cyl(x,.002,-.314,.021,.004,slot,14)
    k.cyl(x,.005,-.314,.015,.003,rubber,12)
    k.rod(x,.059,-.174,x,.059,-.207,.008,rubber,9)
    tube(k,[[x,.059,-.204],[x,.054,-.222],[x+s*.019,.007,-.246],
      [x+s*.037,.005,-.302],[x,.023,-.316],[x,.005,-.314]],.0038,small(cab),19,6)
  }
}
export function consoleDesk(k:Kit){
  k.group(1.277,0,.025,0,q=>{recorder(q);wiring(q)})
  k.group(1.726,0,.02,0,jack)
  k.group(2.131,0,.015,-.049,q=>{contact(q,.233,.215);phone(q)})
  k.group(.796,0,.063,-.023,receipt)
}
