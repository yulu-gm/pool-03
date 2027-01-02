// Exercise the geometry and transforms from the actual two film passes.
// Two samples per 24 fps frame catch contact between recorded frames.
import assert from 'node:assert/strict'
import {modules} from '../modules.mjs'

const {Group,Vector3,Raycaster,MeshBasicMaterial,k,batches,cast,cradle,receiver,humerus,radius,wrist,
  phone,boothGlass,boothCentre,ticketPane}=
  await modules(`
    export {Group,Vector3,Raycaster,MeshBasicMaterial} from 'three'
    export {k} from './src/galleria/kit.ts'
    export {batches} from './src/v7/mall/batching.ts'
    export {cast} from './src/v7/mall/upper/performers/index.ts'
    export {humerus,radius,wrist} from './src/v7/mall/upper/performers/wardrobe.ts'
    export {cradle,receiver} from './src/v7/mall/upper/foyer/box-office.ts'
    export {ticketPane} from './src/v7/mall/upper/foyer/furnish.ts'
    export {phone,boothGlass,boothCentre} from './src/v7/mall/upper/plan.ts'
  `)
const stage=new Group(),nodes=new Map(),batch=batches(stage)
batch.kit.dynamic=true
const part=(name,draw)=>{
  assert(!nodes.has(name),'duplicate role '+name)
  const node=batch.part(name,draw)
  nodes.set(name,node)
  return node
}
const handset=part('handset',receiver)
const splits=[]
const {pose,palms}=await cast(part,handset,async()=>{splits.push(nodes.size)})
assert(splits.every((n,i)=>n>0&&(!i||n>splits[i-1])),'repeated frame yield without assembly')
const solid=new MeshBasicMaterial()
batch.finish({solid})
assert.equal(batch.kit.map.height,0)
assert(stage.userData.triangles<40000)
assert(batch.meshes.length<60)
for(const {buffer} of batch.meshes){
  for(const attr of Object.values(buffer.attributes))assert(attr.array.every(Number.isFinite))
  assert(buffer.attributes.paper.array.every(c=>c>=0),'negative albedo in '+buffer.name)
  assert(buffer.attributes.chart.array.every(x=>x===0),'film props must use room probes')
  const n=buffer.attributes.normal
  for(let i=0;i<n.count;i++)assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.0001,
    'invalid surface normal in '+buffer.name)
}

const node=id=>nodes.get(id)
const at=(id,...xyz)=>node(id).localToWorld(new Vector3(...xyz))
const close=(a,b,epsilon=1e-6)=>assert(a.distanceTo(b)<epsilon,`lost contact ${a.distanceTo(b)} m`)
const visible=id=>{
  let n=node(id)
  while(n&&n.visible)n=n.parent
  return !n
}
const moving=['players:lower1','players:upper1','players:answer','players:eyes','handset',
  'players:rest','players:lower-1','players:rest:digit0','players:answer:digit0']
const point=new Vector3(),plug=new Vector3(phone[0]+.121,phone[1]+.046,phone[2]-.046)
const base=new Vector3(phone[0],phone[1]+.175,phone[2]-.051)
const lensAt=t=>new Vector3(-2.132-.067*t,1.624,-1.976-.071*t)
const lenses=[lensAt(0),new Vector3(-2.52,1.624,-2.38)]
const frames=48
let total=0,arms=0,pads=0,near=Infinity,peak=0,eyesChecked=0,deskChecked=0
let wristAngle=0,braceAngle=0,lowPitch=Infinity,highPitch=0,mouthDrop=0,cameraGap=Infinity
let tariffGap=Infinity,apronGap=Infinity
const ray=new Raycaster()
// In the local frame before posing, probe all the way around each pleat
// just above the cuff. The open end of the arm must stay under the cotton.
for(const side of [-1,1]){
  const mesh=node('players:lower'+side).children.find(n=>n.isMesh)
  for(const y of [-.165,-.169])for(let i=0;i<20;i++){
    const a=i*Math.PI/10,d=new Vector3(Math.sin(a),0,Math.cos(a))
    ray.set(point.copy(d).multiplyScalar(.075).setY(y),d.negate())
    const [hit]=ray.intersectObject(mesh)
    assert(hit&&mesh.geometry.attributes.paper.getW(hit.face.a)===k.cloth,'bare arm through sleeve '+side+' at '+y+' / '+i)
  }
}
let irisRays=0
function checkSight(time,repeat){
  const eyes=node('players:eyes')
  const head=node(repeat?'players:manager:head':'players:usher:head')
  const lens=lensAt(time)
  if(repeat){
    const camera=node('specimen:camcorder').children[0]
    const p=camera.geometry.attributes.position
    for(let j=0;j<p.count;j++){
      point.fromBufferAttribute(p,j).applyMatrix4(camera.matrixWorld)
      point.lerp(lens,(boothGlass+.019-point.z)/(lens.z-point.z))
      const gap=Math.hypot(point.x+2.825,point.y-1.475)-.091
      assert(gap>.008,'camera merged with speech grille at '+time)
      cameraGap=Math.min(cameraGap,gap)
    }
    // Project the left lip of the lens hood onto the matinee board.
    // The last of five Courier glyphs used to shine through the lens.
    const hood=at('specimen:camcorder',-.086,.002,.19)
    hood.lerp(lens,(boothGlass-3.138-hood.z)/(lens.z-hood.z))
    const last=boothCentre-2.336+.244*1.907+2.5*.60*.163*.88
    tariffGap=Math.min(tariffGap,hood.x-last)
    assert(hood.x-last>.03,'ticket price overlaps reflected lens at '+time)
    // The reflected operator must continue behind the sill, even as
    // the view rises above the ticket tray during the second screening.
    const trousers=node('specimen:jacket').children[0]
    const cloth=trousers.geometry.attributes.position
    let bottom=Infinity
    for(let i=0;i<cloth.count;i++)bottom=Math.min(bottom,cloth.getY(i))
    for(let i=0;i<cloth.count;i++)if(cloth.getY(i)===bottom){
      point.fromBufferAttribute(cloth,i).applyMatrix4(trousers.matrixWorld)
      point.lerp(lens,(boothGlass-point.z)/(lens.z-point.z))
      apronGap=Math.min(apronGap,1.056-point.y)
      assert(point.y<1.056,'operator ends above the ticket counter at '+time)
    }
  }
  if(eyes.scale.y<.60)return // deliberate blink
  // The irises move across two inclined sockets. Their visible centres
  // must converge inside the 64 mm orbital spacing, even in side gaze.
  const separation=at('players:iris-1',0,0,.0039).distanceTo(at('players:iris1',0,0,.0039))
  assert(separation>.061&&separation<.064,'divergent or crossed gaze at '+time)
  for(const s of [-1,1]){
    const id='players:iris'+s
    const check=(x,y)=>{
      ray.set(lens,at(id,x,y,.0038).sub(lens).normalize())
      const [hit]=ray.intersectObjects([eyes,head,handset],true)
      assert.equal(hit?.object.parent,node(id),'brow, phone or spectacle frame eclipsed an eye at '+time)
    }
    check(0,0)
    // Checking just the centre can miss an eyebrow across the pupil.
    if(Math.round(24*time)%12===3){
      for(const r of [-.0017,.0017]){
        check(r,0)
        check(0,r)
        irisRays+=2
      }
    }
    eyesChecked++
  }
}
// In the grip, each open end of the skin must sit inside the opposite
// joint. Both wrist sections enclose a 36 mm core across the overlap.
function buriedEnds(side){
  const palm=node(side===1?'players:answer':'players:rest').children.find(n=>n.isMesh)
  const lower=node('players:lower'+side).children.find(n=>n.isMesh)
  function rim(mesh,axis){
    const pos=mesh.geometry.attributes.position,vertices=[]
    let end=Infinity
    for(let j=0;j<pos.count;j++)end=Math.min(end,point.fromBufferAttribute(pos,j)[axis])
    for(let j=0;j<pos.count;j++)if(point.fromBufferAttribute(pos,j)[axis]<end+.00001)
      vertices.push(point.clone())
    assert(vertices.length>=8)
    return vertices
  }
  const base=rim(palm,'z'),distal=rim(lower,'y')
  return ()=>{
    const joint=lower.matrixWorld.clone().invert().multiply(palm.matrixWorld)
    for(const v of base){
      const p=point.copy(v).applyMatrix4(joint)
      assert(Math.hypot(p.x,p.z)<.018&&Math.abs(p.y+radius)<.018,'exposed palm edge')
    }
    joint.invert()
    for(const v of distal){
      const p=point.copy(v).applyMatrix4(joint)
      assert(Math.hypot(p.x-wrist[0],p.y-wrist[1])<.018&&Math.abs(p.z-wrist[2])<.018,
        'exposed wrist edge')
    }
  }
}
const cuffs=[buriedEnds(-1),buriedEnds(1)]
function checkMouth(time,repeat){
  const lip=at(repeat?'players:manager:head':'players:usher:head',0,-.057,.092)
  const mic=at('handset',.097,-.078,0),drop=lip.y-mic.y
  mouthDrop=Math.max(mouthDrop,drop)
  assert(drop>.01&&drop<.035&&lip.distanceTo(mic)<.086,'transmitter too far below mouth')
  const shoulder=at('players:upper1'),elbow=at('players:lower1')
  assert(shoulder.y-elbow.y>.14&&elbow.x-shoulder.x<.125,'flared elbow at '+time)
  const lens=lensAt(time)
  ray.set(lens,lip.sub(lens).normalize())
  assert(!ray.intersectObject(handset,true).length,'handset covers the lips in the final close-up')
}
function checkPalm(id,hand,table,manager=false){
  const gaps=[]
  for(let i=0;i<4;i++){
    const finger=node('players:'+hand+':digit'+i).children[0]
    const pos=finger.geometry.attributes.position
    let distance=Infinity,z
    for(let j=0;j<pos.count;j++){
      point.fromBufferAttribute(pos,j).applyMatrix4(finger.matrixWorld)
      if(point.y-table<distance){distance=point.y-table;z=point.z}
    }
    if(manager && i<3)assert(z>boothGlass-.5255 && z<boothGlass,'manager missed the ledge')
    gaps.push(distance)
  }
  const distance=Math.min(...gaps)
  assert(distance>=0&&distance<.001,'resting knuckles detached from counter: '+distance)
  assert(Math.abs(palms[id].y-table-distance)<.0001,'hand shadow missed the counter')
  assert(distance===gaps[1]&&gaps[2]<.004&&gaps[3]>.003,'fingers lost their resting arc')
  if(manager)assert(gaps[2]<.002,'manager lost ring finger contact')
  deskChecked++
  return gaps[0]
}
// The contact under the hand must also read above the actual raised lip
// of the tray. Use a separate set so the actors' mesh budget stays exact.
const booth=new Group(),windowBatch=batches(booth)
const pane=windowBatch.part('counter',g=>ticketPane(g,1))
const body=windowBatch.part('base',cradle)
body.position.set(...phone)
windowBatch.finish({solid,glass:solid})
pane.position.set(boothCentre,0,boothGlass)
booth.updateMatrixWorld()
// Cast upwards through the highest points of the actual cradle, from
// beneath the cups. Each plunger must support its own inclined grille.
// Include guide tops and the dial through both lift-off sweeps.
const stops=new Map(),up=new Vector3(0,1,0)
for(const mesh of body.children){
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
    const p=new Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
    const key=p.x+' '+p.z
    if(p.y>phone[1]+.088 && !(stops.get(key)?.y>=p.y))stops.set(key,p)
  }
}
let liftSamples=0,seating=0
function checkCradle(t) {
  if(t>2.98 || (t>0 && t<2.70))return
  const contact=[Infinity,Infinity]
  for(const p of stops.values()){
    const from=point.copy(p)
    from.y=phone[1]
    ray.set(from,up)
    const [hit]=ray.intersectObject(handset,true)
    if(!hit)continue
    const gap=hit.point.y-p.y,side=+(p.x>phone[0])
    assert(gap>=0,'receiver cut into the cradle by '+(-gap)+' m at '+t)
    contact[side]=Math.min(contact[side],gap)
    liftSamples++
  }
  if(!t)for(const gap of contact){
    assert(gap<.0002,'bell is not resting on its plunger '+gap)
    seating=Math.max(seating,gap)
  }
}
let deskViews=0,gripViews=0,minProfile=Infinity,minLift=Infinity,liftViews=0
function checkProfile(time,t){
  const lens=lensAt(time)
  function clear(target,obstacle) {
    const direction=target.clone().sub(lens)
    ray.set(lens,direction.clone().normalize())
    const [hit]=ray.intersectObject(obstacle,true)
    return !hit || hit.distance>direction.length()
  }
  assert(palms[1].z>boothGlass-.525 && clear(palms[1],pane),'finger pad obscured by ticket tray')
  deskViews++
  if(t<2.42 || t>3.61)return
  // Follow the whole path from closing the grip until it reaches the ear.
  // Around the third bell the knuckles used to hide the back of the hand.
  const joint=at('players:answer',...wrist),knuckle=at('players:answer',0,.035,.01)
  for(const p of [joint,at('players:answer',0,.035,-.045),knuckle])
    assert(clear(p,handset),'handset hides the grasp')
  const span=knuckle.sub(joint).cross(joint.sub(lens).normalize()).length()
  assert(span>.026,'foreshortened wrist during lift at '+time)
  minLift=Math.min(minLift,span)
  liftViews++
  if(t<3.075 || t>3.45)return
  assert(span>.035,'foreshortened grasp at third bell at '+time)
  minProfile=Math.min(minProfile,span)
  gripViews++
}
function limbs(prefix,observer) {
  for(const s of [-1,1]){
    close(at(prefix+'upper'+s,0,-humerus,0),at(prefix+'lower'+s))
    const contact=observer?at('specimen:camcorder',s*.095,-.048,-.021):
      at(s>0?'players:answer':'players:rest',...wrist)
    close(at(prefix+'lower'+s,0,-radius,0),contact)
    const length=contact.distanceTo(at(prefix+'upper'+s))
    assert(length>.17&&length<humerus+radius,'impossible elbow angle')
    if(!observer){
      const hand=at(s>0?'players:answer':'players:rest',0,.033,.011).sub(contact)
      const angle=hand.angleTo(contact.sub(at('players:lower'+s)))*180/Math.PI
      assert(angle<(s>0?65:33),'broken wrist at '+angle+' degrees')
      if(s>0)wristAngle=Math.max(wristAngle,angle)
      else braceAngle=Math.max(braceAngle,angle)
    }
    arms++
  }
}
const edge=new Vector3()
let closestPad=Infinity
function checkGrip(closed){
  const inverse=handset.matrixWorld.clone().invert()
  for(const name of ['digit0','digit1','digit2','digit3','thumb','']){
    const hand=name?'players:answer:'+name:'players:answer'
    const finger=node(hand).children.find(n=>n.isMesh)
    const matrix=inverse.clone().multiply(finger.matrixWorld)
    // Even if both endpoints clear the grip, a long chord across the
    // thumb pad can intersect it. Test each edge in handset coordinates.
    const pos=finger.geometry.attributes.position,idx=finger.geometry.index
    let min=Infinity
    for(let j=0;j<idx.count;j++){
      point.fromBufferAttribute(pos,idx.getX(j)).applyMatrix4(matrix)
      edge.fromBufferAttribute(pos,idx.getX(j%3===2?j-2:j+1)).applyMatrix4(matrix).sub(point)
      const d=edge.y*edge.y+edge.z*edge.z
      const u=d?Math.max(0,Math.min(1,-(point.y*edge.y+point.z*edge.z)/d)):0
      point.addScaledVector(edge,u)
      if(Math.abs(point.x)>.086)continue
      min=Math.min(min,Math.hypot(point.y,point.z))
    }
    closestPad=Math.min(min,closestPad)
    assert(min>=.022&&(!closed||min<=.023),hand+' missed the 44 mm receiver grip '+min)
    if(closed&&name)pads++
  }
}
function checkLead(){
  const lead=node('players:cord').children[0].geometry.attributes.position
  close(point.fromBufferAttribute(lead,0),plug,.003)
  close(point.fromBufferAttribute(lead,lead.count-1),at('handset',.136,-.038,0),.003)
  // Eight sections per turn, five quads per section. Sample centres
  // from the actual swept mesh, including both ends after a replay.
  const section=5*4,turn=8*section
  assert.equal(lead.count,32*turn)
  let min=Infinity,max=0
  const p=new Vector3(),previous=new Vector3()
  for(let i=0;i<=lead.count;i+=turn){
    const start=i===lead.count?i-section+3:i
    p.setScalar(0)
    for(let j=0;j<5;j++)p.add(point.fromBufferAttribute(lead,start+j*4))
    p.multiplyScalar(.2)
    if(i){
      const pitch=p.distanceTo(previous)
      min=Math.min(min,pitch)
      max=Math.max(max,pitch)
    }
    previous.copy(p)
  }
  assert(min>.016&&max<.041&&max/min<1.45,'uneven coiled lead '+min+' / '+max)
  lowPitch=Math.min(lowPitch,min)
  highPitch=Math.max(highPitch,max)
}
function checkCounter(){
  for(const {name,buffer,parent} of batch.meshes) {
    if(name.startsWith('specimen:')||!visible(name))continue
    const pos=buffer.attributes.position
    const m=parent.matrixWorld.elements
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const depth=x*m[2]+y*m[6]+z*m[10]+m[14]
      if(depth<boothGlass-.5335)continue
      assert(depth<boothGlass-.009,name+' crossed the teller glass')
      const yWorld=x*m[1]+y*m[5]+z*m[9]+m[13]
      near=Math.min(near,yWorld-.965)
      assert(yWorld>=.96499,name+' clipped the counter')
      // Ignore the strain relief at the plug. Beyond it the cable
      // must pass around the dial and base throughout the lift.
      if(name==='players:cord'&&i>240){
        const dx=Math.abs(x-phone[0])-.129,dz=Math.abs(z-phone[2])-.107
        assert(Math.max(dx,dz,y-phone[1]-.106)>.002,'cord crosses phone base')
      }
    }
  }
  checkLead()
}

const departures=[],rests=[]
for(const take of ['first','repeat','proof']){
  const repeat=take==='repeat',proof=take==='proof'
  const prev=new Map(),support=new Vector3(),wrists=[],indexGap=[],supportGap=[]
  // The bridal print is a shifted reflection, 98 mm above the booth plate.
  const table=.965+(proof?.098:0)
  let onset
  for(let i=0;i<=5.5*frames;i++){
    const time=i/frames,t=time+(repeat?.47:0)
    pose(time,take)
    stage.updateMatrixWorld()
    total++
    assert.equal(visible('specimen:camcorder'),repeat)
    assert.equal(visible('players:manager:head'),repeat)
    assert.equal(visible('players:usher:head'),!repeat)
    assert.equal(visible('players:cord'),!proof)
    const layer=proof?'specimen:negative':'players:counter'
    assert(node(layer).getObjectByName('players:eyes'),'employee is on wrong optical pass')
    limbs('players:',false)
    for(const check of cuffs)check()
    close(palms[0],at('players:answer:digit1',-.0098,-.0479,-.0224))
    close(palms[1],at('players:rest:digit1',-.0098,-.051,-.013112))
    supportGap.push(checkPalm(1,'rest',table,repeat))
    if(!proof)checkProfile(time,t)
    if(t<1.81)indexGap.push(checkPalm(0,'answer',table))
    if(!i)support.copy(palms[1])
    close(support,palms[1])
    wrists.push(at('players:rest',...wrist).y-table)
    if(repeat)limbs('specimen:',true)
    for(const id of moving){
      const p=at(id)
      if(prev.has(id))peak=Math.max(peak,p.distanceTo(prev.get(id))*frames)
      prev.set(id,p)
    }
    for(const lens of lenses)for(const s of [-1,1]){
      const eye=at('players:eyes',s*.032,0,.07)
      const pane=lens.clone().lerp(eye,(boothGlass-lens.z)/(eye.z-lens.z))
      assert(Math.hypot(pane.x+2.825,pane.y-1.475)>.1,'intercom hides the actor')
    }
    if(i%2===0)checkSight(time,repeat)
    if(!proof) {
      if(!i)rests.push(at('players:rest',...wrist))
      checkCounter()
      checkCradle(!i?0:t)
      if(onset===undefined&&at('handset').distanceTo(base)>.002)onset=time
      if(time<2.7-(repeat?.47:0))close(at('handset'),base)
      if(time>4.51){
        checkMouth(time,repeat)
        const lens=lensAt(time)
        const direction=node('players:eyes').getWorldDirection(new Vector3())
        assert(direction.dot(lens.sub(at('players:eyes')).normalize())>.997,'missed the lens')
      }
    }
    if(t>=2.3)checkGrip(t>=2.7)
    if(t>=2.7)close(at('players:answer'),at('handset'))
    if(t>=3.61) {
      close(at('handset',-.097,-.078,0),at(repeat?'players:manager:head':'players:usher:head',.083,-.006,.004))
    }
  }
  assert(Math.max(...indexGap)-Math.min(...indexGap)>.005,'no finger reaction to first ring')
  assert(Math.max(...supportGap)-Math.min(...supportGap)>.004,'supporting index never took the weight')
  assert(wrists[0]-Math.min(...wrists)>.008 && Math.abs(wrists.at(-1)-wrists[0])<.002,
    'supporting wrist did not take and release the weight')
  if(repeat){
    // Only the index lifts, just before the first sound on the repeat.
    const peak=supportGap.indexOf(Math.max(...supportGap))/frames
    assert(peak<.44 && supportGap.slice(Math.ceil(.65*frames)).every(x=>x<.002),
      'manager failed to settle three fingers on the counter')
    assert(wrists.every(y=>y>.03 && y<.043),'manager wrist height')
  }
  if(!proof)departures.push(onset)
}
assert(departures[0]>2.7&&departures[0]<3.12)
assert(Math.abs(departures[0]-departures[1]-.47)<1/frames)
assert(rests[0].distanceTo(rests[1])>.05,'duplicate resting wrist')
assert(peak<1.2,'discontinuous reach '+peak)
assert(deskChecked>1000)
assert(eyesChecked>700,'too many missing gaze checks')
assert(irisRays>=200,'missing iris coverage')

// A sliver of the handset used to show through the first ring of the
// index finger. Aim just inside the two corners facing the lens.
const index=node('players:answer:digit0').children.find(n=>n.isMesh)
for(const take of ['first','repeat','proof']){
  const time=111/24
  pose(time,take)
  stage.updateMatrixWorld()
  const eye=lensAt(time)
  if(take==='proof')eye.y=1.684
  const pos=index.geometry.attributes.position
  const rim=Array.from({length:8},(_,i)=>new Vector3().fromBufferAttribute(pos,4*i).applyMatrix4(index.matrixWorld))
  const centre=rim.reduce((v,p)=>v.add(p),new Vector3()).multiplyScalar(.125)
  for(const u of [.25,.75]){
    const p=centre.clone().lerp(rim[2].clone().lerp(rim[3],u),Math.sqrt(7/8))
    ray.set(eye,point.copy(p).sub(eye).normalize())
    const [hit]=ray.intersectObjects([node('players:answer'),handset],true)
    assert(hit?.object.parent===node('players:answer')&&hit.distance<eye.distanceTo(p),
      'exposed index finger root in '+take)
  }
}

for(const [time,take] of [[0,'first'],[4.67,'repeat'],[4.625,'proof'],[0,'first']]) {
  pose(time,take)
  stage.updateMatrixWorld()
  if(take==='proof')assert(!visible('players:cord'),'print retains cord from last screening')
  else checkCounter()
}
console.log('M2 cast •',total,'samples •',arms,'elbow/wrist pairs •',pads,'finger contacts • minimum radius',(closestPad*1000).toFixed(3),'mm •',
  eyesChecked,'open-eye rays •',deskChecked,'hand supports • peak',peak.toFixed(3),'m/s • desk clearance ≥',(1000*near).toFixed(1),'mm •',
  stage.userData.triangles,'triangles /',batch.meshes.length,'meshes')
console.log('M2 close-ups • max wrist bends',wristAngle.toFixed(1),'/',braceAngle.toFixed(1),'deg • transmitter below lips ≤',(1000*mouthDrop).toFixed(1),
  'mm • cable pitch',(1000*lowPitch).toFixed(1),'–',(1000*highPitch).toFixed(1),'mm • camera / grille gap ≥',(1000*cameraGap).toFixed(1),'mm')
console.log('M2 grip •',deskViews,'visible desk contacts •',liftViews,'exposed grasps ≥',(1000*minLift).toFixed(1),
  'mm •',gripViews,'third bell projections ≥',(1000*minProfile).toFixed(1),'mm')
console.log('M2 cradle •',liftSamples,'cup rays • seating gap ≤',(seating*1000).toFixed(3),'mm')
console.log('M2 seams • 80 sleeve rays •',irisRays,'off-centre iris rays')
console.log('M2 glass • lens / price ≥',(1000*tariffGap).toFixed(1),'mm • operator below sill ≥',(1000*apronGap).toFixed(1),'mm')
windowBatch.dispose()
batch.dispose()
solid.dispose()
