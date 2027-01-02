import type { Kit } from '../../shared/kit'
import { graphic, fill, circle, type, line } from '../../../print'
import { api as a, rng, pi, side, along, up, paint, small, screw, round, nicks } from '../craft/shop'
import { pine } from './ceiling'

const slate=graphic('N-blackboard',1456,376,(g,w,h)=>{
  const r=rng(177)
  fill(g,'#314841',0,0,w,h)
  // A previous exercise, partially removed by repeated, overlapping arcs.
  for(let side=0;side<2;side++){
    const x=w*(.25+.5*side)
    type(g,'SHIFT     TIME     LINE',x,47,41,'#b7cbb00f',522,'pen:gate')
    for(let i=0;i<4;i++)line(g,'#bbcbb20d',2,x-247,86+68*i,x+251,90+68*i)
    for(let i=0;i<2;i++)line(g,'#d2d8ce09',2,x-82+154*i,19,x-84+154*i,304)
    for(let i=0;i<19;i++){
      const x0=x-319+i*35+25*r(),y0=6+r()*144
      const x1=x0-48+r()*123,y1=h-r()*181
      const bow=(r()-.431)*167
      const hue=i%2===0?'#d6dac4':'#10302d'
      for(let j=0;j<15;j++){
        const off=(j-7)*2.5
        g.beginPath()
        g.moveTo(x0+off,y0+6*r())
        g.quadraticCurveTo(x0+off+bow,177,x1+off,y1-8*r())
        g.lineCap='round'
        g.strokeStyle=hue+(j===0?'09':'05')
        g.lineWidth=j===0?2:3+r()*3;g.stroke()
      }
    }
  }
  // Dry chalk builds a bright core over a weak, slightly wider deposit.
  function lesson(s:string,x:number,y:number,size:number,width:number,accent=false){
    const pen=accent?'pen:dan':'pen:gate'
    g.save()
    g.translate(x,y);g.rotate((r()-.5)*.041);g.scale(.925,.89)
    g.save();g.translate(1.6,1.5)
    type(g,s,0,0,size,'#d3d5ab5d',width,pen)
    g.restore()
    type(g,s,0,0,size,accent?'#ddd5ab':'#c9d4c0',width,pen)
    g.restore()
  }
  lesson('EMERGENCY CALLS',331,60,55,556,true)
  lesson('1. Identify the pool.',357,146,54,571)
  lesson('2. Hold the line.',305,225,54,482)
  lesson('3. Record the time.',333,300,53,536)
  lesson('Operator   06',1083,130,73,545)
  lesson('Do not transfer 00.',1088,232,54,596,true)
  for(let i=0;i<3;i++){
    line(g,'#f0d78f86',1+r()*1.9,1230+i,268+i,1365+5*r(),266+i*2)
    line(g,'#f2e3af63',1.5,73,90+i,554,91+i)
  }
  for(let i=0;i<7900;i++){
    const x=r()*w,y=r()*h
    fill(g,i%5===1?'#e8e4c81a':'#1c373475',x,y,.6+1.25*r(),.6+r())
  }
  const dust=g.createLinearGradient(0,h,0,h-33)
  dust.addColorStop(0,'#e6dbb538');dust.addColorStop(1,'#e6dbb500')
  g.fillStyle=dust;g.fillRect(0,h-33,w,33)
})
const chalk=paint('plaster',0xe5dec4,.9)
const dust=graphic('N-chalk-dust',512,53,(g,w,h)=>{
  const r=rng(7513)
  for(let i=0;i<1121;i++){
    const x=r()*w,y=(.37+r()*.19)*h
    circle(g,i%3?'#eceacf72':'#d4d5b8c1',x,y+(r()-.5)*h*.67,1.4*r()**3+.21)
  }
})

function duster(k:Kit){
  const felt=paint('fabric',0x414343,.96)
  for(let j=0;j<6;j++){
    const z=(j-2.5)*.01
    k.box(0,.013,z,.148,.023,.009,small(felt))
    k.box(0,.002,z,.148,.004,.009,small(a.stone))
  }
  k.box(0,.029,0,.153,.011,.064,a.walnut)
  k.box(0,.04,0,.159,.014,.069,round(a.oak,.004))
  nicks(k,-.03,.04,.034,.08,271,small(a.ash))
}

function tray(k:Kit){
  // The ledger carries a 154 mm rolled tray with 120 mm exposed in
  // front of the writing plane. Leave 750 mm clear behind the lectern.
  k.block(0,.847,.043,5.9,.062,.154,'chalk-tray')
  k.box(0,.839,.043,5.9,.044,.154,round(a.iron,.004))
  k.box(0,.864,.042,5.891,.008,.137,a.steel)
  k.box(0,.861,.113,5.9,.033,.014,round(a.steel,.003))
  for(const s of side){
    k.box(s*2.943,.863,.041,.014,.03,.142,a.steel)
    for(const d of [.994,2.636]){
      const x=d*s
      k.box(x,.719,-.136,.052,.331,.018,a.iron)
      k.box(x,.809,-.02,.05,.016,.233,a.iron)
      k.rod(x,.585,-.132,x,.807,.079,.012,a.steel,7)
      screw(k,x,.571,-.127,.005)
    }
  }
  k.print(.14,.8687,.054,1.973,.103,dust,up,{mat:'trace',color:0xffffff})
  k.group(.74,.868,.062,-.084,duster)
  k.group(-.228,.868,.072,.218,q=>q.cyl(0,.007,0,.007,.082,chalk,11,along))
  k.group(-.298,.868,.066,-.357,q=>q.cyl(0,.006,0,.006,.025,chalk,9,along))
  k.group(.598,.868,.056,-.138,q=>q.cyl(0,.005,0,.005,.041,small(a.manila),9,along))
}

const grille=graphic('N-PA',172,144,(g,w,h)=>{
  fill(g,'#a69a7b',0,0,w,h)
  for(let i=0;i<23;i++)for(let j=0;j<25;j++){
    const x=8+j*6.4+(i%2)*3,y=6+i*6
    const cone=Math.hypot(x-w*.5,y-h*.5)<59
    circle(g,cone?'#39362e':'#695f48',x,y,2.31)
  }
})

// A single high-level paging speaker shared by both banks of seats.
// Surface conduit terminates under the perimeter channel above it.
function paging(k:Kit){
  k.box(0,0,.068,.423,.384,.137,round(a.walnut,.009))
  k.box(0,0,.136,.388,.337,.025,round(a.iron,.004))
  k.print(0,0,.149,.374,.322,grille)
  for(const s of side)for(const t of side)screw(k,.194*s,.168*t,.137,.004)
  k.cyl(0,.437,.033,.011,.517,a.steel,9)
  k.cyl(0,.207,.033,.018,.032,a.iron,9)
  k.box(0,.49,.021,.059,.021,.033,a.steel)
}

export function board(b:Kit){
  b.group(4.273,2.584,5.375,pi,paging)
  b.group(0,0,5.23,pi,k=>{
    // Two boards share one ash frame. Fasten to the masonry with two
    // horizontal battens, then bridge the centre joint with a moulding.
    for(const y of [.961,2.381])k.box(0,y,-.1,5.642,.089,.09,a.trim)
    k.box(0,1.675,-.03,5.77,1.646,.05,round(a.walnut,.004))
    k.box(0,1.675,-.011,5.632,1.512,.019,pine)
    k.print(0,1.665,.001,5.574,1.503,slate,0,{mat:'paint',color:0xffffff,rough:.74})
    k.box(0,1.671,.003,.019,1.514,.016,a.iron)
    for(const s of side){
      k.box(2.829*s,1.667,-.004,.093,1.552,.019,a.walnut)
      k.box(0,1.665+.77*s,-.004,5.736,.052,.023,a.walnut)
      k.box(2.784*s,1.669,.005,.014,1.494,.012,a.ash)
      for(const y of [.964,2.37])screw(k,2.831*s,y,.0055,.007,a.brass)
    }
    tray(k)
  })
}
