// Exercise file:// as shipped. No network, game server or GL required.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync,readFileSync } from 'node:fs'
import { executablePath } from './browser.mjs'
import { verifyLicenses,verifyReview,verifyWindows } from './review.mjs'
import { checkMovieSound } from './mall/check-movie-sound.mjs'
import { checkMovieTiming } from './mall/check-movie-timing.mjs'
import { checkApproaches } from './mall/approaches.mjs'

const root=process.env.REVIEW_DIR??'dist/v7-m2-review'
const game='../POOL-03-V7-M2.html'
const read=file=>readFileSync(root+'/'+file)
const html=read(game)
verifyLicenses(html,read('../POOL-03-V7-LICENSES.txt'))
const expected=verifyReview(html,read,process.argv.includes('--film'))
if(expected.film)checkMovieTiming(read('walkthrough.mp4'),expected.film.duration)
if(process.argv.includes('--approaches'))console.table(checkApproaches(read,expected.build))
if(process.argv.includes('--windows')){
  const report=verifyWindows(read('windows.json'),expected.build)
  console.log('Windows',report.edge,report.benchmarks.length,'sweeps of',report.frames,'frames')
}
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
    assert((await page.locator('#edition').textContent()).endsWith('构建 '+expected.build.sha256.slice(0,8).toUpperCase()))
    assert((await page.locator('#edition').getAttribute('title')).endsWith(expected.build.sha256))
    assert.equal(await page.locator('a.enter').getAttribute('href'),game)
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
    assert.equal(await page.locator('#frame').getAttribute('src'),'foyer-tape.jpg')
    assert.equal(await page.locator('#second').getAttribute('src'),'foyer-clean.jpg')
    await page.keyboard.press('2')
    assert(page.url().endsWith('/clean'))
    assert.equal(await page.locator('#play').getAttribute('href'),game+'?scene=foyer&view=clean')
    assert.equal(await page.locator('#original').getAttribute('href'),'foyer-clean.jpg')
    await page.keyboard.press('3')
    assert(page.url().endsWith('/clay'))
    await page.goto(url+'#first-65/clean')
    await page.locator('[data-mode=pair]').click()
    assert(page.url().endsWith('#first-65/pair'))
    assert.equal(await page.locator('#frame').getAttribute('src'),'first-65-clean.jpg')
    assert.equal(await page.locator('#second').getAttribute('src'),'again-65-clean.jpg')
    assert.equal(await page.locator('.label.right').textContent(),'重放')
    assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'pair overflow '+width)
    assert.equal(await page.locator('#repeat').getAttribute('href'),'again-65-clean.jpg')
    await page.locator('#next').click()
    assert(page.url().endsWith('#reach/pair'))
    await page.keyboard.press('ArrowLeft')
    assert(page.url().endsWith('#first-65/pair'))
    await page.goto(url+'#again-65/pair')
    await page.waitForFunction(()=>document.querySelector('[aria-current=true]')?.textContent.includes('重放 · 第 65 帧'))
    await page.locator('#prev').click()
    assert(page.url().endsWith('#again-59/pair'))
    const slider=page.locator('.slider')
    const position=+(await slider.inputValue())
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    assert(page.url().endsWith('#again-59/pair'))
    assert(+(await slider.inputValue())>position)
    await page.keyboard.press('2')
    assert(page.url().endsWith('#again-59/clean'))
    assert(await page.locator('#repeat').isHidden())
    assert.equal(await page.locator('#frame').getAttribute('src'),'again-59-clean.jpg')
    await page.goto(url+'#redial/clean')
    await page.waitForFunction(()=>document.querySelector('#frame').src.endsWith('redial-clean.jpg'))
    assert(await page.locator('#play').isHidden())
    assert(await page.locator('[data-mode=pair]').isHidden())
    if(await page.locator('select').isVisible())await page.selectOption('select','0')
    else await page.locator('.row').first().click()
    assert(page.url().endsWith('#marquee/clean'))
    for(const entry of ['balcony','cinema','night','ramp']){
      const link=page.locator('footer a[href$="='+entry+'"]')
      assert.equal(await link.getAttribute('href'),game+'?entry='+entry)
      assert(await link.isVisible(),entry+' link is hidden at '+width)
      if(width===800){
        const area=await link.boundingBox()
        assert(area.y+area.height<=height,'landscape link clipped')
      }
    }
    console.log('Review',width,height,'OK')
    if(width===1410) {
      const indexed=await page.evaluate(()=>({build,shots,clip}))
      assert.deepEqual(indexed.build,expected.build,'Gallery header belongs to another build')
      assert.deepEqual(indexed.shots,expected.shots,'Gallery index differs from the captured shots')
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
      if(expected.film) {
        assert.equal(indexed.clip,Math.round(expected.film.duration))
        assert.equal(await page.locator('#clip').getAttribute('href'),'walkthrough.mp4')
        assert(await page.locator('#clip').isVisible())
        const movie=await page.evaluate(async()=>{
          const el=document.createElement('video')
          el.muted=true
          el.src=document.querySelector('#clip').href
          const ready=event=>new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error('Movie timed out at '+event+' '+el.currentTime)),30000)
            el.addEventListener(event,()=>{clearTimeout(timer);resolve()},{once:true})
            el.onerror=()=>{clearTimeout(timer);reject(Error(el.error.message))}
          })
          await ready('loadeddata')
          const times=[]
          for(const position of [24,43.8,60.4,73]){
            const sought=ready('seeked')
            el.currentTime=position
            await sought
            times.push(el.currentTime)
          }
          return {frames:[el.videoWidth,el.videoHeight,...times],duration:el.duration}
        })
        assert.deepEqual(movie.frames,[1280,960,24,43.8,60.4,73])
        assert(Math.abs(movie.duration-expected.film.duration)<.5,'Video timeline changed '+movie.duration)
        console.log('Movie seeks to admission, third bell, pursuit and escape')
        await checkMovieSound(page,root+'/walkthrough.mp4',expected.film)
      }
    }
    if(expected.film){
      assert.equal(await page.locator('#route').getAttribute('href'),'route.html')
      await page.locator('#route').click()
      await page.waitForSelector('#chapters button[aria-current=true]')
      assert.equal(await page.locator('footer a[href$="=balcony"]').getAttribute('href'),game+'?entry=balcony')
      assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'Route overflow '+width)
      const trace=await page.evaluate(()=>({plan,trackLog,rooms,transitions,bells,duration,dist,closest,sha256}))
      for(const [k,value] of Object.entries(trace))assert.deepEqual(value,expected.film[k],k)
      const links=await page.locator('.links a').evaluateAll(a=>a.map(el=>el.getAttribute('href')))
      assert.deepEqual(links,trace.plan.cover.map(h=>'index.html#'+h.id+'/clean'))
      for(const h of trace.plan.cover)assert(expected.shots.some(s=>s.id===h.id))
      const button=page.locator('#detail')
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'),'true')
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'),'false')
      const list=page.locator('#chapters button')
      assert.equal(await list.count(),8)
      if(width===1410||width===390){
        // Compare each chapter to the movie clock and to a live room
        // observation, independent of the chapter labels.
        const ids=['promenade','boxOffice','lightTrap','film','film','film','filmExit','eastLink']
        for(let i=0;i<ids.length;i++){
          await list.nth(i).click()
          await page.waitForFunction(n=>{
            const player=document.querySelector('video')
            return !player.seeking && player.readyState>=2 &&
              document.querySelectorAll('#chapters button')[n].getAttribute('aria-current')==='true'
          },i)
          const seconds=await page.locator('video').evaluate(v=>v.currentTime)
          const mark=trace.trackLog.findLast(row=>row[0]<=seconds)
          const at=i===4?trace.bells[2]:i===5?trace.transitions.find(r=>r[1]==='hunt')[0]:
            trace.rooms.find(r=>r[1]===ids[i])[0]
          assert(Math.abs(mark[1]-at)<.18,'Chapter offset '+i)
          const title=trace.plan.rooms.find(r=>r.id===ids[i]).title
          assert((await page.locator('#place').textContent()).startsWith(title))
          if(i===5)await page.screenshot({path:temp+'/route-'+width+'.jpg',quality:93,fullPage:true})
        }
        // Also test continuous playback. A seek-only map can have every
        // chapter right and still freeze while the operator is moving.
        await list.nth(1).click()
        await page.waitForFunction(()=>!document.querySelector('video').seeking &&
          document.querySelectorAll('#chapters button')[1].getAttribute('aria-current')==='true')
        const from=await page.locator('video').evaluate(async v=>{
          const start=v.currentTime
          v.muted=true
          await v.play()
          return start
        })
        await page.waitForFunction(t=>document.querySelector('video').currentTime>t+.75,from)
        const now=await page.locator('video').evaluate(v=>{v.pause();return v.currentTime})
        const metres=t=>trace.trackLog.findLast(r=>r[0]<=t)[5]
        assert(metres(now)>metres(from)+.7)
        await page.waitForFunction(m=>parseFloat(document.querySelector('#range').textContent)===m,
          +metres(now).toFixed(1),{timeout:5000})
      }
      console.log('Route',width,height,'OK')
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
