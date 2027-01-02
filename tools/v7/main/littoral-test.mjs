// Moon pool. Reachable deck/wading stations only. No swimming or fake submersion.
// --images --sight --play --loss --profile --win --low --out=... --one (clean only)
// --camera-list prints the local positions for the three-mode review book.
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import * as T from 'three'
import {groups} from '../cameras.mjs'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const args=process.argv.slice(2),has=k=>args.includes('--'+k)
const value=(k,d)=>args.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)??d
const win=has('win'),low=has('low'),prior=has('prior')
const src=value('target',prior?'checks/v7/before.html':'dist/POOL-03-V7.html')
const dir='checks/v7/'+value('out','littoral'+(win?'-win':'')+(low?'-low':''))
assert(/^checks\/v7\/[a-z0-9_-]+$/i.test(dir))
const {moon,water,steps,dip,across}=groups['00']
const shallow=(x,z,tx,ty,tz,zoom=1,short=false)=>[x,short?.174:.825,z,tx,ty,tz,-.755,{},zoom]
const shots={
  moon,water,steps,dip,across,
  apron00:[2.19,1.58,-14.18,2.711,.081,-11.348],
  tread00:[2.681,.929,-13.294,2.762,-.334,-11.69],
  nose00:[2.74,.929,-13.35,3.512,.988,-13.071,0,{},2.33],
  sleeve00:[2.836,.929,-13.557,3.531,.055,-13.166,0,{},3.41],
  joint00:[6.614,.929,4.889,5.87,.056,4.643,0,{},3.18],
  lower00:shallow(2.76,-10.289,2.715,.143,-12.901),
  bend00:shallow(4.126,-10.847,3.531,.246,-11.339,1.9,true),
  tie00:[6.392,.325,3.126,5.87,.219,2.808,-.604,{},3.18],
  saddle00:shallow(7.913,1.811,8.53,.231,1.394,3.37,true),
  clip00:shallow(8.154,-3.566,8.53,.259,-4.154,3.72,true),
  turn00:shallow(3.58,-10.7725,2.415,.362,-12.669,1,true),
  post00:shallow(5.14,-4.542,5.87,.188,-4.251,2.39,true),
  bead00:shallow(7.95,.514,8.53,-.019,.009,2.83,true),
  seaRail00:shallow(6.52,-4.724,5.984,.153,3.942,1.1,true),
  mirror00:shallow(7.832,1.415,8.53,.211,-4.291,2.21,true),
  return00:shallow(6.967,1.173,7.2,.237,4.582),
  floor00:shallow(7.623,-2.917,7.2,-.739,-2.3085,2.28,true),
  lowerDrain00:shallow(6.981,-6.391,7.2,-.727,-6.87,1.97,true),
  guard00:shallow(9.266,2.34,8.53,.192,3.182,1.92,true),
  glow00:shallow(11.983,-4.12,12.817,-.219,-4.2625,1.62,true),
  lens00:shallow(2.002,-4.241,1.587,-.272,-4.262,1.35,true),
  course00:shallow(12.437,-7.229,12.879,-.065,-7.394,2.61,true),
  spill00:shallow(12.327,-4.243,12.723,.335,.243,1,true),
  sillWet00:shallow(12.33,-1.52,12.851,-.12,-1.438,1.86,true),
  bank00:[13.615,1.58,-4.258,12.319,-.087,-4.311],
  sluice00:[1.235,.929,-8.916,.804,.018,-9.33,0,{},2.11],
  gulley00:[13.349,.929,.548,13.603,.006,.184,0,{},3.3],
  corner00:[14.158,1.58,5.39,12.899,-.019,4.321,0,{},2.13],
  pierCap00:[1.172,.929,-13.486,1.523,.031,-12.958,0,{},2.02],
  plinth00:[7.633,.929,5.027,7.269,-.114,3.751,0,{},1.4],
  crest00:[8.941,.929,4.755,8.531,.98,4.547,0,{},1.36],
  west00:[1.124,1.58,3.299,10.712,.522,-7.418],
  depth00:[.55,.929,-4.68,1.037,.005,-4.237,0,{},1.67],
  tideway00:shallow(9.78,-5.17,14.76,1.13,-2.56,1,true),
  stepped00:[6.771,.627,3.782,5.8,-.081,2.478,-.302],
}
if(has('camera-list')){console.log(JSON.stringify(shots));process.exit()}
const selected=args.filter(v=>!v.startsWith('--'))
for(const n of selected)assert(n in shots,n)
const {build,measure,charts,frame,roomAt,physics,moonBasin,moonBed,stairRails,port}=await modules(`
  export {build} from './src/v7/main/moon'
  export {moonBasin} from './src/v7/main/moon/apertures'
  export {moonBed} from './src/v7/main/moon/bed'
  export {stairRails} from './src/v7/main/moon/wading'
  export {port} from './src/v7/main/moon/coping'
  export {measure} from './src/v7/shared/survey'
  export {charts} from './src/v7/shared/charts'
  export {physics} from './src/v7/shared/physics'
  export {frame,roomAt} from './src/v7/shared/world'`)
const data=measure(build),f=frame('00'),atlas=charts(data)
const hash=b=>createHash('sha256').update(b).digest('hex')
const report={checksum:atlas.checksum,prior,shots:{}}
const pose=(x,y,z)=>f.pose({x,y,z,yaw:0,pitch:0}),localP=p=>f.pose(p,true)
// The authoring pass stays in room metres. A single optical vertex can
// be shared by the frame, the lane inlay and the refracted tile corners.
const {l,r,t,b,bottom,level}=moonBasin
const near=(a,b,e=.00001)=>assert(Math.abs(a-b)<e,a+' != '+b)
near(r-l,11.4);near(b-t,17.28);near(level-bottom,.7)
for(const [x,z,u,v] of [[-1.2,1.2375,-41.25,36.86],[-1.2,-9.7625,-30.25,36.86],[7.2,6.7375,-46.75,45.26]]){
  const [X,Y,Z]=f.world(x,0,z)
  near(X,u);near(Y,-16.2);near(Z,v)
}
for(const k of ['lights','solids','walks','joints'])report[k]={count:data[k].length,hash:hash(JSON.stringify(data[k]))}
const bed=moonBed(),points=bed.attributes.position,colors=bed.attributes.color
const cuts=new Map()
let area=0,lane=0,holes=0
const corner=i=>[+(l+(r-l)*(points.getX(i)+.5)).toFixed(5),+(t+(b-t)*(points.getZ(i)+.5)).toFixed(5)]
for(let i=0;i<bed.index.count;i+=3){
  const v=[0,1,2].map(j=>bed.index.getX(i+j))
  const a=v.map(corner),dark=colors.getX(v[0])<.2
  for(let j=0;j<3;j++){
    near(points.getY(v[j]),.5)
    assert.equal(colors.getX(v[j])<.2,dark)
    const edge=JSON.stringify([a[j],a[(j+1)%3]].sort())
    cuts.set(edge,(cuts.get(edge)??0)+1)
  }
  const [[x,z],[u,h],[w,y]]=a
  const triangle=((w-x)*(h-z)-(u-x)*(y-z))*.5
  assert(triangle>0)
  area+=triangle
  if(dark)lane+=triangle
}
near(area,11.4*17.28-2*.452**2)
near(lane,2*(.108*(17.28-2*.7795)+2*1.073*.103))
const grates=data.parts.filter(p=>p.geometry?.attributes.position.count===44&&p.geometry.userData.lightFace===2&&
  Math.abs(p.matrix.elements[13]-bottom)<.01)
assert.equal(grates.length,2)
for(const [key,n] of cuts){
  if(n===2)continue
  assert.equal(n,1)
  const [[x,z],[u,v]]=JSON.parse(key)
  if(x===u&&(x===l||x===r)||z===v&&(z===t||z===b))continue
  // Both ends of this uncovered edge have to meet the same physical frame.
  const ok=grates.some(p=>{
    const corners=Array.from({length:4},(_,i)=>new T.Vector3().fromBufferAttribute(p.geometry.attributes.position,i).applyMatrix4(p.original))
    return [[x,z],[u,v]].every(([x,z])=>corners.some(q=>q.distanceTo(new T.Vector3(x,bottom,z))<.00001))
  })
  assert(ok,'open optical edge '+key)
  holes++
}
assert.equal(holes,8)
const left=measure(q=>stairRails(q,2.61,t,1,1.842,false))
const right=measure(q=>stairRails(q,7.2,b,-1,2.66,true))
let elbows=0,triangles=0,maxZ=-Infinity
for(const rails of [left,right])for(const p of rails.parts){
  const e=p.matrix.elements
  if(rails===left)maxZ=Math.max(maxZ,e[14]+.5*(Math.abs(e[2])+Math.abs(e[6])+Math.abs(e[10])))
  const g=p.geometry
  if(!g||g.type!=='BufferGeometry'||p.mat.mat!=='steel'||!g.attributes.normal)continue
  // Reject inside-out bends. One of the two descending runs turns in
  // the opposite sense where it blends into the low, horizontal rail.
  const normal=g.attributes.normal,pos=g.attributes.position
  if(p.mat.density===18)elbows++
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>g.index.getX(i+j))
    const point=j=>new T.Vector3().fromBufferAttribute(pos,j)
    const n=new T.Triangle(point(a),point(b),point(c)).getNormal(new T.Vector3())
    const avg=[a,b,c].reduce((d,j)=>d.add(new T.Vector3().fromBufferAttribute(normal,j)),new T.Vector3())
    assert(n.dot(avg)>.1,'inverted rail triangle '+i)
    triangles++
  }
}
assert.equal(elbows,10)
assert(maxZ<t+1.65,'unprotected post across north aisle')
const lights=data.lights.filter(k=>k.circuit===9&&k.y===-.384)
assert.equal(lights.length,6)
const hardware=measure(q=>port(q,0,0,-1))
const braces=hardware.parts.filter(p=>p.kind==='box'&&Math.abs(p.matrix.elements[5]-.15)<.0001)
assert.equal(braces.length,9)
for(const p of braces){
  const bar=new T.Box3().setFromCenterAndSize(new T.Vector3(),new T.Vector3(1,1,1)).applyMatrix4(p.matrix)
  for(const side of [-1,1]){
    assert(hardware.parts.some(k=>k.geometry&&k.mat.mat==='steel'&&
      (k.matrix.elements[13]+.384)*side>.07&&k.geometry.boundingBox.clone().applyMatrix4(k.original).intersectsBox(bar)))
  }
}
report.mesh={area,lane,holes,triangles,elbows,maxZ,lights:lights.length,guards:braces.length*lights.length}
console.log('00 optics',report.mesh)
const scene=await physics()
try{
  scene.add('00',data)
  for(const [n,[x,,z,,,,y=0]] of Object.entries(shots)){
    const p=pose(x,y,z),support=scene.support(p.x,p.y,p.z)
    assert(support&&Math.abs(support.y-p.y)<.002&&scene.canStand(p)&&roomAt('00',x,z)==='moon','stance '+n)
  }
  const path={samples:0,runs:0,metres:0,step:0,railStops:0,edgeStops:0}
  function run(a,c,short){
    const p=pose(...a),goal=pose(...c)
    const d=Math.hypot(goal.x-p.x,goal.z-p.z),n=Math.ceil(d/.024)
    assert(scene.canStand(p),'unsupported start '+a)
    path.metres+=d
    for(let i=0;i<n;i++){
      const before=p.y
      const x=p.x+(goal.x-p.x)/(n-i),z=p.z+(goal.z-p.z)/(n-i)
      const surface=scene.move(p,x-p.x,z-p.z,short)
      assert(surface&&scene.crouched===short&&Math.hypot(p.x-x,p.z-z)<.002,'blocked '+JSON.stringify(localP(p)))
      path.step=Math.max(path.step,Math.abs(before-p.y))
      path.samples++
    }
    near(p.y,goal.y);path.runs++
  }
  for(const [x,z,s,span] of [[2.61,t,1,1.842],[7.2,b,-1,2.66]]){
    const rails=data.solids.filter(q=>q.id==='moon:stair-rail'&&Math.abs(q.z-z)<1)
    assert.equal(rails.length,2)
    const width=Math.abs(rails[0].x-rails[1].x)-rails[0].w
    near(width,span-.081)
    for(const side of [-1,1])for(const short of [false,true]){
      // One millimetre beyond the 301 mm capsule plus 9 mm solver skin.
      const u=x+side*(width/2-.311)
      const dry=[u,0,z-s*.991],wet=[u,bottom,z+s*(s===1?3.01:9.62)]
      run(dry,wet,short);run(wet,dry,short)
      for(const depth of s>0?[.19,.54,.899,1.264,1.467]:[.19,.54,.899,1.264,1.467,3.3,6.117,8.59]){
        const v=z+s*depth,p=pose(x,-.151*Math.min(5,1+Math.floor(depth/.36)),v)
        const goal=pose(x+side*(span/2+1.2),localP(p).y,v)
        assert(scene.move(p,goal.x-p.x,goal.z-p.z,short))
        near(Math.abs(localP(p).x-x),width/2-.31,.004)
        path.railStops++
      }
    }
    console.log('stair',s>0?'north':'south','clear',width.toFixed(3),'m','capsule centre',(width-.62).toFixed(3),'m')
  }
  for(const short of [false,true]){
    // At the former orphan post, travel sideways through the clear aisle.
    const a=[2.61,bottom,t+2.13],c=[5,bottom,t+2.13]
    run(a,c,short);run(c,a,short)
    for(const [x,z,u,v] of [[.99,-5,2.9,-5],[13.43,-5,11.33,-5],[5,t-.728,5,t+2],[11,b+.67,11,b-2]]){
      const p=pose(x,0,z),dst=pose(u,0,v)
      assert(scene.move(p,dst.x-p.x,dst.z-p.z,short))
      const eye=localP(p)
      near(eye.y,0)
      assert(eye.x<=l||eye.x>=r||eye.z<=t||eye.z>=b,'dry edge fall')
      path.edgeStops++
    }
  }
  near(path.step,.151)
  report.path=path
  console.log('00 close passes',path)
}finally{scene.dispose()}
if(!['images','play','loss','sight','profile'].some(has))process.exit()
mkdirSync(dir,{recursive:true})
report.bytes=statSync(src).size
report.hash=hash(readFileSync(src))
const browser=await launch()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1152,height:864}})
  const issues=errors(page)
  report.browser=browser.version()
  if(win)await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local(src)+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA)
  await page.evaluate(installMeter)
  if(has('images')||has('sight'))for(const [name,q] of Object.entries(shots)){
    if(selected.length&&!selected.includes(name))continue
    const r=await page.evaluate(async({q,name})=>{
      const a=poolQA,feet=q[6]||0,h=q[1]-feet
      await a.place('00',q.slice(0,6),q[7]||{},5,h);await a.wait()
      if(q[8])await a.step(96,{crouch:h<1.1,zoom:q[8]})
      const s=a.draw('clean')
      const meter=inspectLight({centre:[420,339,732,526]})
      const raw=s.stats.find(v=>v.id==='00')
      return {pose:s.pose,local:s.local,room:s.room,optic:s.optic,at:s.time,eye:s.y,calls:s.gpu.calls,triangles:s.gpu.triangles,
        programs:s.programs,sea:s.seaActive,plane:s.lastPlane,raw,samples:s.samples,platform:navigator.platform,passes:s.passCount,meter}
    },{q,name})
    if(!prior)assert.equal(r.raw.checksum,atlas.checksum)
    if(win||low)assert.equal(r.samples,0)
    if(low)assert(!r.meter.hdr)
    if(win)assert.equal(r.platform,'Win32')
    assert.equal(r.room,'moon')
    assert(Math.hypot(q[0]-r.local.x,q[2]-r.local.z)<.0002,'drift '+name)
    assert.equal(r.meter.hot,0,name)
    report.shots[name]={q,...r}
    if(has('sight')){
      const result=await page.evaluate(()=>{
        const a=poolQA,gl=document.querySelector('#screen').getContext('webgl2')
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
        function capture(cull,sea){
          a.culling(cull);a.coast(sea)
          const s=a.draw('clean'),pixels=new Uint8Array(w*h*4)
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          if(gl.getError()!==gl.NO_ERROR)throw Error('reflection readback failed')
          return {n:s.passCount,sea:s.seaActive,pixels}
        }
        const off=capture(true,false),all=capture(false,true),clip=capture(true,true)
        let visible=0,mass=0,changed=0,max=0
        for(let i=0;i<clip.pixels.length;i+=4){
          let delta=0,coast=0
          for(let j=i;j<i+3;j++){
            delta=Math.max(delta,Math.abs(clip.pixels[j]-all.pixels[j]))
            coast=Math.max(coast,Math.abs(clip.pixels[j]-off.pixels[j]))
          }
          max=Math.max(max,delta);mass+=delta
          if(delta>1)changed++
          if(coast>1)visible++
        }
        return {pixels:w*h,sea:clip.sea,extra:clip.n-off.n,visible,max,mass,changed}
      })
      report.shots[name].sight=result
      assert.equal(result.extra,+result.sea,name+' redundant sea pass')
      assert(result.max<=1||r.samples>1&&result.max<=48&&result.changed<=result.pixels*.0001&&result.mass<=result.pixels*.00035,
        name+' clipped reflection '+JSON.stringify(result))
      if(['sluice00','gulley00'].includes(name))assert.equal(r.passes,0)
      if(['apron00','dip','tideway00','return00','water'].includes(name))assert.equal(r.plane,'00 water -16.255')
      console.log('sight',name,result.extra,result.visible,result.max,result.changed)
    }
    if(!has('images'))continue
    const captures={}
    for(const mode of has('one')?['clean']:['clean','dv','clay']){
      const s=await page.evaluate(mode=>{
        const a=poolQA,t=a.draw(mode)
        return {pose:t.pose,at:t.time,eye:t.y,optic:t.optic,png:mode==='dv'?null:a.image()}
      },mode)
      assert.deepEqual([r.pose,r.eye,r.at,r.optic],[s.pose,s.eye,s.at,s.optic])
      const bytes=s.png?Buffer.from(s.png.split(',')[1],'base64'):await page.screenshot()
      // DV includes the HTML display at viewport size. Sensor-only PNGs
      // retain the camera's native, budgeted 4:3 render size on low.
      const dimensions=[16,20].map(i=>bytes.readUInt32BE(i))
      assert.deepEqual(dimensions,mode==='dv'?[1152,864]:[r.meter.w,r.meter.h])
      assert.equal(dimensions[0]*3,dimensions[1]*4)
      writeFileSync(dir+'/'+name+'-'+mode+'.png',bytes);captures[mode]=hash(bytes)
    }
    report.shots[name].images=captures
    const p=r.meter.patch.centre
    console.log(name,r.meter.ev,p.mean,p.ripple,r.meter.peak,r.triangles,r.calls,r.sea,r.plane)
  }
  if(has('play')){
    assert(!prior,'motion clearance checks require the current geometry')
    const motion=await page.evaluate(async()=>{
      const a=poolQA,pictures={},crossings=[],records=[]
      let s=await a.place('00',[3.12,1.58,-13.845,3.12,.17,-10.7725],{liftDown:1,mirror:1},5)
      await a.wait()
      const starts=s.programs
      let metres=0,ticks=0,frames=0,step=0
      const fail=(ok,message)=>{
        if(!ok||s.lost)throw Error(message+' at '+JSON.stringify(s.local))
      }
      // The body advances on each tick. The camera crosses each riser with
      // its actual spring. Do not teleport between the two stairs.
      async function input(keys,n=1){
        const from=s.local
        s=await a.step(n,keys)
        fail(s.floor==='00'&&s.room==='moon'&&!s.under&&s.ground,'lost support')
        fail(!s.flags.master&&!s.flags.badge,'unintended pickup')
        step=Math.max(step,Math.abs(s.local.y-from.y))
        metres+=Math.hypot(from.x-s.local.x,from.z-s.local.z)
        ticks+=n
      }
      function scan(name,snapshot=false){
        s=a.draw('clean')
        fail(s.programs===starts&&s.passCount<=2,'program/reflector change')
        frames++
        if(!name)return
        const pos=s.optic.centre
        records.push([name,s.ground,...pos,s.time])
        if(snapshot){
          const id=name+'-'+s.ground.split(':')[1]
          const meter=inspectLight()
          fail(!meter.hot&&meter.dark<.9&&meter.peak>0,'invalid exposure')
          pictures[id]={png:a.image().split(',')[1],meter,pose:s.local,optic:s.optic,at:s.time}
        }
      }
      async function walk(x,z,short=false,name='',down=false){
        const changes=[]
        let i=0
        const stair=/^[NS]/.test(name)
        if(name){
          await input({crouch:short},54)
          scan(name)
        }
        while(i++<520){
          const {x:u,z:v,yaw,pitch}=s.local,d=Math.hypot(u-x,v-z)
          if(d<.0225)break
          const angle=stair?(down?-.52:-.155):-.21
          await input({dx:yaw-Math.atan2(u-x,v-z),dy:pitch-angle,forward:Math.min(1,d*2.31),crouch:short})
          const edge=changes.at(-1)!==s.ground
          if(edge)changes.push(s.ground)
          if(name){
            const first=edge&&(/tread[NS][03]$/.test(s.ground)||down&&s.ground==='moon:bottom')
            const post=name.startsWith('across')&&Math.abs(s.local.x-3.531)<.012
            scan(name,first||post)
          }else if(i%24===0)scan()
        }
        fail(i<520,'blocked towards '+x+','+z)
        await input({crouch:short},24)
        if(!stair)return
        const key=name[0]
        const expected=['deck'+key,...[0,1,2,3].map(k=>'tread'+key+k),'bottom']
        if(!down)expected.reverse()
        fail(expected.map(t=>'moon:'+t).join()===changes.join(),'stair sequence '+changes.join())
        crossings.push({name,changes})
      }
      for(const short of [false,true]){
        const tag=short?'Crouch':'Stand'
        const north=short?2.096:3.12,south=short?6.277:8.123
        await walk(north,-13.845)
        await walk(north,-10.7725,short,'Ndown'+tag,true)
        await walk(5.016,-10.7725,short,'across'+tag)
        await walk(5.016,-5.149)
        await walk(south,-5.149)
        await walk(south,1.673)
        await walk(south,5.376,short,'Sup'+tag)
        const other=14.4-south
        await walk(other,5.376)
        await walk(other,1.673,short,'Sdown'+tag,true)
        await walk(other,-5.149)
        await walk(5.22-north,-5.149)
        await walk(5.22-north,-10.7725)
        await walk(5.22-north,-13.845,short,'Nup'+tag)
      }
      await walk(3.12,-13.845)
      await walk(3.12,-10.7725,true)
      await input({crouch:true},61)
      const save=a.save()
      fail(save?.crouched&&save.floor==='00'&&s.local.y<-.75,'wet save')
      s=await a.load(save);await a.wait()
      await input({crouch:true},40);scan('restored',true)
      fail(s.ground==='moon:bottom'&&s.y<.94&&s.flags.liftDown,'wet restore')
      return {ticks,frames,metres,step,crossings,records,pictures}
    })
    const {records,pictures,...summary}=motion
    const box=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5))
    const hardware=[...left.parts,...right.parts].map(p=>box.clone().applyMatrix4(p.matrix))
    const clearances={}
    for(const [name,ground,x,y,z] of records){
      const v=new T.Vector3(...f.local(x,y,z))
      const d=clearances[name]??={samples:0,water:2,rail:2,rise:0}
      d.samples++
      d.water=Math.min(d.water,v.y-level)
      for(const k of hardware)d.rail=Math.min(d.rail,k.distanceToPoint(v))
      d.rise=Math.max(d.rise,Math.abs((d.last??y)-y))
      d.last=y
    }
    for(const [k,d] of Object.entries(clearances)){
      delete d.last
      assert(d.water>.223&&d.rail>.27&&d.rise<.055,k+' lens clearance '+JSON.stringify(d))
      if(k.endsWith('Stand'))assert(d.water>.873,k)
    }
    near(summary.step,.151)
    assert.equal(summary.crossings.length,8)
    writeFileSync(dir+'/walk.json',JSON.stringify(records))
    for(const [name,v] of Object.entries(pictures)){
      const bytes=Buffer.from(v.png,'base64')
      delete v.png
      v.hash=hash(bytes)
      writeFileSync(dir+'/'+name+'.png',bytes)
    }
    report.walk={...summary,clearances,pictures}
    console.log('00 live movement',summary.metres,summary.frames,clearances)
  }
  if(has('profile')){
    report.profile={}
    for(const key of ['apron00','water','turn00','guard00']){
      const data=await page.evaluate(async q=>{
        const a=poolQA,zoom=q[8]||1,h=q[1]-(q[6]||0),crouch=h<1.1
        await a.place('00',q.slice(0,6),{},5,h)
        await a.wait()
        await a.step(96,{zoom,crouch})
        const start=a.draw('dv'),frames=[],cpu=[]
        let t=0,triangles=0,calls=0
        for(let i=0;i<112;i++){
          const now=await new Promise(requestAnimationFrame),begin=performance.now()
          const s=await a.step(1,{zoom,crouch,dx:.0018*Math.sin(i*.12),right:.124*Math.cos(i*.121)},true)
          if(i>=16){frames.push(now-t);cpu.push(performance.now()-begin)}
          t=now
          if(s.lost||s.programs!==start.programs||s.room!=='moon'||s.passCount>2)throw Error('unstable sample')
          triangles=Math.max(triangles,s.gpu.triangles);calls=Math.max(calls,s.gpu.calls)
        }
        const pair=v=>[.5,.95].map(t=>+v.sort((a,b)=>a-b)[Math.floor(v.length*t)].toFixed(2))
        return {count:frames.length,ms:pair(frames),cpu:pair(cpu),triangles,calls,programs:start.programs,
          samples:start.samples,buffers:start.buffers,hdr:start.hdr}
      },shots[key])
      report.profile[key]=data
      console.log('profile',key,data)
    }
  }
  if(has('loss')){
    report.loss=await page.evaluate(async q=>{
      const a=poolQA
      await a.place('00',q.slice(0,6),{mirror:1,liftDown:1,master:1,badge:1},5,.929)
      await a.wait();await a.step(96,{crouch:true})
      const before=a.draw('clean'),image=a.image()
      const canvas=document.querySelector('#screen'),gl=canvas.getContext('webgl2')
      const loss=gl.getExtension('WEBGL_lose_context')
      if(!loss)throw Error('missing loss extension')
      const start=performance.now()
      canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>loss.restoreContext(),173),{once:true})
      loss.loseContext()
      while(gl.isContextLost()||a.state().lost||a.state().recoveries===before.recoveries){
        if(performance.now()-start>26000)throw Error('restore timeout')
        await new Promise(requestAnimationFrame)
      }
      const s=a.draw('clean')
      return {ms:Math.round(performance.now()-start),same:image===a.image(),flags:s.flags,pose:s.local,ground:s.ground,
        plane:s.lastPlane,active:s.seaActive,samePose:JSON.stringify(s.pose)===JSON.stringify(before.pose)}
    },shots.turn00)
    const r=report.loss
    assert(r.same&&r.samePose&&r.flags.master&&r.flags.badge&&r.ground==='moon:bottom'&&r.plane==='00 water -16.255',JSON.stringify(r))
    console.log('00 restore',r)
  }
  assert.deepEqual(issues,[])
}finally{
  writeFileSync(dir+'/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
