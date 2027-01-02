// The 1998 attendant has no facial decals. Exercise the actual triangular
// surfaces at the lens, through the full release of both elbows and on turns.
// --dense adds crouched, raised and off-axis approaches. --play or --images
// checks the offline WebGL game. --win emulates the Win32 budget on this host.
// node tools/v7/main/porter-macro-test.mjs --dense --images [--win] [--low]
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {modules} from '../import.mjs'
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
const {pattern,gait,incident,Vector3,Ray,Box3,navigation,measure,build,jointShape,left:leftBase,right:rightBase,leftDart,rightDart}=await modules(`
  export {pattern,left,right,leftDart,rightDart} from './src/v7/main/porter/pattern'
  export {gait} from './src/v7/main/porter/gait'
  export {incident} from './src/v7/main/story/blackout'
  export {Vector3,Ray,Box3} from 'three'
  export {build} from './src/v7/main/office'
  export {measure,jointShape} from './src/v7/shared/survey'
  export {navigation} from './src/v7/main/story/navigation'
`)

const flag=k=>process.argv.includes('--'+k)
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.split('=')[1]
const file=arg('target')||'dist/POOL-03-V7.html',images=flag('images'),low=flag('low'),win=flag('win')
const label=arg('out')||'porter-macro'+(win?'-win':'')+(low?'-low':'')
if(!/^[a-zA-Z0-9-]+$/.test(label))throw Error('Choose a local output name')
const dir='checks/v7/'+label
const summary={}
function topology(){
  const g=pattern(),{position,joints,finish}=g.attributes
  const bytes=g.index.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)
  assert(g.index.count/3<=32080&&bytes<=976848,'Close-up mesh exceeded original body budget')
  // Derive connected shells from the delivered index buffer. Each edge
  // must have two incident triangles with opposite traversal, even at the
  // palm webs, thumb saddle, pocket edges and the return inside each cuff.
  const pos=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i))
  const parent=pos.map((_,i)=>i)
  function find(i){return i===parent[i]?i:(parent[i]=find(parent[i]))}
  const ix=g.index.array
  for(let j=0;j<ix.length;j+=3){
    const a=find(ix[j]),b=find(ix[j+1]),c=find(ix[j+2]),k=Math.min(a,b,c)
    parent[a]=parent[b]=parent[c]=k
  }
  const groups=new Map()
  for(let i=0;i<pos.length;i++){
    const k=find(i)
    if(!groups.has(k))groups.set(k,{first:k,indices:[],faces:[],kind:Math.round(finish.getX(k)),bone:joints.getX(k)})
    groups.get(k).indices.push(i)
  }
  for(let i=0;i<ix.length;i+=3)groups.get(find(ix[i])).faces.push([ix[i],ix[i+1],ix[i+2]])
  const chunks=[...groups.values()]

  // Partition the actual bind triangles once. Refit their extents after
  // skinning. A pair sharing a single rigid bone only needs testing at bind.
  // Checks transverse crossings of non-adjacent triangles, not coplanar faces.

  const ray=new Ray(),pt=new Vector3(),offset=new Vector3()
  function pierces(a,b,x,y,z){
    ray.origin.copy(a);ray.direction.subVectors(b,a)
    return ray.intersectTriangle(x,y,z,false,pt)&&pt.distanceToSquared(a)<=ray.direction.lengthSq()*(1+1e-9)
  }
  function crosses([a,b,c],[x,y,z]){
    if(a===x||a===y||a===z||b===x||b===y||b===z||c===x||c===y||c===z)return false
    return pierces(a,b,x,y,z)||pierces(b,c,x,y,z)||pierces(c,a,x,y,z)||
      pierces(x,y,a,b,c)||pierces(y,z,a,b,c)||pierces(z,x,a,b,c)
  }
  function transform(i){
    const a=joints.getX(i),b=joints.getY(i),t=joints.getZ(i)
    return t===0||a===b?a:t===1?b:-1
  }
  function hierarchy(faces){
    const box=new Box3()
    if(faces.length===1){
      const face=faces[0],id=transform(face[0])
      const bone=face.every(i=>transform(i)===id)?id:-1
      return {bone,box,points:face.map(i=>pos[i]),face,n:1}
    }
    for(const face of faces)for(const i of face)box.expandByPoint(pos[i])
    const {x,y,z}=box.getSize(offset),k=x>y&&x>z?'x':y>z?'y':'z'
    const value=tri=>pos[tri[0]][k]+pos[tri[1]][k]+pos[tri[2]][k]
    faces.sort((a,b)=>value(a)-value(b))
    const mid=faces.length>>1,a=hierarchy(faces.slice(0,mid)),b=hierarchy(faces.slice(mid))
    return {bone:a.bone===b.bone?a.bone:-1,box,a,b,n:faces.length}
  }
  function fit(node){
    if(node.points)return node.box.setFromPoints(node.points)
    return node.box.copy(fit(node.a)).union(fit(node.b))
  }
  let checks=0,frameChecks=0
  function visit(a,b,bind=false){
    if(!bind&&a.bone!==-1&&a.bone===b.bone)return false
    if(a===b){
      if(!a.points)return visit(a.a,a.a,bind)||visit(a.a,a.b,bind)||visit(a.b,a.b,bind)
      return false
    }
    if(!a.box.intersectsBox(b.box))return false
    if(a.n>b.n)return visit(a.a,b,bind)||visit(a.b,b,bind)
    if(b.n>1)return visit(a,b.a,bind)||visit(a,b.b,bind)
    checks++
    return crosses(a.points,b.points)&&[a.face,b.face]
  }
  const rig=gait(),aux=new Vector3()
  function deform(set){
    for(const i of set.indices){
      const a=joints.getX(i),b=joints.getY(i),t=joints.getZ(i),p=pos[i]
      p.fromBufferAttribute(position,i)
      if(t===1)p.applyMatrix4(rig.palette[b])
      else if(!t||a===b)p.applyMatrix4(rig.palette[a])
      else p.applyMatrix4(rig.palette[a]).lerp(aux.fromBufferAttribute(position,i).applyMatrix4(rig.palette[b]),t)
    }
    fit(set.tree)
  }

  for(const shell of chunks){
    const edges=new Set()
    for(const [a,b,c] of shell.faces){
      for(const [i,j] of [[a,b],[b,c],[c,a]]){
        const edge=i*pos.length+j
        assert(i!==j&&!edges.has(edge),'Duplicate edge')
        edges.add(edge)
      }
    }
    assert.equal(2*shell.indices.length-shell.faces.length,4,'Open or torn shell')
    for(const n of edges)assert(edges.has((n%pos.length)*pos.length+Math.floor(n/pos.length)),'Missing opposite edge')
    shell.tree=hierarchy(shell.faces)
    fit(shell.tree)
    assert(!visit(shell.tree,shell.tree,true),'Folded bind shell at vertex '+shell.first)
  }
  const parts=id=>chunks.filter(s=>s.kind===id)
  const [head,left,right]=parts(1)
  const [shirt,ls,rs]=parts(0).filter(s=>s.bone===0||s.bone===8||s.bone===15)
  const [placket,pocket,flap,l,r]=chunks.filter(s=>s.kind>=6)
  const [scalp,...locks]=parts(2)
  assert.equal(parts(1).length,3,'Expected a continuous neck and two complete hands')
  assert.equal(parts(4).length,8)
  assert(locks.length>=100)
  for(const {tree} of locks)assert(visit(tree,scalp.tree,true)||visit(tree,head.tree,true),'Free-floating hair')
  // The hairline is sewn into the head. Higher up the two closed surfaces
  // must be separated or the forehead will cut flat strips in the wet hair.
  const cover=hierarchy(scalp.faces.filter(f=>f.every(i=>position.getY(i)>2.522)))
  fit(cover)
  assert(!visit(cover,head.tree,true),'Crown breaks through hair')
  for(const lock of parts(2))for(const i of lock.indices){
    assert(Math.abs(finish.getX(i)-2)<.4,'Outside the thread shading interval')
    assert(Number.isFinite(finish.getY(i)+finish.getZ(i)),'Invalid hair tangent')
  }
  // The plate lies opposite the pad, even on the shorter curled fingers.
  // Check both mirrored hands in bind space. A complete knuckle ring is
  // 16 samples, beginning at the centre of the back of the digit.
  const plates=[]
  for(const hand of [left,right]){
    const tips=hand.indices.filter(i=>Math.abs(finish.getX(i)-.62)<1e-5&&finish.getX(i-1)>.68)
    assert.equal(tips.length,5)
    const bend=[]
    for(const [digit,start] of tips.entries()){
      const base=start+1
      const centre=j=>pos[base+j*16].clone().lerp(pos[base+j*16+8],.5)
      const nail=base+16*4
      const back=pos[nail].clone().sub(pos[nail+8]).normalize()
      const normal=new Vector3().fromBufferAttribute(g.attributes.normal,nail)
      const side=hand===left?-1:1
      assert(back.dot(normal)>.94&&back.x*side>.19,'Inverted nail at '+nail)
      if(digit===4)assert(back.z<-.84,'Thumb plane')
      const distal=centre(8).sub(centre(0)),middle=centre(14).sub(centre(8))
      const flex=distal.angleTo(middle)*180/Math.PI
      bend.push(flex)
      plates.push({nail,back:back.toArray(),degrees:flex})
    }
    assert(bend[3]-bend[0]>9,'Fingers closing in unison')
  }
  for(const b of parts(4)){
    const support=b.bone===0?placket:b.bone===8?ls:rs
    assert(visit(b.tree,support.tree,true),'Unattached button at '+b.first)
  }
  for(const [panel,lining] of [[placket,shirt],[pocket,shirt],[flap,pocket],[l,parts(5)[0]],[r,parts(5)[0]]]){
    assert(visit(panel.tree,lining.tree,true),'Unattached garment panel')
    const front=hierarchy(panel.faces.filter(f=>f.every(i=>finish.getZ(i)>.9)))
    fit(front)
    assert(!visit(front,lining.tree,true),'Sewing visible through facing at '+panel.first)
  }
  const targets=[head,left,right,ls,rs]
  const pairs=targets.flatMap((s,i)=>targets.slice(i).map(t=>[s,t]))
  // The wrist extends to the inside of the sleeve. Exclude only the
  // recessed end disk; keep every outer, rolled and inner lining face.
  for(const sleeve of [ls,rs]){
    const plug=sleeve.indices.find(i=>Math.abs(position.getY(i)-.936)<1e-6&&Math.abs(position.getZ(i))<1e-6&&
      Math.abs(Math.abs(position.getX(i))-.265)<1e-6)
    const outer=sleeve.faces.filter(f=>!f.includes(plug))
    assert.equal(sleeve.faces.length-outer.length,24)
    sleeve.tree=hierarchy(outer);fit(sleeve.tree)
  }
  const soles=parts(3).map((shoe,i)=>({
    indices:shoe.indices.filter(j=>position.getY(j)<.00101),leg:rig.soles[i]
  }))
  let treadChecks=0,minTread=Infinity,maxError=0
  const bisector=new Vector3(),arm=new Vector3(),dart=new Vector3()
  let axisError=0
  function frame(info,bind=false){
    if(!bind)for(const g of targets)deform(g)
    for(const [a,b] of pairs){
      const overlap=visit(a.tree,b.tree,bind)
      if(overlap)assert.fail('Surface intersection '+overlap+' at '+info)
    }
    if(bind)return
    // Compare the actual dart axis against the geometric bisector,
    // independent of wrist twist and the wall-avoidance elbow pole.
    for(const [base,sleeve] of [[leftBase,leftDart],[rightBase,rightDart]]){
      bisector.set(0,1,0).transformDirection(rig.palette[base+3])
      arm.set(0,1,0).transformDirection(rig.palette[base+4])
      bisector.add(arm).normalize()
      dart.set(0,1,0).transformDirection(rig.palette[sleeve])
      axisError=Math.max(axisError,bisector.angleTo(dart))
    }
    // Reconstruct both planes from the live contact shader inputs. Compare
    // against each vertex of the skinned bottom, including the two rolls.
    for(const {leg,indices} of soles){
      const {at,grade}=leg.foot,c=Math.cos(at.w),s=Math.sin(at.w)
      for(const i of indices){
        pt.fromBufferAttribute(position,i).applyMatrix4(rig.palette[leg.id+2])
        const x=position.getX(i)-leg.s*.101,z=position.getZ(i)+.059
        aux.set(at.x+x*c+z*grade.x*s,at.z+z*grade.y,at.y-x*s+z*grade.x*c)
        maxError=Math.max(maxError,pt.distanceTo(aux))
        minTread=Math.min(minTread,pt.y)
        treadChecks++
      }
    }
    frameChecks++
  }
  frame('bind',true)
  const office=measure(build),solids=office.solids.map(o=>jointShape(o,office.joints,{})).filter(Boolean)
  const nav=navigation(solids)
  const dense=flag('dense'),lanes=dense?[.4,.55,.76,.89,1.2,1.51,1.81,1.92,2]:[.405,1.2,2]
  for(const east of [true,false])for(const z of lanes)for(const eye of dense?[.93,1.58,1.66]:[1.58]){
    const p={x:5.26,y:0,z,yaw:(east?-1:1)*Math.PI*.5,pitch:-.013}
    const f={porter:{},lamps:[]}
    let bend=0
    rig.reset()
    for(let tick=371;tick<=568;tick++){
      const dt=1/60,t=tick*dt
      f.time=t
      incident(f,p,t-dt,east,false,()=>{})
      const v=f.porter
      bend=Math.max(0,Math.min(1,bend+dt*(nav.bend(v,v.yaw)?6.1:-2.9)))
      v.bend=Math.max(v.bend,bend)
      if(!v.visible)continue
      rig.pose(v,t+9,f.changed,Math.abs(v.x-p.x),(v.z-z)*Math.sin(v.yaw),eye)
      if(tick>=530)frame([east,z,eye,tick])
    }
  }
  for(const speed of [1.1,2.68,3.48])for(const turn of [-4,0,4])for(const bend of [0,.53,1]){
    rig.reset()
    const v={x:0,z:0,yaw:0,speed,stride:0,bend}
    for(let i=0;i<84;i++){
      v.yaw+=turn/60;v.stride+=speed/60
      v.x-=Math.sin(v.yaw)*speed/60;v.z-=Math.cos(v.yaw)*speed/60
      rig.pose(v,9+i/60,0)
      if(i%3===0)frame([speed,turn,bend,i])
    }
  }

  assert(frameChecks===(dense?2862:990))
  assert(minTread>-.00012&&maxError<1e-6&&treadChecks>=40*frameChecks,'Contact patch detached')
  assert(axisError<1e-6,'Elbow section off axis')
  summary.close={plates,axisError,coverTriangles:cover.n}
  summary.bind={vertices:position.count,triangles:g.index.count/3,bytes,shells:chunks.length,locks:locks.length,
    poses:frameChecks,checks,treadChecks,minTread,maxError}
  console.log('bind',summary.bind)
  g.dispose()
}
async function render(){
  mkdirSync(dir,{recursive:true})
  const url=local(file),source=readFileSync(new URL(url))
  const browser=await launch()
  summary.capture={bytes:source.length,sha256:createHash('sha256').update(source).digest('hex'),win,low,chrome:browser.version()}
  try{
    const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
    const issues=errors(page)
    await page.addInitScript(({win,low})=>{
      if(win){
        Object.defineProperty(navigator,'platform',{get:()=> 'Win32'})
        Object.defineProperty(navigator,'deviceMemory',{get:()=>low?4:8})
      }
      const p=WebGL2RenderingContext.prototype
      window.work={links:0,targets:0}
      for(const [fn,key] of [['linkProgram','links'],['createFramebuffer','targets']]){
        const old=p[fn]
        p[fn]=function(){work[key]++;return old.apply(this,arguments)}
      }
    },{win,low})
    await page.goto(url+'?qa'+(low&&!win?'&low':''))
    await page.waitForFunction(()=>window.poolQA,null,{timeout:38000})
    await page.evaluate(installMeter)
    const info=await page.evaluate(()=>{
      const gl=document.querySelector('#screen').getContext('webgl2')
      const ext=gl.getExtension('WEBGL_debug_renderer_info'),s=poolQA.state()
      return {low:s.low,hdr:s.hdr,samples:s.samples,width:s.w,height:s.h,renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}
    })
    assert.equal(info.low,low)
    console.log(info)
    Object.assign(summary.capture,info)
    const frames=summary.views={}
    const take=async name=>{
      const view=await page.evaluate(name=>{
        const a=window.poolQA,s=a.draw('clean')
        const areas={
          lunge:{crown:[706,127,775,211],palm:[419,656,465,719],chest:[636,456,704,538]},
          reach:{nail:[412,532,447,548],sleeve:[183,576,249,607],locks:[719,146,775,196]},
          shroud:{part:[720,122,779,176],throat:[719,368,741,381],elbow:[160,549,206,609],nail:[409,521,436,545]},
          heel:{front:[442,600,495,617],raised:[669,590,694,606]},
          button:{fly:[547,325,579,425],flap:[477,365,520,380]},
        }
        const stats=inspectLight(areas[name])
        return {at:s.time,pose:s.pose,eye:s.y,x:s.clip.porter.x,z:s.clip.porter.z,pass:s.porterCast?.passes??0,stats,
          triangles:s.gpu.triangles,calls:s.gpu.calls,programs:s.programs,stage:s.clip.stage}
      },name)
      assert.equal(view.stats.hot,0,name+' sensor outliers')
      assert.equal(view.pass>0,!low,name+' wrong shadow preset')
      console.log(name,view.triangles,view.calls,view.pass,view.stats.peak)
      frames[name]=view
      if(images)for(const mode of flag('one')?['clean']:['clean','dv','clay']){
        const {pose,at,eye,png}=await page.evaluate(mode=>{
          const api=window.poolQA,s=api.draw(mode)
          return {pose:s.pose,at:s.time,eye:s.y,png:mode==='dv'?null:api.image()}
        },mode)
        assert.deepEqual([pose,at,eye],[view.pose,view.at,view.eye])
        const data=png?Buffer.from(png.split(',')[1],'base64'):await page.screenshot()
        writeFileSync(dir+'/'+name+'-'+mode+'.png',data)
      }
    }
    summary.paths={}
    for(const [direction,z,steps,x=5.26,tx=5.26+14.24*direction,tz=z,time=9] of [
      [1,1.2,{reveal:408,approach:486,duck:511,cuff:542,lunge:544,palm:547,reach:550,shroud:555}],
      [-1,1.2,{reverse:511,west:546}],
      [1,.405,{side:545,snag:550}],
      [1,2.0,{wall:545,ear:550}],
      // Default lens at the closest beat, including the oblique views
      // between the fingers and the reverse approach under the low sign.
      [-1,1.2,{westSnap:555},5.26,-2.5,1.2,5],
      [1,.28,{northSnap:555},5.31,19,.33,5],[1,2.11,{southSnap:555},5.31,19,2.17,5]
    ]){
      const before=await page.evaluate(async([x,z,tx,tz,time])=>{
        const a=poolQA
        await a.place('L0',[x,1.58,z,tx,1.4,tz],{tape:1,copy:1},time)
        await a.wait();await a.step(2)
        const s=await a.step(1,{use:true})
        if(s.clip.stage!=='blackout')throw Error('blackout trigger missed')
        return {...work}
      },[x,z,tx,tz,time])
      let n=0
      for(const [name,end] of Object.entries(steps)){
        const s=await page.evaluate(async n=>{const s=await poolQA.step(n);return s.clip},end-n)
        assert.equal(s.stage,'blackout');assert(s.porter.visible,name)
        await take(name)
        n=end
      }
      const after=await page.evaluate(()=>({...work}))
      assert.equal(after.links,before.links,'late linking during approach')
      // inspectLight creates one disposable framebuffer to sample each shot.
      assert.equal(after.targets-before.targets,Object.keys(steps).length,'new render target')
      summary.paths[direction+':'+z+(time===9?'':':'+time)]={before,after}
    }
    // Separate from the live approach, restore a still chase body at
    // arm's length. Check both sides of the neck, the undercut and the
    // grazing highlight of the torch in a room on emergency power.
    for(const [name,yaw,pitch,fuse,torch,eye=1.58,stride=7.81,x=6.33] of [
      ['front',.5,.65,1,false],['profile',.011,.614,1,false],['nape',-.42,.626,1,false],
      ['emergency',.43,.61,0,true],['tailor',.145,-.501,1,true],
      ['heel',.092,-.736,1,false,.944],['sole',.465,-.785,1,true,.944,7.12],
      ['button',.445,.344,1,true],['body',.5,-.073,1,false,1.58,7.81,8.72],
      ['turn',-.09,-.084,1,false,1.58,7.31,8.72]
    ]){
      const s=await page.evaluate(async ([yaw,pitch,l0Fuse,torch,eye,stride,x])=>{
        const a=poolQA
        if(a.state().torch)a.torch()
        await a.place('L0',[5.26,eye,1.2,6.33,2.39,1.2],
          {l0Chase:1,l0Fuse,shadow:3,tape:1,copy:1},9,eye)
        await a.wait();await a.step(2)
        const save=a.save(),h=save.scenes.L0.hunter
        Object.assign(h.body,{x,z:1.215,yaw:yaw*Math.PI,speed:3.48,stride,bend:0})
        h.path=[]
        save.elapsed+=3
        await a.load(save);await a.wait()
        a.point({pitch})
        if(torch)a.torch()
        return a.state()
      },[yaw,pitch,fuse,torch,eye,stride,x])
      assert(s.clip.porter.visible&&Math.abs(s.clip.porter.x-x)<.002)
      assert.equal(!!s.torch,torch)
      await take(name)
    }
    assert.deepEqual(issues,[])
    writeFileSync(dir+'/report.json',JSON.stringify(summary,null,2))
  }finally{await browser.close()}
}
topology()
if(flag('play')||images)await render()
