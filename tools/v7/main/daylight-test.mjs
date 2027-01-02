// The human can interrupt the direct component, never the fill or a room
// without a visible sun. Exercise both fixed poses and a moving silhouette.
import {launch,errors,local} from '../browser.mjs'
import {installMeter} from './linear.mjs'
import {groups} from '../cameras.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const low=process.argv.includes('--low')
const dir='checks/v7/solar'+(low?'-low':'')
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:896,height:672},offline:true})
  const issues=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:34000})
  await page.evaluate(installMeter)
  const results=[]
  for(const [floor,id,direct] of [
    ['L0','desk',false],['B−2','pipe',false],['P−1','westBeam',true],['P−1','onDeck',true],
    ['P−1','dive',false],['N+1','blindShadow',true],['H+2','sunCourt',true],
    ['H+2','guest501',false],['00','camera',false],['00','moonShadow',true]
  ]){
    const q=id==='moonShadow'?[1.121,1.58,-3.301,-1.091,1.28,-2.53]:groups[floor][id]
    const {off,on,...r}=await page.evaluate(async ([floor,q,photos])=>{
      const a=window.poolQA
      await a.place(floor,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0))
      await a.wait()
      const c=document.getElementById('screen'),gl=c.getContext('webgl2')
      const w=c.width,h=c.height
      const sample=(enabled,hold=false)=>{
        a.sunlight(enabled)
        const s=a.draw('clean',true,true,hold),p=new Uint8Array(w*h*4)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
        let field
        const meter=inspectLight({},false,data=>{field=data})
        return {s,p,field,ev:meter.ev,image:photos?a.image():null}
      }
      // A large shadow can change the exposure of the whole room. Match
      // the automatic reading for the display pair, and independently
      // check the light falling on the sensor before the camera responds.
      const old=sample(false),current=sample(true,true)
      let additions=0,peakRise=0
      for(let i=1;i<old.field.length;i+=4){
        const rise=current.field[i]-old.field[i]
        peakRise=Math.max(rise,peakRise)
        additions+=+(rise>.0005)
      }
      let area=0,minimum=255,peak=0,brighter=0,changed=0
      for(let i=1;i<old.p.length;i+=4){
        const d=old.p[i]-current.p[i]
        if(d>12){area++;minimum=Math.min(minimum,current.p[i]);peak=Math.max(peak,d)}
        if(d< -5)brighter++
      }
      if(current.s.solar){
        a.step(8,{right:1})
        const moved=sample(true)
        for(let i=1;i<current.p.length;i+=4)if(Math.abs(moved.p[i]-current.p[i])>10)changed++
      }
      return {w,h,area,minimum,peak,brighter,changed,additions,peakRise,ev:old.ev,locked:current.ev,off:old.image,on:current.image,
        direction:current.s.solar,extra:current.s.sunFrames-old.s.sunFrames}
    },[floor,q,process.argv.includes('--images')&&direct])
    results.push({floor,id,...r})
    if(on)for(const [name,png] of [['on',on],['off',off]])writeFileSync(dir+'/'+id+'-'+name+'.png',Buffer.from(png.split(',')[1],'base64'))
    const n=r.w*r.h
    console.log(id,r.direction,r.area,'pixels, peak',r.peak,'minimum',r.minimum,'rises',r.brighter,r.additions,r.peakRise,r.ev,r.locked)
    assert.equal(r.ev,r.locked)
    assert(r.additions<.0002*n)
    if(direct){
      assert(r.direction&&r.extra===1)
      assert(r.area>.002*n&&r.area<.62*n&&r.minimum>2)
      assert(r.changed>.002*n)
      assert(r.brighter<.0002*n)
    }else{
      assert.equal(r.direction,0)
      assert.equal(r.extra,0)
      assert.equal(r.area,0)
    }
  }
  assert.deepEqual(issues,[])
  writeFileSync(dir+'/measure.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
