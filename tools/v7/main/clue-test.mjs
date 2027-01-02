// Repeat the sprint from the wet envelope into the medical ward. The room
// changes 2.5 s before the envelope caption runs out. Leaving the ward must
// never deliver its line remotely or consume the one chance to read it.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
const {clueFor,clues}=await modules("export {clueFor,clues} from './src/v7/main/case'")
for(const key of Object.keys(clues))assert.equal(clueFor(key,{}),clues[key])
for(const [room,solved] of Object.entries({party:'ledger',bridge:'ledger',camera:'master',wet:'copy',back:'paper',med:'clinic',abyss:'deep',switch:'power'})){
  assert.equal(clueFor(room,{[solved]:1}),'')
}
const out='checks/v7/clues'
mkdirSync(out,{recursive:true})
const log=[]
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const faults=errors(page)
  await page.goto(local('dist/POOL-03-V7.html')+'?qa')
  await page.waitForFunction(()=>window.poolQA)
  await page.exposeFunction('markClue',async(row,img)=>{
    log.push(row)
    if(img&&process.argv.includes('--images'))await page.screenshot({path:out+'/'+row.name+'.png'})
  })
  await page.evaluate(async()=>{
    const q=poolQA
    let s
    function check(pass,name){if(!pass)throw Error(name+' at '+JSON.stringify([s.local,s.time,s.room,s.caption,s.clues]))}
    const tick=async(n=1,k={})=>{s=await q.step(n,k)}
    async function mark(name,img=false){
      const {room,time,caption,clues,visited}=s
      if(img)q.draw('dv',false)
      await markClue({name,room,time,caption,clues,visited},img)
    }
    async function travel(x,sprint=true,z=-5.525){
      for(let i=0;i<750;i++){
        const dx=s.local.x-x,dz=s.local.z-z,d=Math.hypot(dx,dz)
        if(d<.09){await tick(2);return}
        await tick(1,{forward:Math.min(1,d*3.22),sprint,dx:s.local.yaw-Math.atan2(dx,dz),dy:s.local.pitch})
      }
      check(false,'impasse')
    }
    async function start(sprint=true){
      await q.place('N+1',[-25.386,1.58,-6.563,-25.756,.921,-7.386],{power:1,l0C:1,preview:1},40)
      await q.wait();await tick(5);await tick(35,{use:true})
      check(s.flags.letter&&s.caption.includes('信封'),'letter')
      await travel(-23.655,sprint)
      await travel(-3.8,sprint)
      check(s.room==='med'&&s.visited.includes('med'),'entered ward')
    }
    const letter=()=>s.caption.includes('信封')
    const ward=()=>s.caption.includes('急救登记簿')
    const read=()=>s.clues.includes('med')
    await start()
    check(letter()&&!read(),'letter cut short')
    await mark('sprint',true)
    const entered=q.save()
    await travel(3.281);check(letter(),'walk to the foot of the bed')
    await tick(64);check(ward()&&!read(),'ward has not been read')
    await mark('delayed',true)
    const partial=q.save()
    await tick(96);check(ward()&&read(),'read ward')
    const readSave=q.save()
    await tick(320);await travel(-7);await travel(3.281)
    check(!s.caption&&read(),'repetition')
    await mark('reentry-read')
    for(const [key,save,show] of [
      ['pending',entered,true],['partial',partial,true],['read',readSave,false],
      ['answered',{...entered,flags:{...entered.flags,clinic:1}},false],
      ['legacy',{...entered,clues:undefined},true]
    ]){
      await q.load(save);await tick(96)
      check(ward()===show,'reload-'+key)
      await mark('reload-'+key)
    }
    await start()
    await travel(-7);await tick(480)
    check(s.room==='claim'&&!s.caption&&!read(),'hint carried into wrong room')
    await mark('left')
    await travel(3.281);check(ward()&&read(),'missed after interrupted visit')
    await mark('reentry-unread')
    await start(false);await tick(90)
    check(ward()&&read(),'walking')
    await mark('walk',true)
  })
  assert.deepEqual(faults,[])
  console.log('PASS',log.length,'ward checks · held caption, leave/return, partial, solved and legacy saves')
}finally{
  writeFileSync(out+'/clues.json',JSON.stringify(log,null,2))
  await browser.close()
}
