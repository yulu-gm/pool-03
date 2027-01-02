// Run from the repository root after build:v7. This is the normal offline
// entry. No QA API, synthetic pointer events or frame stepping are used.
// The floor checks start from isolated saves. See choices-test and pilot for
// the end-to-end routes from a fresh game.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {groups} from '../cameras.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const {frame,saveKey,hides}=await modules(`
  export * from './src/v7/shared/world'
  export * from './src/v7/shared/registry'`)
const args=process.argv.slice(2),selected=args.filter(v=>!v.startsWith('--'))
const dir='checks/v7/controls',results=[]
mkdirSync(dir,{recursive:true})
const browser=await launch()
function savedAt(floor,q,flags={}){
  const [x,y,z,tx,ty,tz,level=0]=q
  const pose=frame(floor).pose({x,y:level,z,yaw:Math.atan2(x-tx,z-tz),pitch:Math.atan2(ty-y,Math.hypot(tx-x,tz-z))})
  return {version:7,floor,pose,flags,elapsed:80,visited:[]}
}
function poseDelta(a,b){
  return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
}
async function exercise(name,width,height,touch,run,fixture){
  if(selected.length&&!selected.includes(name))return
  const page=await browser.newPage({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch&&width<800?2:1})
  const log=errors(page),requests=[],metrics={name,width,height,touch}
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  page.setDefaultTimeout(6500)
  const on=id=>page.locator('#'+id).isVisible()
  const wait=id=>page.locator('#'+id).waitFor({state:'visible'})
  const label=id=>page.locator('#'+id).innerText()
  const tap=id=>page.locator('#'+id)[touch?'tap':'click']()
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey)
  const shot=async tag=>{if(args.includes('--images'))await page.screenshot({path:dir+'/'+name+'-'+tag+'.png'})}
  const check=async tag=>{
    await shot(tag)
    const faults=await page.evaluate(()=>{
      const faults=[]
      const rect=e=>e.getBoundingClientRect()
      const visible=e=>rect(e).width>0&&rect(e).height>0
      const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
      const ui=document.querySelectorAll('#osd>div,#talk,#hint')
      for(const el of document.querySelectorAll('#pad button,#ring,#menu nav button,#close')){
        if(!visible(el))continue
        const box=rect(el),top=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2)
        if(box.left<0||box.right>innerWidth+.5||box.top<0||box.bottom>innerHeight+.5||!el.contains(top))faults.push('unreachable '+el.id)
        if(matchMedia('(pointer:coarse)').matches&&(box.height<43.99||box.width<43.99))faults.push('small target '+el.id)
        for(const mark of ui)if(visible(mark)&&overlaps(box,rect(mark)))faults.push(el.id+' covers '+mark.id)
      }
      const fit=document.querySelector('#finder')
      if(Math.abs(rect(fit).width*3-rect(fit).height*4)>.6)faults.push('not 4:3')
      for(const e of [document.querySelector('#title'),...ui]){
        if(!visible(e))continue
        const r=rect(e),v=rect(fit)
        if(r.left<v.left-1||r.top<v.top-1||r.right>v.right+1||r.bottom>v.bottom+1)faults.push('clipped '+e.id)
      }
      const title=document.querySelector('#title'),head=document.querySelector('#menu header')
      if(visible(title)&&overlaps(rect(title),rect(head)))faults.push('title collides with header')
      for(const el of ui)for(const other of ui)if(el!==other&&visible(el)&&visible(other)&&overlaps(rect(el),rect(other)))faults.push(el.id+' covers '+other.id)
      if(matchMedia('(pointer:coarse)').matches){
        for(const node of document.querySelectorAll('#intro,#objective,#hint,#talk'))if(visible(node)&&/WASD|^E  |按住 E |按 R |R 试铃|按空格|按 C 下潜/.test(node.innerText))faults.push('keyboard hint '+node.innerText)
      }
      return faults
    })
    assert.deepEqual(faults,[],name+' '+tag+': '+faults.join(' / '))
  }
  const cdp=touch?await page.context().newCDPSession(page):null
  const fingers=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y],id)=>({x,y,id:id+1,radiusX:4,radiusY:4}))})
  const center=async id=>{
    const b=await page.locator('#'+id).boundingBox()
    assert(b,'No touch target '+id)
    return [b.x+b.width/2,b.y+b.height/2]
  }
  const down=async id=>fingers('Start',await center(id))
  const up=()=>fingers('End')
  const ready=()=>page.waitForSelector('body[data-ready="1"]',{timeout:40000})
  const frames=async n=>page.evaluate(n=>new Promise(r=>{function tick(){if(--n<=0)r();else requestAnimationFrame(tick)}requestAnimationFrame(tick)}),n)
  try{
    if(fixture)await page.addInitScript(({saveKey,fixture})=>{
      if(!localStorage.getItem(saveKey))localStorage.setItem(saveKey,JSON.stringify(fixture))
    },{saveKey,fixture})
    await page.goto(local('dist/POOL-03-V7.html'))
    await ready()
    assert(!await page.evaluate(()=>window.poolQA))
    assert.equal(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches),touch)
    await check('menu')
    await run({page,frames,saved,center,check,tap,wait,label,on,fingers,down,up,metrics,ready,shot})
    assert.deepEqual(log,[]);assert.deepEqual(requests,[])
    results.push(metrics)
    console.log('PASS',JSON.stringify(metrics))
    writeFileSync(dir+'/controls.json',JSON.stringify(results,null,2))
  }catch(e){
    await page.screenshot({path:dir+'/'+name+'-failure.png'})
    console.error(name,e)
    process.exitCode=1
  }finally{await page.close()}
}
try{
  await exercise('desktop',1280,800,false,async({page,frames,saved,center,check,tap,wait,label,on,metrics,ready})=>{
    const key=k=>page.keyboard.press(k)
    for(const id of ['play','journal','settings']){
      await key('Tab')
      assert.equal(await page.evaluate(()=>document.activeElement.id),id,'keyboard navigation')
    }
    await key('Enter');await wait('keyboard')
    await key('Tab');await key('Space');assert.match(await label('film'),/清晰/)
    await key('v');await key('m');await key('g')
    await tap('flashes')
    assert.match(await label('quiet'),/关/);assert.match(await label('flashes'),/开/);assert.match(await label('steady'),/开/)
    await check('keys')
    await key('Escape')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'settings')
    const [playX,playY]=await center('play')
    await tap('play');await wait('osd');await frames(6)
    assert(!await on('pad'))
    await check('game')
    metrics.locked=await page.evaluate(()=>document.pointerLockElement?.id==='screen')
    if(!metrics.locked)await page.mouse.down()
    await page.mouse.move(playX+93,playY+23,{steps:19})
    if(!metrics.locked)await page.mouse.up()
    await page.keyboard.down('w');await frames(19);await page.keyboard.up('w')
    await key('v');await frames(4)
    assert(!await on('osd'))
    await check('clean')
    await key('h');assert(!await on('talk'));await key('h');await key('v')
    await key('j');await wait('record')
    const a=await saved()
    assert(Math.hypot(a.pose.x+59.27,a.pose.z-2.35)>.28,'no keyboard movement')
    assert(Math.abs(a.pose.yaw+1.351)>.045,'no camera response')
    await check('notes')
    await key('j');await wait('osd')
    async function zoomTurn(wheel){
      await page.mouse.wheel(0,wheel)
      await frames(14)
      await page.keyboard.down('ArrowRight');await frames(19);await page.keyboard.up('ArrowRight')
      await key('p');await wait('menu')
      return (await saved()).pose
    }
    const b=await zoomTurn(-900)
    await key('p');await wait('osd')
    const c=await zoomTurn(900)
    metrics.zoomedYaw=Math.abs(a.pose.yaw-b.yaw);metrics.wideYaw=Math.abs(c.yaw-b.yaw)
    assert(metrics.wideYaw>metrics.zoomedYaw*1.45,'mouse wheel zoom')
    await tap('restart');await check('confirm');await tap('close')
    await page.reload();await ready();assert.match(await label('play'),/读取记录/)
    await tap('settings');assert.match(await label('quiet'),/关/);assert.match(await label('steady'),/开/);assert.match(await label('flashes'),/开/)
    await tap('close')
    await page.setViewportSize({width:580,height:440});await frames(4)
    await tap('settings');assert(await on('keyboard')&&!await on('touchguide'))
    await tap('close');await tap('play');await wait('osd');await frames(6)
    assert(!await on('pad'))
    await check('resized')
    await key('Escape');await wait('menu')
    const prev=await saved()
    assert(poseDelta(prev.pose,c)<.03,'failed to restore pause save')
    await tap('restart');await tap('erase');await ready();await wait('menu')
    const next=await saved()
    assert(next.elapsed<1&&next.visited.length===1&&next.visited[0]==='desk')
    assert.match(await label('play'),/开始调查/)
  })
  await exercise('portrait',393,852,true,async({page,frames,saved,center,check,tap,wait,on,label,fingers,down,up,metrics})=>{
    await tap('settings');assert(!await on('keyboard')&&await on('touchguide'))
    await tap('quiet');await tap('flashes')
    await check('keys');await tap('close')
    await tap('play');await wait('ring');await frames(4)
    await check('game')
    const [x,y]=await center('ring')
    await fingers('Start',[x,y],[171,432])
    for(let i=1;i<=14;i++)await fingers('Move',[x,y-i*5],[171+i*5,432-i])
    assert(await page.locator('#run.sprint').isVisible())
    await frames(4)
    await up();await frames(12)
    assert(!await page.locator('#run.sprint').isVisible())
    await tap('log');await wait('record');await check('record')
    const a=await saved()
    metrics.walk=Math.hypot(a.pose.x+59.27,a.pose.z-2.35)
    metrics.normalYaw=Math.abs(a.pose.yaw+1.351)
    assert(metrics.walk>.25&&metrics.normalYaw>.16,'move and look simultaneously')
    await tap('close')
    await fingers('Start',[161,422],[231,422])
    for(let i=1;i<=11;i++)await fingers('Move',[161-i*7,422],[231+i*7,422])
    await up();await frames(14);await check('pinch')
    // Dragging the letterbox never grabs or pans the page.
    await fingers('Start',[171,608])
    for(let i=1;i<=14;i++)await fingers('Move',[171+i*5,608-i])
    await up();await frames(5)
    await tap('pause')
    const b=await saved()
    metrics.zoomedYaw=Math.abs(a.pose.yaw-b.pose.yaw)
    assert(metrics.zoomedYaw>.035&&metrics.zoomedYaw<metrics.normalYaw*.62,'pinch zoom or matte look')
    await page.setViewportSize({width:852,height:393});await frames(4)
    await tap('play');await wait('ring')
    await down('duck');await frames(11);await check('crouch');await fingers('Cancel');await frames(3)
    assert(!await page.locator('#duck.held').isVisible())
    await tap('lamp');await frames(6);await check('landscape')
    await tap('pause');await tap('settings')
    assert.match(await label('quiet'),/关/)
    await check('rotated-keys');await tap('close')
  })
  for(const [name,w,h] of [['tablet',1024,768],['landscape',568,320],['small',320,568],['compact',667,375]]){
    await exercise(name,w,h,true,async({check,tap,wait,frames})=>{
      await tap('settings');await check('keys');await tap('close')
      await tap('play');await wait('ring');await frames(4);await check('game')
      await tap('log');await check('notes');await tap('close')
      await tap('pause');await check('paused')
    })
  }
  for(const [name,f,cam,flag,start] of [
    ['fuse','L0','switchbox','l0Fuse',{l0Chase:1,l0Seen:1,l0Wait:1}],
    ['valve','P−1','valve','drain',{}],
    ['breaker','B−2','panel','power',{l0C:1}],
    ['paper','N+1','paper','paper',{power:1}],
    ['register','H+2','ledger','ledger',{power:1,paper:1}],
    ['original','00','original','master',{mirror:1,liftDown:1,paper:1}]
  ]){
    const data=savedAt(f,groups[f][cam],start)
    await exercise(name,844,390,true,async({page,wait,frames,check,tap,on,label,down,up,saved,metrics})=>{
      await tap('play');await wait('hint');await frames(3);await check('before')
      metrics.prompt=await label('hint')
      await down('use')
      await page.waitForFunction(()=>parseFloat(document.querySelector('#hint i').style.width)>8)
      await check('holding')
      // The switch room starts with a spoken clue. A completed action
      // resets the fill even if the caption never disappears.
      await page.waitForFunction(()=>parseFloat(document.querySelector('#hint i').style.width)===0)
      await wait('talk')
      await up()
      await frames(4)
      if(flag==='l0Fuse'){
        await wait('bell')
        await check('bell');await tap('bell');await frames(4)
      }
      await check('result')
      await tap('log');await wait('record');await check('notes')
      const result=await saved()
      assert.equal(result.floor,f);assert(result.flags[flag],flag+' hold')
      if(flag==='l0Fuse')assert(result.scenes.L0.signal>0)
      metrics.caption=await label('objective')
    },data)
  }
  const [hide]=hides.filter(h=>h.kind==='desk'),[x,z]=hide.fronts[0]
  await exercise('desk',1024,768,true,async({page,wait,on,tap,label,frames,check,saved})=>{
    await tap('play');await wait('hint')
    assert.match(await label('use'),/躲藏/)
    await check('entry')
    await tap('use')
    await page.waitForFunction(()=>document.querySelector('#hint span').textContent.includes('钻出'))
    await check('inside');await tap('pause')
    assert((await saved()).flags.l0Hide)
    await tap('play');await frames(4);await tap('use')
    await page.waitForFunction(()=>document.querySelector('#use').textContent!=='出来')
    await tap('pause')
    assert(!(await saved()).flags.l0Hide)
  },savedAt('L0',[x,1.58,z,hide.x,1.58,hide.z]))
  const dive=savedAt('P−1',groups['P−1'].dive,{diving:1})
  await exercise('dive',568,320,true,async({page,frames,wait,tap,label,check,down,up,saved,metrics})=>{
    await tap('play');await wait('up')
    assert.equal(await label('duck'),'潜')
    await down('duck');await frames(23);await check('submerge');await up();await tap('pause')
    metrics.sink=dive.pose.y-(await saved()).pose.y;assert(metrics.sink>.25)
    await tap('play');await down('up');await frames(26);await up();await tap('pause')
    metrics.rise=(await saved()).pose.y-dive.pose.y+metrics.sink;assert(metrics.rise>.25)
  },dive)
  const end=savedAt('H+2',[8.586,1.58,6.87,8.586,1.234,5.63],
    {tape:1,record:1,master:1,paper:1,letter:1,clinic:1,ledger:1,badge:1,tracks:1,deep:1,night:1,power:1,mirror:1})
  await exercise('end',320,568,true,async({page,frames,wait,check,down,up,tap,label,fingers,metrics,ready})=>{
    await tap('play');await wait('hint');await check('align')
    // Alignment takes 1.43 s, plus 5.12 s of uninterrupted playback.
    // The default 6.5 s Playwright timeout ends during the final shot.
    await down('use')
    await page.locator('#menu').waitFor({state:'visible',timeout:12000})
    await up()
    assert.match(await label('play'),/返回现场/)
    await check('completed')
    await tap('journal');await check('long-record')
    await fingers('Start',[153,422])
    for(let i=1;i<=11;i++)await fingers('Move',[153,422-i*23])
    await up();await frames(16)
    metrics.scroll=await page.locator('.sheet').evaluate(e=>e.scrollTop)
    assert(metrics.scroll>38)
    await check('scrolled');await tap('close');await wait('menu')
    await page.reload();await ready();await check('restored')
    assert.match(await label('play'),/返回现场/)
  },end)
  assert(results.length||process.exitCode,'No matching case')
}finally{await browser.close()}
