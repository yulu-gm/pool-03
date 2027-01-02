// Exercise both sides of H, including the moving cabin between the two
// static walk surfaces. Test what the player sees, not only car height.
import {launch,local,errors} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2),low=args.includes('--low'),images=args.includes('--images')
const label=args.find(a=>a.startsWith('--out='))?.slice(6)||('car'+(low?'-low':''))
assert(/^[\w-]+$/.test(label))
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const width=images?1152:640
  const p=await browser.newPage({viewport:{width,height:width*.75},offline:true})
  const issues=errors(p)
  await p.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  const rows=[]
  for(const up of [false,true]){
    const q=up?[-17.73,1.58,1.2375,-20.5,1.424,1.2375]:[1.75,1.58,17.63,1.75,1.424,21]
    const tag=up?'up':'down'
    const from=await p.evaluate(async([q,up])=>{
      const a=window.poolQA
      await a.place(up?'00':'H+2',q,{mirror:1,liftDown:+up},4,1.58)
      await a.wait()
      await a.step(2)
      const s=await a.step(1,{use:true})
      await a.wait()
      return s
    },[q,up])
    assert(from.ride&&from.tag==='H'&&from.active.includes('lift'))
    let now=0
    const travel=[0,57,69,75,86,99,114,144,180,198,216,264,276,300,316,336,348,372,398,426,450,461,488,507,520,530,547,571,592,618]
    for(const frame of travel){
      const alpha=frame<142||frame>507?0:(frame-300)*Math.PI/96
      const beta=Math.abs(alpha)>.1?1.19*Math.sin(alpha*1.2):0
      const result=await p.evaluate(async([n,yaw,pitch])=>{
        const a=window.poolQA
        await a.step(n)
        a.point({yaw,pitch});await a.step(1)
        const gl=document.querySelector('#screen').getContext('webgl2')
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
        function grab(cull){
          a.culling(cull)
          const s=a.draw('clean'),rgba=new Uint8Array(w*h*4)
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
          return {s,rgba}
        }
        const ref=grab(false),{s,rgba}=grab(true)
        const {dark,ev,patch}=inspectLight({timber:[102,280,185,502],door:[335,271,394,452]})
        let mismatch=0,peak=0,x0=w,x1=0,y0=h,y1=0
        const fringe=[]
        for(let i=0;i<rgba.length;i+=4){
          const d=Math.max(Math.abs(ref.rgba[i]-rgba[i]),Math.abs(ref.rgba[i+1]-rgba[i+1]),Math.abs(ref.rgba[i+2]-rgba[i+2]))
          peak=Math.max(d,peak)
          if(d>2){
            mismatch++;if(fringe.length<16)fringe.push(i)
            const x=(i>>2)%w,y=h-1-Math.floor(i/(4*w))
            x0=Math.min(x0,x);y0=Math.min(y0,y)
            x1=Math.max(x1,x);y1=Math.max(y1,y)
          }
        }
        // Metal multisample resolves occasionally differ at an edge even
        // with no layer culled. Verify both orders AND the original control
        // on each outlier pixel. Keep the first errors for diagnostics.
        let transient=0
        if(s.samples>1&&mismatch&&mismatch<=16){
          const x=grab(true).rgba,y=grab(false).rgba,u=grab(false).rgba,v=grab(true).rgba
          const delta=(a,b,i)=>Math.max(...[0,1,2].map(k=>Math.abs(a[i+k]-b[i+k])))
          const agree=(a,b)=>{
            for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1)return false
            return true
          }
          if(agree(x,y)&&agree(u,v))for(const i of fringe){
            if(Math.max(delta(x,rgba,i),delta(y,ref.rgba,i))>=delta(ref.rgba,rgba,i)-1)transient++
          }
        }
        return {mismatch,transient,peak,timber:patch.timber.mid,door:patch.door.mid,bounds:mismatch?[x0,y0,x1,y1]:[],dark,ev,tag:s.tag,room:s.room,culled:s.culled,ride:s.ride,floor:s.floor,
          y:s.pose.y,localY:s.local.y,top:s.motion.liftTop,bottom:s.motion.liftBottom,travel:s.motion.liftTravel,
          save:a.save()!==null,calls:s.gpu.calls,triangles:s.gpu.triangles}
      },[Math.max(0,frame-now-1),from.pose.yaw+alpha,from.pose.pitch+beta])
      now=Math.max(1,frame)
      if(images&&[57,114,264,300,336,507,530,571,618].includes(frame)){
        for(const mode of ['clean','clay','dv']){
          const path=dir+'/'+tag+frame+'-'+mode+'.png'
          const url=await p.evaluate(mode=>{poolQA.draw(mode);return mode==='dv'?null:poolQA.image()},mode)
          if(url)writeFileSync(path,Buffer.from(url.split(',')[1],'base64'))
          else await p.screenshot({path})
        }
      }
      rows.push({tagName:tag,frame,...result})
      const datum=result.floor==='H+2'?8.85:-16.2
      assert(Math.abs(result.localY+datum-result.y)<1e-6,tag+' stale local height at frame '+frame+' '+(result.localY+datum-result.y)+' m')
      if(frame===300)console.log(tag,result.tag,result.culled,result.y,result.mismatch,result.dark)
    }
    // Compare the same grain under the same travelling ceiling banks
    // at the start, centre and end of travel. Screens on the landing do
    // not supply the specular field inside the sealed cabin.
    const mid=rows.filter(r=>r.tagName===tag&&[114,300,520].includes(r.frame))
    for(const k of ['timber','door']){
      const v=mid.map(r=>r[k])
      assert(Math.min(...v)>.003&&Math.max(...v)<Math.min(...v)*1.045+.002,k+' drift '+v)
    }
    const last=rows.at(-1)
    assert(!last.ride&&last.floor===(up?'H+2':'00')&&last.save)
    assert(last[up?'top':'bottom']>.99)
  }
  writeFileSync(dir+'/passages.json',JSON.stringify(rows,null,2))
  const bad=rows.filter(x=>x.tag!=='H'||x.culled.includes('lift')||x.dark>.12||x.mismatch>x.transient)
  console.log('Cabin frames',rows.length,'bad',bad.length,'transient pixels',rows.reduce((a,b)=>a+b.transient,0),'max delta',Math.max(...rows.map(x=>x.peak)))
  assert(!bad.length,'missing or incorrect cabin at '+bad.slice(0,6).map(x=>x.tagName+x.frame))
  for(const x of rows){
    assert(Math.abs(8.85-x.travel*25.05-x.y)<.012)
    if(x.ride)assert(!x.save)
    if(x.frame>75&&x.frame<520)assert(x.top<.001&&x.bottom<.001)
  }
  assert.deepEqual(issues,[])
}finally{await browser.close()}
