// Drive the delivered file over file:// with the network disabled.
import {launch,local,errors} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=process.argv[2]||'checks/v7/book/index.html',all=process.argv.includes('--all')
const dir='checks/v7/album'
mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1440,height:987},offline:true})
  const failed=errors(page),requests=[]
  page.on('request',r=>{if(!r.url().startsWith('file:'))requests.push(r.url())})
  page.setDefaultTimeout(7500)
  const wait=(id,mode)=>page.waitForFunction(([id,m])=>{
    const c=document.getElementById('canvas')
    return c.dataset.shot===id&&c.dataset.mode===m&&!c.hasAttribute('aria-busy')&&[...c.children].every(img=>img.complete&&img.naturalWidth)
  },[id,mode])
  const shot=async name=>{
    await page.evaluate(async()=>{await Promise.all(Array.from(document.images).map(i=>i.decode()))})
    await page.screenshot({path:dir+'/'+name+'.png'})
    const r=await page.locator('#frame').boundingBox()
    assert(Math.abs(r.width/r.height-4/3)<.001)
    assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth||document.body.scrollHeight>innerHeight),false)
  }
  await page.goto(local(src))
  await wait('startup','dv')
  await shot('landing')
  assert(await page.locator('#strip .thumb').count()>=9)
  await page.keyboard.press('ArrowRight')
  await wait('desk','dv')
  await page.keyboard.press('3')
  await wait('desk','clay')
  await page.locator('#sect-L0').getByText('东侧长廊').click()
  await wait('east','clay')
  await page.goto(local(src)+'#dawn03/wipe')
  await wait('dawn03','wipe')
  const frame=await page.locator('#frame').boundingBox()
  await page.mouse.click(frame.x+frame.width*.28,frame.y+frame.height*.32)
  assert(Math.abs(Number(await page.locator('#bar').inputValue())-28)<2)
  await shot('split')
  await page.locator('#info').click()
  await shot('info')
  assert.match(await page.locator('#readout').innerText(),/1\.00×/)
  await page.locator('#exit').click()
  await page.goto(local(src)+'#line041/clean')
  await wait('line041','clean')
  await page.locator('#info').click()
  assert.match(await page.locator('#readout').innerText(),/2\.69×/)
  await page.locator('#exit').click()
  await page.goto(local(src)+'#dawn03/wipe')
  await wait('dawn03','wipe')
  await page.locator('#full').click();await shot('full');await page.locator('#leave').click()
  await page.setViewportSize({width:393,height:852})
  await page.locator('#jump').selectOption('guest')
  await page.locator('[data-mode="clean"]').click()
  await wait('guest501','clean')
  await shot('narrow')
  assert(await page.locator('#strip .thumb').count()>=3)
  await page.setViewportSize({width:844,height:390})
  await shot('phone')
  await page.setViewportSize({width:1120,height:690})
  await page.locator('header').getByText('光照对照').click()
  await wait('guest501','light')
  await shot('compact')
  const visible=await page.evaluate(()=>({count:document.querySelectorAll('.room').length,size:document.querySelector('output').textContent}))
  assert.equal(visible.count,50)
  if(all){
    const result=await page.evaluate(async()=>{
      let n=0
      for(const s of book.shots){
        const loads=['dv','clean','clay'].map(async m=>{
          const image=new Image()
          image.src='images/'+s.id+'-'+m+'.png'
          await image.decode()
          if(image.naturalWidth!==book.capture.width||image.naturalHeight!==book.capture.height)throw Error('size '+s.id)
        })
        await Promise.all(loads)
        n+=3
      }
      return n
    })
    console.log('Decoded',result,'PNGs')
  }
  console.log('Offline navigation, five modes, split at 28%, full view and 4 viewport sizes',visible)
  assert.deepEqual([...failed,...requests],[])
}finally{await browser.close()}
