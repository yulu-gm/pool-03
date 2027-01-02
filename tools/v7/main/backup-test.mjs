// Local file downloads and user-selected imports. No server or cloud state.
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {landingRecords} from './transfer-shots.mjs'
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const {readRecord,fileLimit,slotLocation,slot,links}=await modules(`
 export {readRecord,fileLimit,slotLocation} from './src/v7/app/tape-file'
 export {saveKey as slot} from './src/v7/shared/registry'
 export {links} from './src/v7/shared/world'`)
const {atDoor,atPipe}=landingRecords(links),json=JSON.stringify
const cases=['','{}','[1]','{bad',json({...atDoor,version:6}),json({...atDoor,elapsed:-1}),json({...atDoor,elapsed:Infinity}),
  json({...atDoor,pose:{...atDoor.pose,yaw:null}}),json({...atDoor,flags:{...atDoor.flags,power:'y'}}),
  json({...atDoor,floor:['L0']}),json({...atDoor,pose:{...atDoor.pose,raw:true}}),
  json({...atDoor,scenes:{L0:{deep:{constructor:'x'}}}}),json({...atDoor,flags:{['__proto__']:1}}),
  json(atDoor).replace('775','3e309'),json(atDoor).replace('{}','false').slice(0,-1)+',"unknown":'+('['.repeat(45))+'0'+']'.repeat(45)+'}',
  json(atDoor)+' '.repeat(fileLimit)]
for(const x of cases)assert.equal(readRecord(x),null)
for(const v of [atDoor,atPipe,{...atDoor,scenes:{'M1':{line:4,keys:['a','b']}}}])assert.deepEqual(readRecord('\uFEFF'+json(v)),v)
assert.equal(slotLocation(atDoor),'D 梯')
assert.equal(slotLocation(atPipe),'C 梯')
console.log('PASS',cases.length,'bad files, two legacy records and partner state')
const args=process.argv.slice(2),mobile=args.includes('--touch')
if(!args.includes('--play'))process.exit()
const root='checks/v7/backup'+(mobile?'-touch':'')
mkdirSync(root,{recursive:true})
const url=local('dist/POOL-03-V7.html')
const chrome=await launch()
const picked=(name,raw)=>({name:name+'.json',mimeType:'application/json',buffer:Buffer.from(raw)})
const failures=[]
try{
 const create=async deny=>{
   const page=await chrome.newPage({viewport:mobile?{width:320,height:568}:{width:1024,height:768},
    isMobile:mobile,hasTouch:mobile,offline:true,acceptDownloads:true})
   failures.push(errors(page))
   page.setDefaultTimeout(35000)
   if(deny)await page.addInitScript(()=>{
     Object.defineProperty(Storage.prototype,'setItem',{value(){throw new Error('not available')}})
   })
   return page
 }
 const page=await create(false)
 await page.goto(url+'?qa')
 await page.waitForFunction(()=>window.poolQA)
 const fixtures=await page.evaluate(async()=>{
   const a=window.poolQA,out={}
   const place=async(f,q,flags={},t=12)=>{
      await a.place(f,q,flags,t);await a.wait();await a.step(2)
   }
   await place('L0',[-9.27,1.58,1.08,-9.27,1.58,-.42],{l0Seen:1,l0Chase:1,l0Fuse:1,shadow:3,night:1,tape:1,drain:1,tracks:1,copy:1},21)
   out.chase=a.save()
   await a.step(1,{use:true});await a.step(125)
   out.hide=a.save()
   await place('P−1',[-4.51,-.525,1.12,-7.5,-.525,1.12],{l0C:1,power:1,drain:1,tape:1},71)
   out.arch=a.save()
   await place('P−1',[-23.39,-1.42,-27,-23.39,-3.42,-37],{tape:1,drain:1,diving:1},141)
   out.swim=a.save()
   await place('H+2',[1.75,1.58,17.63,1.75,1.58,19],{tape:1,power:1,l0C:1,paper:1,ledger:1,mirror:1},181)
   out.hotel=a.save()
   await place('00',[-7.9,1.58,.88,-7.9,1.47,-4.04],{tape:1,power:1,l0C:1,paper:1,ledger:1,mirror:1,liftDown:1},402)
   out.moon=a.save()
   return out
 })
 assert(fixtures.hide.flags.l0Hide&&fixtures.swim.flags.diving)
 const ready=async p=>{
   await p.waitForSelector('body[data-ready="1"]')
   assert(!await p.evaluate(()=>window.poolQA))
 }
 const stored=p=>p.evaluate(key=>localStorage.getItem(key),slot)
 const shot=async(p,name)=>{if(args.includes('--images'))await p.screenshot({path:root+'/'+name+'.png'})}
 const grab=async p=>{
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('#export')])
   assert.match(download.suggestedFilename(),/^POOL-03-V7-.*\.json$/)
   return readFileSync(await download.path(),'utf8')
 }
 const stage=async(p,v)=>{
   const [file]=await Promise.all([p.waitForEvent('filechooser'),p.click('#import')])
   await file.setFiles(picked('candidate',json(v)))
   await p.waitForSelector('#importSheet')
 }
 const ok=async(p,v,name)=>{
   const prior=await stored(p)
   await stage(p,v)
   assert.equal(await stored(p),prior,'slot changed during preview')
   if(name==='D')await shot(p,'preview')
   await p.click('#replace')
   await p.waitForSelector('#menu:visible, #saved:visible, #fault:visible')
   assert(await p.isVisible('#menu'),name+' '+await p.textContent('#saved'))
   const record=JSON.parse(await stored(p))
   if(record){
     assert.equal(record.elapsed,v.elapsed)
     if(!['D','C'].includes(name))assert.equal(record.floor,v.floor)
     for(const key of ['x','y','z','yaw','pitch'])assert(Math.abs(record.pose[key]-v.pose[key])<.00002,name+' '+key)
     for(const id of v.visited)assert(record.visited.includes(id))
     for(const id of v.clues??[])assert(record.clues.includes(id))
     for(const k of Object.keys(v.flags))assert.equal(record.flags[k],v.flags[k],name+' '+k)
     if(name==='chase'||name==='hide')assert.equal(record.scenes.L0.hunter.age,v.scenes.L0.hunter.age)
   }
   console.log('accepted',name,await p.textContent('#intro'))
   return record
 }
 await page.goto(url)
 await ready(page)
 await page.click('#settings')
 assert.equal(await stored(page),null)
 assert(await page.isDisabled('#export'))
 await page.click('#close')
 await page.click('#play')
 await page.waitForFunction(()=>document.querySelector('#tc').textContent.includes(':00:0'))
 if(mobile)await page.tap('#pause');else await page.keyboard.press('p')
 await page.click('#settings')
 const original=await stored(page),transfer=await grab(page)
 assert(original)
 assert.deepEqual(JSON.parse(transfer),JSON.parse(original))
 await shot(page,'options')
 for(const x of [cases[3],cases[4],cases.at(-1)]){
   await page.setInputFiles('#file',picked('damaged',x))
   await page.waitForFunction(()=>document.querySelector('#saved').textContent.includes('无法识别'))
   assert.equal(await stored(page),original)
   assert(await page.isHidden('#importSheet'))
 }
 for(const how of ['keep','close','Escape']){
   await stage(page,atDoor)
   if(how==='Escape')await page.keyboard.press(how);else await page.click('#'+how)
   await page.waitForSelector('#keys')
   assert.equal(await stored(page),original)
 }
 const invalid={...atPipe,floor:'L0',pose:{...atDoor.pose,x:491}}
 for(const v of [invalid,{...atPipe,floor:'P−1',flags:{diving:1}},
   {...atDoor,floor:'L0',pose:{x:-52.27,y:0,z:-.33,yaw:0,pitch:0}}]){
   await stage(page,v);await page.click('#replace')
   await page.waitForSelector('#menu:visible, #saved:visible, #fault:visible')
   assert.match(await page.textContent('#saved'),/无法还原/)
   assert.equal(await stored(page),original)
 }
 console.log('rejected unsupported landing, invalid swim and solid table without replacing the slot')
 await shot(page,'rejected')
 const d=await ok(page,atDoor,'D')
 assert.equal(d.floor,'L0')
 await shot(page,'north')
 await page.reload();await ready(page)
 assert.equal(await page.textContent('#play span'),'读取记录')
 await page.click('#settings')
 const recovered=JSON.parse(await grab(page))
 assert.equal(recovered.elapsed,775)
 assert.deepEqual(recovered.pose,d.pose)
 const suite={C:atPipe,...fixtures,original:JSON.parse(transfer)}
 const table=args.find(k=>k.startsWith('--path='))?.split('=')[1]
 if(table)for(const file of readdirSync(table))if(file.endsWith('.save.json'))suite['pilot-'+file.split('.')[0]]=JSON.parse(readFileSync(table+'/'+file))
 const result={}
 for(const [name,v] of Object.entries(suite)){
   result[name]=await ok(page,v,name)
   await page.click('#settings')
 }
 writeFileSync(root+'/roundtrip.json',json(result))
 await page.close()
 // A clean browser context with no writable localStorage.
 const guest=await create(true)
 await guest.goto(url+'?low')
 await ready(guest)
 await guest.click('#settings')
 await ok(guest,recovered,'D')
 assert.equal(await stored(guest),null)
 assert.match(await guest.textContent('#intro'),/仅在当前窗口/)
 await guest.click('#settings')
 const twin=JSON.parse(await grab(guest))
 assert.equal(twin.elapsed,775)
 assert.deepEqual(twin.pose,d.pose)
 await guest.close()
 assert.deepEqual(failures.flat(),[])
 console.log('PASS file import, preview, cancel, rollback, actual download, restart, privacy mode',mobile?'touch':'desktop')
}finally{await chrome.close()}
