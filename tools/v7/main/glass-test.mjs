// Actual pixels behind the two fixed lights, not a test of the flag alone.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
const output='checks/v7/looking-glass'
mkdirSync(output,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa')
  await page.waitForFunction(()=>window.poolQA,null,{timeout:30000})
  const snapshots=[]
  async function shoot(label,mode='clean'){
    const img=await page.evaluate(v=>{
      const api=window.poolQA
      api.draw(v);return v==='dv'?null:api.image()
    },mode)
    const path=output+'/'+label+'-'+mode+'.png'
    if(img)writeFileSync(path,Buffer.from(img.split(',')[1],'base64'))
    else await page.screenshot({path})
    return img
  }
  const look=async(floor,q,flags={})=>page.evaluate(async({floor,q,flags})=>{
    const api=window.poolQA
    await api.place(floor,q.slice(0,6),flags,4,q[1]-(q[6]||0));await api.wait()
    return api.draw('clean')
  },{floor,q,flags})
  for(const name of ['transom','reversal']){
    const high=name==='transom',q=groups['H+2'][name]
    const start=await look('H+2',q,high?{}:{ledger:1})
    assert.equal(start.passCount,1)
    assert.equal(start.motion.backwards,0)
    const t=await page.evaluate(async high=>{
      const a=window.poolQA,rows=[]
      for(let i=0;i<7;i++){
        const z=await a.step(24,{zoom:high?3.8:1.43})
        rows.push([z.motion.backwards,z.flags.cartAt])
      }
      return {save:a.save(),rows,view:a.draw('clean').passCount}
    },high)
    assert(t.rows.every((v,i)=>v[1]>0&&v[0]>0&&v[0]<1&&(!i||t.rows[i-1][0]<v[0])))
    assert.equal(t.view,1)
    await shoot(name+'-zoom')
    await shoot(name+'-zoom','dv')
    await page.evaluate(s=>window.poolQA.load(s),t.save)
    const witness=await shoot(name+'-moving')
    const next=await page.evaluate(async()=>{
      const a=window.poolQA
      await a.step(214)
      const seen=a.draw('clean')
      await a.step(1,{dx:Math.PI})
      const empty=a.draw('clean')
      await a.step(15)
      return {seen:seen.motion.backwards,empty:empty.motion.backwards,pass:empty.passCount,also:a.draw('clean').reflections-empty.reflections}
    })
    assert.equal(next.seen,1)
    assert.equal(next.empty,0)
    assert.equal(next.pass,0)
    assert.equal(next.also,0)
    const clean=structuredClone(t.save);clean.flags.cartAt=0
    await page.evaluate(s=>window.poolQA.load(s),clean)
    const dry=await shoot(name+'-empty')
    const difference=await page.evaluate(async pair=>{
      const data=await Promise.all(pair.map(async url=>{
        const img=await createImageBitmap(await (await fetch(url)).blob())
        const canvas=new OffscreenCanvas(img.width,img.height),g=canvas.getContext('2d')
        g.drawImage(img,0,0)
        return g.getImageData(0,0,img.width,img.height).data
      }))
      const [a,b]=data
      let n=0,l=1152,t=864,r=0,z=0
      for(let i=0;i<a.length;i+=4){
        const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
        if(d<19)continue
        const x=(i/4)%1152,y=Math.floor(i/4608)
        n++;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);z=Math.max(z,y)
      }
      return {n,l,t,r,z}
    },[witness,dry])
    console.log(name,difference)
    assert(difference.n>(high?115:640),'moving wagon missing from image')
    assert(difference.z<(high?488:575),'the wagon must not leak onto the floor facing the camera')
    snapshots.push({name,difference})
  }
  for(const [id,pass] of [['desk',0],['stamp',1],['return',0],['sink',0]]){
    const s=await look('L0',groups.L0[id]);assert.equal(s.passCount,pass)
  }
  assert.deepEqual(faults,[])
  writeFileSync(output+'/measure.json',JSON.stringify(snapshots,null,2))
  console.log('PASS · two optical paths · no direct-view cart · dormant reflection after turning · counter glass')
}finally{await browser.close()}
