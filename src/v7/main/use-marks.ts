import type {Survey} from '../shared/survey'
import {floors,rooms,type MainRoom,type Floor} from '../shared/world'

// R marks a narrow contact or an inaccessible edge, G compacted pile, polish
// or wheel rubber and B damp. The channels are independent of the repeating
// material grain. Never bake a movable cart, cabinet or door onto the floor.
export async function useMarks(f:Floor,s:Survey,low:boolean) {
  const bays=floors[f].rooms.map(k=>rooms[k as MainRoom])
  const left=Math.floor(Math.min(...bays.map(r=>r.l)))-1
  const top=Math.floor(Math.min(...bays.map(r=>r.t)))-1
  const width=Math.ceil(Math.max(...bays.map(r=>r.right)))-left+1
  const height=Math.ceil(Math.max(...bays.map(r=>r.b)))-top+1
  const rate=Math.min(low?14:26,Math.floor((low?1024:1664)/Math.max(width,height)))
  const image=document.createElement('canvas')
  image.width=width*rate;image.height=height*rate
  const g=image.getContext('2d',{alpha:false})!
  g.setTransform(rate,0,0,rate,-left*rate,-top*rate)
  g.lineCap='round';g.lineJoin='round';g.globalCompositeOperation='lighter'
  const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  let seed=85511,start=performance.now()
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  for(const part of s.parts){
    if(part.moving>=0||part.kind==='print'||part.mat.bakeOnly||part.mat.mat==='water')continue
    const e=part.matrix.elements
    const h=(Math.abs(e[1])+Math.abs(e[5])+Math.abs(e[9]))*.5
    const y=e[13]-h
    if(y<-.155||y>.27||e[13]+h<.03)continue
    const x=e[12],z=e[14]
    if(x<left-1||x>left+width+1||z<top-1||z>top+height+1)continue
    const a=Math.atan2(e[2],e[0]),cs=Math.cos(a),sn=Math.sin(a)
    const w=Math.abs(e[0]*cs+e[2]*sn)+Math.abs(e[4]*cs+e[6]*sn)+Math.abs(e[8]*cs+e[10]*sn)
    const d=Math.abs(e[2]*cs-e[0]*sn)+Math.abs(e[6]*cs-e[4]*sn)+Math.abs(e[10]*cs-e[8]*sn)
    if(w*d>14||w+d<.025||w*d<.01&&y>.042)continue
    const leg=Math.min(w,d)<.13,fall=y>.0?1/(1+16*y):1
    const intensity=fall*(leg?.9:.74)
    g.save();g.translate(x,z);g.rotate(a)
    const spread=leg?.131:.221
    g.fillStyle='#ff0000'
    for(let i=0;i<6;i++){
      const l=(i+.4)/6,k=.007+spread*l*l
      g.globalAlpha=intensity*(1-.91*l)/3.42
      g.fillRect(-w/2-k,-d/2-k,w+2*k,d+2*k)
    }
    g.restore()
    if(performance.now()-start>4.5){await frame();start=performance.now()}
  }
  // Foot traffic follows the opening centre. Radial scuffs around chair
  // spindles and the principal workstations do not repeat between rooms.
  function path(points:number[],w:number,gain:number,colour='#00ff00'){
    g.strokeStyle=colour
    for(let i=0;i<12;i++){
      const k=(i+.5)/12
      g.lineWidth=w*(.135+1.56*k)
      g.globalAlpha=gain*(1-Math.pow(k,1.6))/7.6
      g.beginPath();g.moveTo(points[0],points[1])
      for(let j=2;j<points.length;j+=2)g.lineTo(points[j]+(rand()-.5)*w*.19,points[j+1]+(rand()-.5)*w*.19)
      g.stroke()
    }
    g.globalAlpha=1
  }
  function spot(x:number,z:number,w:number,d:number,gain:number,colour='#0000ff',angle=0){
    g.save();g.translate(x,z);g.rotate(angle);g.scale(w,d)
    const mark=g.createRadialGradient(0,0,0,0,0,1)
    mark.addColorStop(0,colour);mark.addColorStop(.39,colour+'c7');mark.addColorStop(.8,colour+'58');mark.addColorStop(1,colour+'00')
    g.globalAlpha=gain;g.fillStyle=mark;g.fillRect(-1,-1,2,2);g.restore()
  }
  for(const r of bays){
    for(const door of r.doors){
      const horizontal=Math.abs(door.x-r.x)>r.w*.5-.38
      spot(door.x,door.z,horizontal?2.28:1.21,horizontal?1.21:2.28,.175,'#00ff00')
    }
  }
  for(const b of s.solids){
    if(b.joint>=0||b.id!=='chair')continue
    spot(b.x,b.z,.78,.79,.28,'#00ff00')
    g.save();g.translate(b.x,b.z);g.rotate(-b.yaw)
    g.strokeStyle='#00ff00'
    for(let k=0;k<18;k++){
      const angle=rand()*Math.PI*2
      g.globalAlpha=.035+.096*rand();g.lineWidth=.038+.065*rand()
      g.beginPath();g.arc((rand()-.5)*.18,(rand()-.5)*.39,.22+rand()*.185,angle,angle+.31+rand()*1.95);g.stroke()
    }
    g.restore()
  }
  await frame()
  if(f==='L0'){
    path([-29,1.2,-15,1.48,-10.51,1.42,-5.2,1.14,2.12,1.5,8.25,1.3,14,.97,22.25,1.21,30.7,1.2],1.92,.62)
    path([-16.46,1.27,-15.1,.85,-13.83,.94],1.31,.56)
    path([-12.2,-12,-12.4,-4,-12.07,3.72,-12.37,8,-12.26,10.93,-1.1,10.81],1.57,.53)
    path([11.6,1.31,10.52,3.37,10.37,7.8,10.64,10.8,15.6,10.68,22.45,10.9,22.02,6.7,22.33,2.23],1.73,.461)
    path([22.21,10.69,24.3,8.51,26.74,7.4,28.6,7.58],1.18,.49)
    path([0,13.72,.04,7.01,-.16,2.18,.2,-3.66,-.1,-10.2],1.31,.31)
    // Visitors turn at the slot, work their way to a chair, then cross
    // the cashier windows. The clerks leave via the two open bays.
    path([-15.38,.56,-15.34,1.05,-13.21,2.08,-11.52,2.41,-9.75,3.53,-8.04,4.41],.94,.312)
    path([-5.49,1.061,-4.4,.682,-2.77,.698,-.477,1.479,3.77,1.001,5.17,.322,5.318,-.46,4.28,-3.63],.76,.248)
    path([6.05,1.18,9.65,1.497,10.153,2.53,10.56,5.43],.97,.32)
    path([13.35,10.85,17.398,10.91,19.673,12.731,21.57,12.839],.96,.334)
    for(let i=0;i<4;i++){
      const x=-10.2+.76*i
      spot(x,4.388,.382,.425,.388,'#00ff00',.069*i)
      for(const s of [-1,1])spot(x+s*.151,4.418,.071,.171,.23,'#00ff00',s*.26)
    }
    for(const x of [-15.403,-14.79,-2.783,1.549,8.049,18.877]){
      spot(x,.554,.508,.312,.395,'#00ff00')
      for(let k=0;k<5;k++)spot(x+(rand()-.5)*.482,.43+rand()*.236,.049+rand()*.073,.141,.145,'#00ff00',rand()*1.77-.92)
    }
    spot(-25.2,-10.17,8.07,6.4,.94)
    spot(-22.38,-11.22,6.41,2.26,.63,'#0000ff',.4)
    spot(26.07,6.98,2.29,1.41,.72)
    spot(14.03,-5.22,1.25,2.8,.74)
    spot(15.81,12.63,.49,.28,.31,'#0000ff',.59)
  }else if(f==='N+1'){
    path([-25.2,-6.67,-16.42,-5.67,-8.41,-5.21,-.4,-5.6,3.21,-3.02],1.87,.48)
    path([-27,7.94,-17.28,7.66,-13.88,8,3.02,7.38,25.3,7.78],1.93,.47)
    path([-25.56,-7.14,-23.23,-5.27,-15.39,-5.5,-7.23,-5.33,-2.35,-5.62,1.97,-4.8,6.23,-2.56],.67,.46,'#0000ff')
  }else if(f==='B−2'){
    // Counter-steering front and trailing rear tyres approaching the row.
    for(const X of [-21.91,-19.03,-16.15,-13.27,-10.39,-7.51]){
      for(const side of [-1,1])for(let k=0;k<3;k++){
        const v=rand()*.24+side*.8
        g.globalAlpha=.054+rand()*.12;g.lineWidth=.175+.029*rand()
        g.strokeStyle='#00ff00'
        g.beginPath();g.moveTo(-.45,5.2+v)
        g.bezierCurveTo(X+4.1,5.31+v,X+v,5.07+v,X+v,10.75)
        g.lineTo(X+v*.95,13.446)
        g.stroke()
      }
    }
    g.globalAlpha=1
    path([-.1,11.05,6.8,11.39,14.73,11.2,23,11.19],2.92,.47)
    spot(-19.92,10.03,2.28,1.45,.64);spot(20.48,.86,3.57,1.71,.6)
    spot(-5,9.3,5.4,1.55,.74,'#0000ff',.25)
    // The south draw-off still leaks onto the grating. Overlapping,
    // broken fronts stop at the cut joint. A less pronounced tide line
    // remains at the opposite valve, where the handwheel is now dry.
    spot(13.126,4.013,.774,.459,.784,'#0000ff',-.166)
    spot(13.503,3.885,.263,.388,.646,'#0000ff',.18)
    spot(12.783,4.11,.362,.327,.582,'#0000ff',.07)
    spot(12.592,-3.324,.805,.476,.628,'#0000ff',.238)
    for(let i=0;i<13;i++){
      const t=rand()*Math.PI*2
      spot(13.238+.518*Math.cos(t),3.954+.309*Math.sin(t),.09+.157*rand(),.082+.122*rand(),.145+rand()*.428,'#0000ff',t)
    }
    path([4.5,.8,11.779,.532,15.301,.347,19.11,.274,25.07,.326],1.46,.26)
    path([12.728,.52,13.31,1.83,13.452,2.681,13.745,3.441],.59,.286)
    for(const z of [-2.632,3.54]){
      for(const c of [-1,1])spot((z<0?12.75:13.248)+.243*c,z,.173,.344,.331,'#00ff00',c*.32)
    }
    // A wheel rut picks up the moisture, with progressively weaker
    // deposits at the first, second and third turn of the caster.
    for(let i=0;i<3;i++)spot(13.657+.111*i,3.352-.369*i,.062,.225,.5-i*.119,'#0000ff',.31)
  }else if(f==='H+2'){
    // Repeated polishing from the 501 corridor across the atrium to 07
    // and the desk downstairs. The protected edge still carries old wax.
    path([-8.61,-1.06,-5.09,-1.13,-2.23,-2.18,1.87,-4.14,6.81,-6.39,10.34,-7.35,12.42,-7.35],2.75,.62)
    path([-6.38,-1.067,-2.17,-1.372,.81,-.9,1.729,.47,1.779,2.31],2.04,.55)
    path([1.792,.859,2.369,-1.69,4.981,-4.173,8.49,-6.55,11.24,-7.35],1.73,.47)
    path([-24.41,6.3,-21,6.23,-13.87,6.43,-9.6,6.17,-2.23,6.66,2.31,6.38,7.04,6.74],1.86,.52)
    path([5.84,6.34,2.43,7.72,.41,9.62,.1,14.73],1.97,.57)
    path([.12,10.46,.12,14.99],.91,.33,'#0000ff')
    spot(18.91,8.25,2.68,1.5,.78)
  }else if(f==='P−1'||f==='00'){
    for(const r of bays){
      for(let i=0;i<Math.ceil(r.d*r.w/42);i++){
        spot(r.l+rand()*r.w,r.t+rand()*r.d,1.83+rand()*1.52,.68+rand(),.32+rand()*.54,'#0000ff',rand()*Math.PI)
      }
    }
    if(f==='P−1'){
      path([36.3,6.9,36.5,-1.38,35.35,-1.68,16.09,-1.82,15.41,5.91,14.92,11],1.43,.53,'#0000ff')
      spot(8.7,9.35,1.71,2.25,.96)
    }else path([-8.23,-9.71,-1.08,-9.37,.42,-4.4,.35,4.84,6.03,11.24,7.72,13.83],.94,.79,'#0000ff')
  }
  return {image,left,top,width,height}
}
