// Exercise file:// as shipped. No network, game server or GL required.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import { executablePath } from './browser.mjs'

const root=process.env.REVIEW_DIR??'dist/v7-m1-review'
const url=pathToFileURL(root+'/index.html').href
const temp='bake/tmp/v7-mall'
mkdirSync(temp,{recursive:true})
const browser=await chromium.launch({executablePath,args:['--disable-gpu']})
const errors=[]
try {
  for(const [width,height] of [[1410,942],[1024,702],[390,844],[800,480],[320,600]]) {
    const page=await browser.newPage({viewport:{width,height},offline:true})
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(url)
    await page.waitForSelector('#name:not(:empty)')
    const rect=await page.locator('#frame').boundingBox()
    assert(rect.width>width*.31 && Math.abs(rect.width-rect.height*4/3)<.2)
    const [w,h]=await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
    assert(w<=width && (width<901||h<=height+4),'overflow at '+width)
    if(width===1410 || width===390)await page.screenshot({path:temp+'/review-'+width+'.jpg',quality:92})
    await page.locator('[data-mode=split]').click()
    await page.mouse.click(rect.x+.31*rect.width,rect.y+.5*rect.height)
    assert(Math.abs(+(await page.locator('.slider').inputValue())-31)<2)
    await page.locator('#next').click()
    assert(page.url().endsWith('/split'))
    await page.keyboard.press('2')
    assert(page.url().endsWith('/clean'))
    assert.match(await page.locator('#play').getAttribute('href'),/scene=reveal&view=clean/)
    await page.keyboard.press('3')
    assert(page.url().endsWith('/clay'))
    await page.goto(url+'#redial/clean')
    await page.waitForFunction(()=>document.querySelector('#frame').src.endsWith('redial-clean.jpg'))
    assert(await page.locator('#play').isHidden())
    if(await page.locator('select').isVisible())await page.selectOption('select','0')
    else await page.locator('.row').first().click()
    assert(page.url().endsWith('#court/clean'))
    for(const entry of ['night','ramp']){
      const link=await page.locator('footer a[href$="='+entry+'"]').getAttribute('href')
      assert.equal(link,'../POOL-03-V7-M1.html?entry='+entry)
    }
    console.log('Review',width,height,'OK')
    if(width===1410) {
      // Decode all files directly. Rapid hash navigation at image decode
      // speed can trigger the browser's same-document navigation limit.
      const count=await page.evaluate(async()=>{
        let n=0
        for(const s of shots)for(const file of Object.values(s.files)) {
          const img=new Image()
          img.src=file
          await img.decode()
          if(img.naturalWidth!==1280||img.naturalHeight!==960)throw Error(file)
          n++
        }
        return n
      })
      assert.equal(count,3*await page.locator('option').count())
      console.log(count,'images decoded at 1280 × 960')
      if(process.argv.includes('--film')) {
        assert(await page.locator('#clip').isVisible())
        const movie=await page.evaluate(async()=>{
          const el=document.createElement('video')
          el.muted=true
          el.src=document.querySelector('#clip').href
          const ready=event=>new Promise((resolve,reject)=>{
            el.addEventListener(event,resolve,{once:true})
            el.onerror=()=>reject(Error(el.error.message))
          })
          await ready('loadeddata')
          const sought=ready('seeked')
          el.currentTime=24
          await sought
          return [el.videoWidth,el.videoHeight,el.currentTime]
        })
        assert.deepEqual(movie,[1280,960,24])
        console.log('Local movie decodes and seeks to the encounter')
      }
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
