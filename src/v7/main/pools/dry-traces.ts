// Wear on the original tank shell, in P−1 metres. Keep the tread centres
// and their hit areas in trail.ts. Grilles and adjacent traces live here.
import type {Kit,Surface} from '../../shared/kit'
import {fill,graphic,line} from '../../../print'
import {out,rng,small} from '../craft/shop'
import {black,brass,dull,lining,pi,sides,steel,up} from './construction'
import {waters} from './data'

const liner:Surface={mat:'trace',color:0xfaf9eb,rough:.92,density:8}
const old=small({...dull,color:0x948f7e,rough:.45})
const fresh=small({...steel,color:0xb9c0bf,rough:.35})
const oxide=small({...black,color:0x4c524b})
const bolts=small({...brass,color:0x938666})
const below=waters.well.bottom

// Broken mineral rim left behind as the last film evaporated. Dry
// silt accumulates on the leading edge and in a few low patches.
const fan=graphic('pool:25 pan residue',238,167,(g,w,h)=>{
  const random=rng(163)
  for(let i=0;i<14;i++){
    const a=random()*2*pi,b=random()*.71+.15
    const phi=.318+random()*.058
    for(let j=0;j<253;j++){
      const angle=a+b*random()
      const edge=phi+.043*Math.cos(4*angle+.343)+.027*Math.sin(7*angle)+.049*Math.sin(2*angle)
      const r=edge*(j%5<1?Math.sqrt(random()):1+(random()-.65)*.26)
      const x=(.5+Math.cos(angle)*r)*w,y=(.5+Math.sin(angle)*r)*h
      if(random()<.45)continue
      fill(g,random()>.58?'rgba(105,103,75,.24)':'rgba(144,138,106,.34)',x,y,
        1+random()*2,.43+random()**2*1.56)
    }
  }
})
function residue(b:Kit,x:number,z:number,w:number,d:number,a:number){
  b.group(x,below,z,a,k=>k.print(0,.00084,0,w,d,fan,up,liner))
}

// The low edge of a fitting leaves streaks below it. Their individual
// tails end at different heights with a ring of lime at the source.
const deposit=[0,1].map(i=>graphic('pool:02 sediment '+i,167,159,(g,w,h)=>{
  const random=rng(i?971:809)
  for(let j=0;j<165;j++){
    const x=(.5+(random()-.5)*.9)*w,t=1-((x/w-.5)*2)**2
    const l=h*(.08+.82*random()**3)*t
    const y=4+random()*17
    const grad=g.createLinearGradient(0,y,0,y+l)
    grad.addColorStop(0,'rgba(89,63,39,.36)')
    grad.addColorStop(.24,'rgba(129,92,57,.16)')
    grad.addColorStop(1,'rgba(119,106,58,0)')
    g.fillStyle=grad;g.fillRect(x,y,.55+random()*4,l)
    for(let j=0;j<21;j++){
      const v=random()**3
      const stain=random()<.34?'rgba(238,232,189,.58)':'rgba(82,64,46,.24)'
      fill(g,stain,x+random()*5,y+v*l,random()*2.5,random()*1.8)
    }
  }
  // A lighter, drier crust remains where the tank was regularly brushed.
  if(i){
    g.save();g.globalCompositeOperation='source-atop'
    fill(g,'rgba(141,146,122,.59)',0,0,w,h);g.restore()
  }
}))

function inlet(b:Kit,x:number,s:number){
  const z=s*(waters.well.b-.014),h=-1.271
  b.group(x,h,z,s>0?pi:0,k=>{
    const metal=x>1?fresh:old
    k.print(0,-.346,.0014,.344,.43,deposit[1],0,liner)
    k.cyl(0,0,.004,.161,.008,oxide,20,out)
    k.cyl(0,0,.012,.155,.011,metal,20,out)
    k.cyl(0,0,.02,.121,.006,old,18,out)
    k.cyl(0,0,.026,.095,.007,black,18,out)
    for(let j=-3;j<=3;j++){
      const w=2*Math.sqrt(.097**2-(.024*j)**2)
      k.box(0,j*.024,.033,w,.012,.014,metal,[-.288,0,0])
    }
    for(let i=0;i<4;i++){
      const a=pi*(i*.5+.25)
      k.cyl(.137*Math.cos(a),.137*Math.sin(a),.02,.009,.005,bolts,6,out)
    }
  })
}

function sump(b:Kit){
  // Split casting with bearing ledges and two common crossbars below
  // the fingers. Keep the top 13 mm clear of the soil pocket.
  b.group(6.89,below,.005,0,k=>{
    k.box(0,.002,0,.751,.004,.634,oxide)
    k.box(0,.004,0,.691,.004,.563,black)
    for(const s of sides){
      k.box(s*.354,.008,0,.038,.008,.611,old)
      k.box(0,.008,s*.286,.67,.008,.039,old)
      k.box(0,.007,s*.175,.67,.004,.024,old)
      for(const t of sides){
        k.cyl(s*.354,.0125,.276*t,.013,.003,bolts,8)
        k.box(s*.354,.0143,.276*t,.017,.0008,.003,black,.21*s-1.08*t)
      }
    }
    for(let j=-8;j<=8;j++)k.box(j*.039,.011,0,.018,.005,.563,j>0?fresh:old)
  })
  residue(b,6.893,-.121,1.854,1.337,.367)
}

export function wellFittings(b:Kit){
  sump(b)
  for(const s of sides){
    for(const x of [-1.62,3.58,8.78])inlet(b,x,s)
    // The dark heel sits at the grout fillet, below the residual water.
    const {l,r,b:z}=waters.well
    const a=l+.36
    b.box((r+a)/2,below+.034,(z-.024)*s,r-a,.068,.02,{mat:'grout',color:0x879287,density:4})
    // Bypass ports at the normal operating datum. Each face bears
    // on the 16 mm trim. Any deposits start below the bottom flange.
    for(const [i,x]of [-3.804,1.337,6.501,10.494].entries()){
      b.group(x,-.099,(z-.016)*s,s>0?pi:0,k=>{
        k.box(0,0,.004,.484,.113,.008,old)
        k.box(0,0,.009,.462,.098,.003,black)
        k.print(0,0,.012,.468,.101,weir,0,{...dull,color:0xeceee9,density:8})
        if(s*(i-1)<1)k.print(0,-.206,-.0004,.46,.272+i*.031,deposit[1],0,liner)
      })
    }
  }
  residue(b,7.696,.873,.483,.607,.61)
  residue(b,2.994,-.324,1.286,.417,.239)
  residue(b,2.784,.398,.978,.361,-.116)
  residue(b,-4.707,-.002,1.156,.846,-.39)
}

const weir=graphic('pool:25 skimmer',261,64,(g,w,h)=>{
  fill(g,'#a1a495',0,0,w,h)
  for(let i=0;i<5;i++){
    const y=8+i*11
    fill(g,'#545a54',17,y-1,w-34,7)
    fill(g,'#c5c4b9',17,y+6,w-34,1)
    g.clearRect(18,y+1,w-36,4)
  }
  for(const x of [8,w-8])for(const y of [9,h-9]){
    g.fillStyle='#52534b';g.beginPath();g.arc(x,y,3.67,0,2*pi);g.fill()
    line(g,'#a2a691',1.3,x-2.21,y+1,x+2.21,y-1)
  }
  const r=rng(1596)
  for(let i=0;i<86;i++)fill(g,'rgba(79,61,44,.35)',r()*w,h-11*r()**2,r()*4,r()*1.3)
})

function skimmer(b:Kit,x:number,j:number){
  // The return fascia of edge() stands proud of the tank shell by
  // 16 mm. Seat the flange on its *outer* face, clear of the lip.
  b.group(x,-.101,14.184,pi,k=>{
    k.box(0,0,.003,.598,.143,.006,old)
    k.box(0,0,.007,.588,.135,.004,black)
    k.print(0,0,.012,.581,.13,weir,0,{...dull,color:0xe2e5df,density:11})
    k.box(0,.073,.009,.607,.006,.018,fresh)
    if(j%3!==0)k.print(0,-.473,-.0137,.612,.732,deposit[j%2],0,liner)
  })
}

function retile(b:Kit,x:number,z:number,s:number){
  // The deck tiling on the return face has a 0.67 × 12 inch pitch.
  // A failed inlet was repaired with smaller four-inch pool ceramics.
  const original=.3048*(Math.round(.67*1024)/1024)
  const mid=Math.round(x/original)*original
  b.group(mid,-8*original,z,s>0?pi:0,k=>{
    k.box(0,0,.001,original*4,.408,.002,{mat:'grout',color:0x798878,density:6})
    k.box(0,0,.0025,original*4-.005,.403,.002,{...lining,color:0xadc7c4,rough:.48})
    k.print((s>0?1:-1)*(mid-x),-.258,.0048,.282,.303,deposit[+(x< -20)],0,liner)
  })
}

export function dryFittings(b:Kit){
  for(let j=0;j<9;j++)skimmer(b,-32.244+j*2.42,j)
  retile(b,-25.781,14.2,1)
  retile(b,-16.578,-3.31,-1)
  retile(b,-11.774,-3.31,-1)
  for(const x of [-29.23,-14.423])for(const z of [4.108,11.97]){
    const fresh=x< -20
    residue(b,x-(fresh?.13:-.095),z+.047,fresh?1.82:1.49,z>5?.883:1.106,z>5?.271:-.116)
  }
  residue(b,-6.867,-.029,1.983,.977,.032)
  residue(b,-8.93,-.336,1.206,.431,-.073)
  residue(b,-20.691,1.742,.732,.567,.59)
}

// Below a serviceable slot diffuser the screws and end caps remain
// separate from the small fins. Leave the wall tile intact at the ends.
function airReturn(b:Kit,x:number,z:number,yaw:number,w:number){
  b.group(x,3.448,z,yaw,k=>{
    k.box(0,0,.006,w,.316,.012,{...dull,color:0x969f95})
    k.box(0,0,.014,w-.066,.261,.005,black)
    k.box(0,.143,.021,w-.035,.013,.019,fresh)
    k.box(0,-.14,.026,w-.026,.012,.039,old)
    for(let j=-3;j<=3;j++){
      k.box(0,j*.035,.031,w-.057,.014,.038,fresh,[-.38,0,0])
    }
    for(const a of [-.5,0,.5]){
      const u=(w-.039)*a
      k.box(u,0,.033,.019,.296,.043,a?old:fresh)
      if(a)k.cyl(u,0,.057,.007,.005,old,6,out)
    }
  })
}
function toe(b:Kit,x:number,z:number,yaw:number,w:number){
  b.group(x,0,z,yaw,k=>{
    k.box(0,.069,.007,w,.138,.014,{...lining,color:0x93a9a3,rough:.493,density:4})
    k.box(0,.141,.008,w,.006,.017,oxide)
    k.box(0,.007,.02,w,.014,.012,{mat:'grout',color:0x82908b,density:4})
  })
}
export function wellReturn(b:Kit){
  const z=5.66
  for(const x of [-1.582,10.504])airReturn(b,x,z,pi,1.193)
  airReturn(b,10.504,-z,0,1.193)
  toe(b,4.476,z,pi,19.664)
  for(const [a,c]of [[-5.356,3.179],[5.621,14.308]])toe(b,(a+c)*.5,-z,0,c-a)
}
export function laneReturn(b:Kit){
  for(const z of [-2.584,14.102])airReturn(b,-37.25,z,pi/2,1.508)
  for(const x of [-29.48,-13.64])airReturn(b,x,-5.66,0,1.508)
  toe(b,-37.25,5.76,pi/2,22.619)
  toe(b,-21.56,17.13,pi,31.259)
  for(const [a,c]of [[-37.189,-22.781],[-20.339,-6.084]])toe(b,(a+c)*.5,-5.66,0,c-a)
}
