// Wall tools use +Z toward the passage, X=0 on the central control joint.
// Service lines return into the wall before reaching either provider's door.
import type {Kit,Surface} from '../../shared/kit'
import {api as a,paint,side,small,pi,tube,screw,out,along,label,barrel,lock} from '../craft/shop'
import {plate} from '../structure/finish'
import {dust,rub,spall,seep} from './wear'
import {strip,zinc} from './fixtures'
import {graphic,fill,type,line,stain} from '../../../print'
const iron=small(a.iron),dark=small(a.ink),yellow=small(paint('paint',0xc29b4d,.58))
const sheathing=paint('steel',0x929992,.43),pipe=paint('enamel',0x949786,.4)
const worn=paint('steel',0x77786e,.386)
const light:Surface={mat:'enamel',color:0xbfc2b3,rough:.41,bevel:.004}
const ink=small(paint('paint',0xe6d9ad,.5))

export function saddle(k:Kit,x:number,dir:number){
  for(const z of [-.769,0,.769])k.cyl(x,.005,z,.008,.003,zinc,8)
  for(const s of side)k.box(x+s*.021*dir,.005,0,.006,.003,1.886,zinc)
}

// The handrail returns by a quarter bend, with free knuckle space behind
// the tube. Pipe clamps and rail shoes bolt to different cast-in plates.
export function passageRail(k:Kit,len:number,s:number){
  const h=len/2
  k.cyl(0,.899,.099,.027,len-.53,worn,18,along)
  k.cyl(0,2.2,.122,.051,len-.728,s>0?pipe:sheathing,18,along)
  for(const t of side){
    const x=(h-.265)*t,u=(h-.364)*t
    tube(k,[[x-.009*t,.899,.099],[x+.036*t,.899,.09],[x+.061*t,.899,.066],[x+.069*t,.899,.028],[x+.069*t,.899,.01]],.027,small(worn),10,10)
    k.cyl(x+.069*t,.899,.008,.05,.019,iron,14,out)
    k.cyl(x+.069*t,.899,.019,.033,.012,zinc,14,out)
    tube(k,[[u-.014*t,2.2,.122],[u+.048*t,2.2,.11],[u+.076*t,2.2,.077],[u+.087*t,2.2,.031],[u+.087*t,2.2,-.009]],.051,pipe,11,12)
    k.cyl(u+.087*t,2.2,.009,.097,.025,iron,14,out)
    k.cyl(u+.087*t,2.2,.024,.076,.014,small(a.oxide),14,out)
    for(const m of side)k.cyl(u+.087*t,2.2+.079*m,.025,.011,.009,zinc,6,out)
  }
  for(let i=-4;i<=4;i++){
    const x=i*len/9
    k.box(x,2.2,.01,.086,.21,.02,iron)
    k.box(x,2.2,.05,.041,.04,.067,zinc)
    k.cyl(x,2.2,.122,.061,.046,a.iron,14,along)
    for(const t of side){
      k.cyl(x,2.2+t*.083,.021,.012,.012,zinc,6,out)
      k.box(x,2.2+t*.063,.126,.054,.024,.012,zinc)
      k.cyl(x,2.2+t*.063,.139,.009,.016,iron,6,out)
    }
    k.cyl(x,.845,.006,.053,.014,iron,10,out)
    for(const t of side)k.cyl(x+.031*t,.84,.016,.009,.011,zinc,6,out)
    k.cyl(x,.845,.055,.013,.097,zinc,8,out)
    k.cyl(x,.864,.098,.012,.047,zinc,8)
    k.cyl(x,.899,.099,.031,.048,a.iron,12,along)
    if(i===-3||i===1||i===3){
      const u=x+.312*s
      for(const t of side){
        k.cyl(u+.044*t,2.2,.122,.061,.071,zinc,14,along)
        k.cyl(u+.009*t,2.2,.122,.075,.014,a.iron,16,along)
      }
      k.cyl(u,2.2,.122,.072,.007,dark,14,along)
      for(let j=0;j<6;j++){
        const a=j*pi/3
        k.cyl(u,2.2+.067*Math.cos(a),.122+.067*Math.sin(a),.008,.048,zinc,6,along)
      }
      for(const t of side)k.cyl(u+t*.132,2.2,.122,.052,.028,t<0?ink:s<0?yellow:small(a.red),12,along)
    }
  }
}

export function passageWall(k:Kit,len:number,s:number){
  k.box(0,.101,.011,len-.259,.202,.022,paint('rubber',0x343531,.59))
  k.box(0,.202,.009,len-.26,.006,.017,iron)
  for(const h of [1.12,1.17])k.box(0,h,.0017,len-.27,.018,.003,yellow)
  for(let j=-2;j<=2;j++){
    const u=j*len/6
    k.box(u,1.761,.0004,.008,1.319,.0025,small(paint('concrete',0x5b5b4e)))
    for(const t of side){
      k.cyl(u+.062*t,1.902,.001,.012,.002,small(paint('concrete',0x6e6c61)),9,out)
      k.cyl(u+.062*t,1.902,.0024,.005,.002,small(a.stone),7,out)
    }
  }
  // A sign is held off the wall by two folded stand-offs. The title and
  // arrow face different directions on opposite sides of the passage.
  for(const t of side)k.box(.642*t,1.65,.007,.038,.294,.015,iron)
  plate(k,0,1.65,.014,1.44,.277,s<0?'WEST ENTRANCE  →':'LOADING DOCK  →','SERVICE PASSAGE','J')
  for(const t of side)for(const u of side)screw(k,.686*t,1.65+.109*u,.034,.0049)
  if(s<0){
    seep(k,-len/9,2.137,.002,.0,.478,.82,14)
    k.print(-4.323,.462,.002,1.17,.426,rub,0,dust)
    k.print(4.92,.218,.003,.749,.379,spall,0,dust)
  }else{
    seep(k,-len*3/9,2.119,.002,0,.217,1.106,9)
    k.print(-2.754,.502,.003,.876,.381,rub,0,dust)
    k.print(5.61,.253,.002,1.084,.447,spall,0,dust)
  }
}

const record=graphic('J:inspection',144,178,(g,w,h)=>{
  fill(g,'#e9dbb2',0,0,w,h)
  type(g,'TEST RECORD',w/2,14,16,'#353f3e',w-10)
  for(let j=0;j<6;j++){
    const y=27+j*23
    line(g,'#677771',1,4,y,w-4,y)
    if(j<4){
      type(g,'0'+(j+4)+' / 98',42,y+12,14,'#23455e',63,'bold monospace')
      line(g,'#2d405d',1.8,89,y+11,92+j,y+19,108-j,y+6,102,y+14,122,y+9)
    }
  }
  line(g,'#6c7464',1,79,27,79,h-8)
  stain(g,w,h,.16)
})
// The sealed transfer enclosure is wired from above. A recessed green
// pilot indicates that this portion of the tunnel has a separate supply.
export function emergency(k:Kit,x:number){
  k.group(x,1.61,0,0,b=>{
    for(const t of side){
      b.box(.221*t,0,.009,.027,.543,.018,iron)
      for(const j of side)screw(b,.221*t,.256*j,.019,.0069)
      const u=.112*t
      b.cyl(u,.521,.033,.012,.589,iron,8)
      b.cyl(u,.262,.033,.021,.05,zinc,8)
      b.box(u,.423,.021,.037,.018,.041,zinc)
      b.box(u,.796,.027,.058,.042,.056,iron)
    }
    b.box(0,0,.051,.483,.469,.074,sheathing)
    b.box(0,0,.089,.461,.455,.008,dark)
    b.box(0,0,.102,.452,.447,.019,light)
    for(const j of side)barrel(b,-.225,.141*j,.079,.124,.011)
    lock(b,.191,.002,.114)
    b.print(0,.148,.113,.317,.069,label('EMERGENCY LIGHTING','J   /   CIRCUIT   02','#3b4b46','#f2e5c6',264,58))
    b.print(.073,-.065,.113,.138,.171,record)
    for(let j=0;j<5;j++){
      b.box(-.102,-.089-j*.015,.113,.144,.006,.006,dark)
      b.box(-.102,-.084-j*.015,.116,.148,.006,.013,small(light),[-.17,0,0])
    }
    b.cyl(-.097,.026,.118,.026,.016,iron,16,out)
    b.cyl(-.097,.026,.128,.019,.01,{mat:'led',color:0x93d591,emit:.56},14,out)
    b.print(-.096,-.026,.113,.123,.023,label('AC SUPPLY','','#434b45','#e0dbbd',132,29))
  })
}

export function ceilingRun(b:Kit,len:number){
  for(const [i,x] of [.96,5.22,9.95,14.18].entries()){
    const color=[0xecf7dd,0xc5dfdb,0xf5e1bd,0xd7ede2][i]
    strip(b,x,0,true,[.575,.387,.254,.494][i],color,2.22,2.423)
  }
  b.cyl(len/2,2.397,.432,.012,len-.168,iron,7,along)
  for(let i=1;i<=13;i++)b.box(i*len/14,2.399,.432,.021,.053,.043,zinc)
  for(const u of [.13,len-.13])b.box(u,2.393,.432,.11,.062,.099,iron)
}
