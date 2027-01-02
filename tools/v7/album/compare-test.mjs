// Offline regression for the V6 / V7 reference reel, including actual image bytes.
import {launch,local,errors} from '../browser.mjs'
import {readFileSync, mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const src=process.argv[2]||'checks/v7/comparison/index.html'
const dir=dirname(resolve(src)),out='checks/v7/compare-test'
const sheet=JSON.parse(readFileSync(dir+'/capture.json'))
const {takes,files}=sheet
const all=process.argv.includes('--all')
const expected=3*(2*takes.length+new Set(takes.filter(t=>t.ref).map(t=>t.ref)).size)
assert.equal(files.length,expected)
assert.notEqual(sheet.current,sheet.previous)
assert.equal(new Set(takes.map(t=>t.name)).size,takes.length)
assert.equal(takes.filter(x=>!x.extra).length,50)
mkdirSync(out,{recursive:true})
for(const [path,sha] of files)assert.equal(createHash('sha256').update(readFileSync(resolve(dir,path))).digest('hex'),sha,path)
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:1440,height:950},offline:true})
  const failed=errors(page)
  page.on('request',r=>{if(!r.url().startsWith('file:'))failed.push(r.url())})
  page.setDefaultTimeout(8000)
  const wait=async id=>{
    await page.waitForFunction(id=>document.querySelector('#pair').dataset.ready===id,id)
    const [name,mode,view]=id.split('/'),t=takes.find(t=>t.name===name)
    const result=await page.evaluate(()=>{
      const el=document.querySelector('#pair')
      const first=document.querySelector('#before'),last=document.querySelector('#now')
      return {width:document.documentElement.scrollWidth,client:innerWidth,kind:el.className,
        legacy:!document.querySelector('[data-view="legacy"]').disabled,
        a:first.getAttribute('src'),b:last.getAttribute('src'),size:[last.naturalWidth,last.naturalHeight],
        valid:el.getBoundingClientRect().width>200&&el.getBoundingClientRect().height>120&&getComputedStyle(el).visibility==='visible'}
    })
    assert.equal(result.kind,view==='legacy'||view==='both'?'twins':view)
    assert(result.valid&&result.width<=result.client+1,JSON.stringify(result))
    assert.equal(result.legacy,!!t.ref)
    assert.deepEqual(result.size,[1152,864])
    if(view!=='single')assert.equal(result.a,(view==='legacy'?'v6/'+t.ref:'a/'+name)+'-'+mode+'.png')
    assert.equal(result.b,'b/'+name+'-'+mode+'.png')
  }
  await page.goto(local(src)+'#east/clean/split')
  await wait('east/clean/split')
  const area=await page.locator('#range').boundingBox()
  const drag=async f=>page.mouse.move(area.x+area.width*f,area.y+area.height*.55)
  await drag(.5)
  await page.mouse.down()
  await drag(.27)
  await page.mouse.up()
  assert(Math.abs(+await page.locator('#range').inputValue()-27)<1)
  await page.getByRole('heading',{level:2}).click()
  const at=()=>page.locator('#pair').evaluate(el=>parseFloat(el.style.getPropertyValue('--at')))
  await page.keyboard.down('Space');assert.equal(await at(),0)
  await page.keyboard.up('Space');assert(Math.abs(await at()-27)<1)
  await page.keyboard.press('2');await wait('east/dv/split')
  await page.keyboard.press('ArrowRight')
  await wait(takes[(takes.findIndex(t=>t.name==='east')+1)%takes.length].name+'/dv/split')
  const choose=async v=>page.locator('[data-view="'+v+'"]').click()
  await page.goto(local(src)+'#lamp501/clean/legacy')
  await wait('lamp501/clean/legacy')
  await page.screenshot({path:out+'/wall.png'})
  await choose('single');await wait('lamp501/clean/single')
  await choose('both');await wait('lamp501/clean/both')
  await choose('split');await wait('lamp501/clean/split')
  for(const t of all?takes:takes.slice(0,4)){
    await page.evaluate(name=>{location.hash=name+'/clay/split'},t.name)
    await wait(t.name+'/clay/split')
  }
  for(const [width,height] of [[390,844],[812,375],[1280,720]]){
    await page.setViewportSize({width,height})
    await page.goto(local(src)+'#d3turn/clean/both')
    await wait('d3turn/clean/both')
    await page.screenshot({path:out+'/'+width+'.png'})
    await choose('split');await wait('d3turn/clean/split')
    if(await page.locator('#mobile').isVisible()){
      await page.locator('#mobile').selectOption(String(takes.findIndex(t=>t.name==='post')))
      await wait('post/clean/split')
    }
  }
  if(all)await page.evaluate(async files=>{
    for(const [src] of files){
      const img=new Image()
      img.src=src
      await img.decode()
      if(img.naturalWidth!==1152||img.naturalHeight!==864)throw Error(src)
    }
  },files)
  assert.deepEqual(failed,[])
  console.log('Offline,',takes.length,'stations, four layouts, four viewports, drag + keyboard,',files.length,'verified PNGs',all?'decoded':'')
}finally{await browser.close()}
