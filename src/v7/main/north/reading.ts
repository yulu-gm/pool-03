import type { Kit, Rotation, Surface } from '../../shared/kit'
import { rooms } from '../../shared/world'
import { api as a, along, out, pi, side, small, screw, tube } from '../craft/shop'
import { graphite, mint, pale } from './ceiling'

// Pitch in the local YZ plane. The lens, backing, folded lips and the
// source use the same frame. Leave a 2 mm air gap in front of the source.
function strip(k:Kit,id:string,w:number,flux:number,color:number,pitch:number,circuit=0,distribution?:'strip'){
  const c=Math.cos(pitch),s=Math.sin(pitch),turn:Rotation=[pitch,0,0]
  const d=.071
  function box(x:number,y:number,z:number,width:number,h:number,depth:number,surface:Surface){
    k.box(x,c*y-s*z,s*y+c*z,width,h,depth,surface,turn)
  }
  box(0,.045,0,w+.046,.045,d+.024,pale)
  box(0,.018,0,w+.021,.01,d+.014,graphite)
  box(0,.007,0,w,.01,d,{mat:'lamp',color,circuit,emit:2.42*flux/(w*d)})
  for(const t of side){
    box(t*(w/2+.012),.027,0,.022,.054,d+.023,mint)
    box(0,.013,t*(d/2+.006),w+.002,.024,.009,pale)
    box(t*(w/2-.026),.043,d/2+.013,.035,.016,.005,a.steel)
  }
  k.light({x:0,y:0,z:0,w,d,id:'task:'+id,power:flux,color,circuit,normal:[0,-c,-s],distribution})
}

// Clamp to the steel cap of the first overnight sorting desk. Take the
// cable down the back of the partition, clear of the AM tray and clip.
function mail(k:Kit){
  k.group(-3.024,0,-3.97,0,b=>{
    b.box(.589,1.225,0,.154,.015,.083,graphite)
    for(const t of side){
      b.box(.589,1.181,.037*t,.154,.077,.009,a.iron)
      screw(b,.589+t*.054,1.183,.0415,.005)
    }
    b.cyl(.589,1.386,0,.012,.31,a.steel,10)
    b.cyl(.589,1.243,0,.023,.027,graphite,10)
    b.cyl(.589,1.542,0,.025,.057,mint,12,along)
    b.rod(.589,1.542,0,.712,1.561,.224,.013,a.steel,11)
    b.box(.712,1.555,.222,.078,.036,.065,graphite)
    b.group(.712,1.487,.229,0,q=>strip(q,'mail',.488,.064,0xffdda7,-.131))
    tube(b,[[.572,1.538,.013],[.551,1.481,.004],[.563,1.217,-.056],
      [.556,1.123,-.051],[.56,.766,-.043]],.0034,small(a.ink),16,6)
  })
  // The wall rack has a separate task circuit for deciphering the slots.
  for(const bank of side)k.group(bank*2.75,2.246,-7.3,0,b=>{
    for(const t of side){
      const x=t*1.092
      b.box(x,.014,.182,.066,.028,.181,a.iron)
      b.box(x,.022,.42,.04,.023,.381,mint)
      b.cyl(x,.032,.152,.009,.012,a.steel,7)
    }
    for(const t of side)b.group(t*.625,-.014,.58,0,q=>strip(q,'slots',1.177,bank>0?.112:.083,bank>0?0xdceae6:0xffedc9,.344))
  })
}

// The ward's only working exam light is bolted above the middle cot
// along the solid wall. A rigid conduit rises out of the headwall duct.
function exam(k:Kit){
  k.box(0,2.082,.023,.221,.271,.046,graphite)
  k.cyl(0,1.629,.025,.012,.666,a.steel,10)
  k.box(0,1.602,.01,.068,.034,.021,mint)
  k.box(0,2.088,.066,.171,.224,.049,pale)
  for(const t of side)for(const u of side)screw(k,t*.087,2.082+u*.11,.046,.0041)
  k.box(.046,2.029,.1,.035,.051,.02,a.ink)
  k.box(.046,2.031,.114,.022,.038,.012,a.red,[.144,0,0])
  k.cyl(0,2.112,.128,.049,.116,mint,16,out)
  k.cyl(0,2.112,.182,.025,.121,graphite,12)
  for(const s of side){
    k.rod(.029*s,2.127,.181,.259+.029*s,2.308,.792,.015,pale,10)
    k.rod(.259+.029*s,2.308,.792,.029*s,2.112,1.399,.015,pale,10)
  }
  for(const [x,y,z] of [[0,2.127,.181],[.259,2.308,.792],[0,2.112,1.399]]){
    k.cyl(x,y,z,.044,.084,mint,14,along)
    k.cyl(x,y,z,.016,.089,a.steel,8,along)
  }
  k.cyl(0,2.044,1.399,.02,.117,graphite,11)
  k.cyl(0,1.983,1.399,.081,.072,mint,22)
  k.cyl(0,1.933,1.399,.117,.06,pale,24)
  k.cyl(0,1.902,1.399,.122,.023,graphite,28)
  k.cyl(0,1.888,1.399,.102,.009,{mat:'lamp',color:0xffe2bf,emit:3.52},28)
  // Inscribe the baking rectangle in the opal lens.
  k.light({x:0,y:1.881,z:1.399,w:.143,d:.143,color:0xffe2bf,id:'task:exam',power:.063})
  for(const s of side)k.rod(s*.099,1.939,1.435,s*.147,1.939,1.551,.007,a.steel,9)
  k.cyl(0,1.939,1.551,.011,.302,pale,13,along)
}

// Concealed cable through one of the two brackets. A steeper pitch on
// the board keeps the tubes out of the trainees' normal sight line.
function wash(k:Kit,id:string,width:number,reach:number,flux:number,color:number,angle:number,circuit=0,distribution?:'strip'){
  for(const t of side){
    const x=t*width*.354
    k.box(x,.065,.014,.079,.119,.028,mint)
    screw(k,x,.031,.028,.004)
    k.box(x,.055,reach/2,.031,.025,reach,graphite)
  }
  k.group(0,0,reach,0,b=>strip(b,id,width,flux,color,angle,circuit,distribution))
}

export function taskLights(b:Kit){
  const {post,med,pbx,north}=rooms
  for(const id of ['back','pbx','south'] as const){
    const door=rooms[id].doors.find(d=>d.tag)!
    const yaw=id==='back'?0:id==='pbx'?pi:-pi/2
    b.group(door.x,0,door.z,yaw,k=>k.group(0,2.994,.151,0,q=>
      wash(q,'sign',.792,.229,.021,0xf6edcf,.692,9)))
  }
  b.group(post.x,0,post.z,0,mail)
  b.group(med.x-.03,0,med.b-.1,pi,exam)
  for(const s of side){
    b.group(north.x+s*1.127,2.733,north.b-.15,pi,q=>
      wash(q,'board',1.718,.641,s<0?.069:.174,s<0?0xf7edca:0xe5eddd,.525))
    // Service strips take their feed from the adjacent battery plant.
    // They cantilever from opposite ends of the live rack above the tags.
    // The longer replacement batten over 04 has a transverse reflector.
    // Aim it at the trunking below, clear of the catches on the upper shelf.
    b.group(pbx.x+s*2.25,2.347,pbx.z+s*(2.62-.4915),s>0?pi:0,q=>
      wash(q,'rack',.631,s<0?.312:.457,s<0?.052:.058,s<0?0xffdeb1:0xd3e7dc,s<0?.157:.197,9,s>0?'strip':undefined))
  }
}
