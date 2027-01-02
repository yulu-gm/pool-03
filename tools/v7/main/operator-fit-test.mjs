// Sideways traverse of the silvered elevator lobby. Use the exact joint
// matrices submitted to the mirror, then exercise the shader between the
// cardinal directions where the analog stick changes from walk to retreat.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'

const {operator,PerspectiveCamera,Vector3,n,Box3,Ray}=await modules(`
  export {reflectedOperator as operator} from './src/v7/main/operator'
  export {PerspectiveCamera,Vector3,Box3,Ray} from 'three'
  export * as n from './src/v7/main/operator/tailor'
`)
const args=process.argv.slice(2),low=args.includes('--low')
const out=args.find(v=>v.startsWith('--out='))?.slice(6)||('operator-fit'+(low?'-low':''))
assert.match(out,/^[a-zA-Z0-9_-]+$/)
const dir='checks/v7/'+out
mkdirSync(dir,{recursive:true})
const {min,max,cos,sin,PI}=Math
const suit=operator(low),{bones}=suit,mesh=suit.coat.geometry
const {position,coating,uv}=mesh.attributes
const frames=[],labels=[],shots=[]

function poseRange(){
  const cam=new PerspectiveCamera(66,4/3,.032,126)
  const link=bones.map(()=>new Vector3()),a=new Vector3(),b=new Vector3()
  const planted=[new Vector3(),new Vector3()]
  let ankles=1,knees=1,shin=1,maxSlip=0,walkBend=0,sideBend=0,poses=0
  function pose(speed,crouch,deg,i){
    const angle=PI*deg/180,vx=-speed*sin(angle),vz=-speed*cos(angle)
    cam.position.set(0,1.58-.651*crouch,0)
    cam.rotation.set(crouch?-.675:-.135,0,0,'YXZ')
    suit.pose(cam,{x:0,z:0,floor:0,angle:0,vx,vz,stride:min(1,speed/2.1),phase:PI*i/48,crouch,step:0})
    link.forEach((p,j)=>p.setFromMatrixPosition(bones[j]))
    if(!speed||deg%15===0&&i%4===0||[110,112,248,250].includes(deg)&&i%2===0||
      args.includes('--dense')&&deg%5===0&&i%2===0){
      frames.push({m:bones.flatMap(matrix=>matrix.elements),ground:0})
      labels.push([speed,crouch,deg,i])
    }
    poses++
  }
  const l=n.left+3,r=n.right+3
  pose(0,0,0,0)
  pose(0,1,0,0)
  const squat=link[l].distanceTo(link[r])
  assert(squat<.48,'Knees splayed outward under the camera')
  for(const j of [l,r]){
    a.subVectors(link[j],link[j-1]).setY(0).normalize()
    b.set(0,0,-1).transformDirection(bones[j+1])
    assert(a.dot(b)>.98,'Toes do not track the flexed knee')
  }
  for(const [speed,crouch,step]of [[2.68,0,.876],[5.2,0,1.147],[1.36,1,.59]]){
    for(let deg=0;deg<360;deg++)for(let i=0;i<96;i++){
      pose(speed,crouch,deg,i)
      knees=min(knees,link[l].distanceTo(link[r]))
      ankles=min(ankles,link[l+1].distanceTo(link[r+1]))
      for(let j=0;j<=4;j++)for(let k=0;k<=4;k++){
        a.lerpVectors(link[l],link[l+1],j*.25)
        b.lerpVectors(link[r],link[r+1],k*.25)
        shin=min(shin,a.distanceTo(b))
      }
      for(const [s,j]of [l,r].entries()){
        const angle=a.subVectors(link[j],link[j-1]).angleTo(b.subVectors(link[j+1],link[j]))*180/PI
        if(speed===2.68){
          walkBend=max(walkBend,angle)
          if(deg===90||deg===270)sideBend=max(sideBend,angle)
        }
        // For every principal input track the contact from the actual
        // displacement rather than inferring a slide from the ankle.
        const t=(i+(s?0:48))%96
        if(deg%45===0&&t<(speed>4?28:48)){
          a.set(0,-.083,-.179).applyMatrix4(bones[j+1])
          a.x-=sin(deg*PI/180)*step*i/48
          a.z-=cos(deg*PI/180)*step*i/48
          a.y=0
          if(!t)planted[s].copy(a)
          maxSlip=max(maxSlip,planted[s].distanceTo(a))
        }
      }
    }
  }
  assert(knees>.19&&ankles>.24&&shin>.18,'Legs crossed')
  assert(sideBend<71&&walkBend<77&&maxSlip<1e-6,'Step outside the support envelope')
  // Check the pad under the focusing collar, independently of the view.
  let contact=0
  for(let i=0;i<position.count;i++)if(coating.getX(i)===16*n.finger+n.camera){
    if(position.getZ(i)<.022||position.getZ(i)>.037)continue
    const r=Math.hypot(position.getX(i),position.getY(i))
    assert(r>.0496,'Finger inside the barrel')
    if(r<.0505)contact++
  }
  assert(contact>=8,'Finger no longer touches the focusing ring')
  return {poses,knees,ankles,shin,squat,maxSlip,walkBend,sideBend,contact}
}

async function lobby(browser){
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const fault=errors(page)
  await page.addInitScript(()=>{
    window.joints=[]
    const p=WebGL2RenderingContext.prototype,put=p.uniformMatrix4fv
    p.uniformMatrix4fv=function(...args){
      if(args[2]?.length===13*16)window.joints.push(Array.from(args[2]))
      return put.apply(this,args)
    }
  })
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>!!window.poolQA&&document.body.dataset.ready==='1',null,{timeout:45000})
  async function take(name,ticks,keys={},q=null,tilt=false){
    const {record,actual}=await page.evaluate(async({name,ticks,keys,q,tilt})=>{
      const a=window.poolQA
      if(q){await a.place('H+2',q,{},5,1.58);await a.wait()}
      if(tilt)a.point({yaw:a.state().pose.yaw,pitch:-.675})
      window.joints.length=0
      await a.step(ticks,keys,true)
      const s=a.draw('clean')
      return {record:{name,ground:s.pose.y,pose:s.local,time:s.time,room:s.room,mirror:s.lastPlane,passes:s.passCount,programs:s.programs},
        actual:window.joints.splice(0)}
    },{name,ticks,keys,q,tilt})
    assert.deepEqual(fault,[])
    assert.equal(record.room,'front')
    assert.match(record.mirror,/mirror/)
    assert.equal(record.passes,1)
    assert(actual.length>=ticks,'Missing operator in '+name)
    shots.push(record)
    actual.forEach((m,i)=>{frames.push({m,ground:record.ground});labels.push([name,i])})
    if(args.includes('--images')&&['tx4','tx8','tx12','tilt0','close0'].includes(name)){
      for(const mode of ['clean','dv','clay']){
        const image=await page.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
        const file=dir+'/'+name+'-'+mode+'.png'
        if(image)writeFileSync(file,Buffer.from(image.split(',')[1],'base64'))
        else await page.screenshot({path:file})
      }
    }
    return record.pose
  }
  await take('close0',75,{forward:1},[1.75,1.58,13.26,1.75,1.58,15.43])
  await take('still',20)
  await take('sit',40,{crouch:true})
  const squat=await take('tilt0',10,{crouch:true},null,true)
  assert(Math.abs(squat.z-15.10190)<.002)
  await take('start',12,{},[-1.73,1.58,14.24,-1.73,1.42,15.42])
  for(let i=1;i<=12;i++){
    const p=await take('tx'+i,10,{right:1})
    if(i===4)assert(Math.abs(p.x+.10546)<.001)
    if(i===8)assert(Math.abs(p.x-1.68120)<.001)
  }
  await take('turn',39,{right:-1,forward:-.4,crouch:true})
  assert.equal(new Set(shots.map(s=>s.programs)).size,1)
  await page.close()
}

// Only the outside wall of the coat should remain clear. The inner cap
// is the intended opening where the trousers join, so select the loop
// strips and leave out the two end fans. Keep the real packed UV values.
function garments(){
  const pts=[],ink=[],tex=[],rows=[],table=new Map(),index=mesh.index.array
  for(const [slot,kind]of [[n.torso,n.jacket],[n.left+2,n.sleeve],[n.right+2,n.sleeve]]){
    const code=slot+16*kind,start=ink.length,strips=[]
    for(let i=0;i<position.count;i++)if(coating.getX(i)===code){
      table.set(i,ink.length)
      pts.push(position.getX(i),position.getY(i),position.getZ(i))
      ink.push(code)
      tex.push(uv.getX(i),uv.getY(i))
    }
    const first=index.findIndex(i=>coating.getX(i)===code),size=table.get(index[first+2])-start
    assert(size>8&&Number.isInteger((ink.length-start)/size))
    for(let j=0;j<(ink.length-start)/size-1;j++){
      const strip=[]
      for(let i=0;i<2*size;i++){
        const base=first+3*(j*2*size+i)
        strip.push([0,1,2].map(k=>table.get(index[base+k])))
      }
      strips.push(strip)
    }
    rows.push(strips)
  }
  const pads=ink.length
  for(let i=0;i<position.count;i++)if(coating.getX(i)>=n.sole*16){
    ink.push(coating.getX(i));tex.push(0,0)
    pts.push(position.getX(i),position.getY(i),position.getZ(i))
  }
  assert.equal(ink.length-pads,8)
  return {pts,ink,tex,rows,pads}
}


// Transform feedback measures the exact vertex program used by the
// mirror, including the shoulder-to-pelvis twist and pressure at the hem.
async function capture(page,g){
  const batch=96
  await page.evaluate(({src,pts,ink,tex,batch})=>{
    const gl=document.createElement('canvas').getContext('webgl2'),program=gl.createProgram()
    function compile(kind,s){
      const shader=gl.createShader(kind)
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+s)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
    }
    compile(gl.VERTEX_SHADER,'#define attribute in\n#define varying out\nuniform mat4 projectionMatrix,viewMatrix;in vec3 position,normal;in vec2 uv;\n'+src)
    compile(gl.FRAGMENT_SHADER,'out vec4 colour;void main(){colour=vec4(0.);}')
    gl.transformFeedbackVaryings(program,['pos'],gl.INTERLEAVED_ATTRIBS)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    function stream(name,size,data){
      const a=gl.getAttribLocation(program,name)
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
      gl.vertexAttribPointer(a,size,gl.FLOAT,false,0,0)
      gl.enableVertexAttribArray(a)
    }
    stream('position',3,pts);stream('uv',2,tex);stream('coating',1,ink)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,gl.createBuffer())
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,4*pts.length*batch,gl.DYNAMIC_READ)
    const m=gl.getUniformLocation(program,'bones'),ground=gl.getUniformLocation(program,'floorY')
    gl.enable(gl.RASTERIZER_DISCARD)
    window.capture=poses=>{
      gl.beginTransformFeedback(gl.POINTS)
      for(const frame of poses){
        gl.uniformMatrix4fv(m,false,frame.m)
        gl.uniform1f(ground,frame.ground)
        gl.drawArrays(gl.POINTS,0,ink.length)
      }
      gl.endTransformFeedback()
      const raw=new Uint8Array(4*pts.length*poses.length)
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,raw)
      const err=gl.getError();if(err)throw Error('OpenGL '+err)
      let s=''
      for(let i=0;i<raw.length;i+=8192)s+=String.fromCharCode(...raw.subarray(i,i+8192))
      return btoa(s)
    }
  },{src:suit.coat.material.vertexShader,pts:g.pts,ink:g.ink,tex:g.tex,batch})
  const check=surface(g)
  for(let j=0;j<frames.length;j+=batch){
    const block=frames.slice(j,j+batch)
    const raw=Buffer.from(await page.evaluate(block=>window.capture(block),block),'base64')
    const points=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
    assert(points.every(Number.isFinite)&&points.some(t=>t>.7))
    for(let i=0;i<block.length;i++)check(points,i*g.pts.length,j+i)
  }
}

function surface({ink,pts,rows,pads}){
  const v=ink.map(()=>new Vector3())
  const bands=rows.map(r=>r.map(faces=>({box:new Box3(),faces:faces.map(face=>({box:new Box3(),tri:face.map(i=>v[i])}))})))
  const [jacket,...legs]=bands
  const ray=new Ray(),hit=new Vector3()
  function crosses(a,b){
    for(let i=0;i<3;i++){
      ray.origin.copy(a[i])
      ray.direction.subVectors(a[(i+1)%3],a[i])
      if(ray.intersectTriangle(...b,false,hit)&&hit.distanceToSquared(a[i])<=ray.direction.lengthSq()+1e-10)return true
    }
    return false
  }
  return (points,start,frame)=>{
    for(let i=0;i<v.length;i++)v[i].fromArray(points,start+i*3)
    const {m,ground}=frames[frame]
    for(let i=pads;i<v.length;i++){
      const q=(ink[i]%16)*16
      for(const [axis,coord]of [[0,v[i].x],[2,v[i].z]]){
        const j=q+axis
        const actual=m[j]*pts[3*i]+m[j+4]*pts[3*i+1]+m[j+8]*pts[3*i+2]+m[j+12]
        assert(Math.abs(actual-coord)<1e-5,'Contact detached from the rolling sole')
      }
      assert(Math.abs(v[i].y-ground-.0024)<1e-5,'Contact lifted with the shoe')
    }
    for(const group of bands)for(const band of group){
      band.box.makeEmpty()
      for(const f of band.faces)band.box.union(f.box.setFromPoints(f.tri))
    }
    for(const leg of legs)for(const a of jacket)for(const b of leg){
      if(!a.box.intersectsBox(b.box))continue
      for(const x of a.faces)if(x.box.intersectsBox(b.box))for(const y of b.faces){
        if(x.box.intersectsBox(y.box)&&(crosses(x.tri,y.tri)||crosses(y.tri,x.tri)))
          throw Error('Cloth collision at '+labels[frame]+' near '+hit.toArray())
      }
    }
  }
}

const gait=poseRange(),synthetic=frames.length
console.log(gait,synthetic)
const browser=await launch()
try{
  await lobby(browser)
  const page=await browser.newPage({offline:true})
  await capture(page,garments())
  const report={low,gait,synthetic,submitted:frames.length-synthetic,shots}
  writeFileSync(dir+'/checks.json',JSON.stringify(report,null,2))
  console.log('jacket, trousers and contact planes clear on',frames.length,'poses including',report.submitted,'mirror draws')
}finally{await browser.close()}
