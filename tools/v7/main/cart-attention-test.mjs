// Run after build:v7. Add --images for the missed sightlines and the retries.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:928,height:696},offline:true})
  const faults=errors(page)
  const images=process.argv.includes('--images'),out='checks/v7/cart-attention'
  if(images)mkdirSync(out,{recursive:true})
  await page.goto(local('dist/POOL-03-V7.html')+'?qa')
  await page.waitForFunction(()=>window.poolQA,null,{timeout:45000})
  const place=(q,flags={})=>page.evaluate(async({q,flags})=>{
    await poolQA.place('H+2',q.slice(0,6),flags,4,q[1]-(q[6]||0))
    await poolQA.wait()
  },{q,flags})
  const tick=(n,k={})=>page.evaluate(([n,k])=>poolQA.step(n,{zoom:3.8,...k}),[n,k])
  async function inspect(label){
    const v=await page.evaluate(()=>poolQA.draw('dv',false))
    if(images)await page.screenshot({path:out+'/'+label+'.png'})
    console.log(label,v.room,'x',v.local.x.toFixed(2),'mirror passes',v.passCount,
      'roll',v.motion.backwards.toFixed(3),'witnessed',!!v.flags.cartNote)
    return v
  }
  async function look(x,y,z,pitch){
    // Turn using the player axes in the reflected H+2 frame.
    const s=await tick(1),u=s.local.x-x,v=s.local.z-z
    return tick(1,{dx:s.pose.yaw+Math.atan2(u,v),
      dy:s.local.pitch-(pitch??Math.atan2(y-s.local.y-s.y,Math.hypot(u,v)))})
  }
  // Stop on the first line of dialogue, before the moving image travels
  // behind another jamb. Screenshots show the sightline that earned it.
  async function waitForCart(limit){
    await page.evaluate(async n=>{
      for(let i=0;i<n;i++)if((await poolQA.step(1,{zoom:3.8})).flags.cartNote)break
    },limit)
  }
  async function resume(){
    await page.evaluate(async()=>{
      const save=poolQA.save()
      await poolQA.load(JSON.parse(JSON.stringify(save)))
      await poolQA.wait()
    })
  }
  function unseen(s){
    assert(!s.flags.cartNote&&!s.caption.includes('倒行'),'Reported an unseen cart')
  }
  // Read the actual ledger, then zoom at the ceiling over the mirror.
  await place([6,1.58,6.87,6,1.18,5.631])
  await tick(2)
  assert((await tick(49,{use:true})).flags.ledger)
  await tick(92)
  await look(1.77,1.19,15.199,.412)
  await tick(144)
  let s=await inspect('ceiling')
  assert.equal(s.passCount,0)
  unseen(s)
  assert(!s.flags.cartAt&&!s.flags.cartLobby)
  // A short look starts the sound and motion. Turning away before the
  // commentary must not spend the only opportunity, even through a reload.
  const lobby=()=>look(2.82,.91,15.19)
  await lobby()
  s=await tick(31)
  assert(s.flags.cartAt&&s.motion.backwards>0)
  await look(1.77,1.19,15.199,.412)
  await tick(117)
  s=await inspect('looked-away')
  unseen(s)
  assert(s.motion.backwards>.25&&s.passCount===0)
  await look(1.77,1.19,15.199,1.12)
  await resume()
  await tick(239)
  s=await inspect('retry-armed')
  unseen(s)
  assert(!s.flags.cartAt&&!s.flags.cartLobby)
  await lobby()
  await waitForCart(177)
  s=await inspect('desk-retry')
  assert(s.flags.cartNote&&s.flags.cartLobby&&s.caption.includes('倒行'))
  assert(s.motion.backwards>0&&s.motion.backwards<1&&s.passCount===1)
  await tick(256)
  s=await inspect('at-rest')
  assert.equal(s.motion.backwards,1)
  await tick(1,{dx:Math.PI})
  await tick(16)
  assert.equal((await inspect('behind')).motion.backwards,0)
  await lobby()
  assert(!(await tick(156)).flags.cartAt,'Already witnessed at this desk')
  // Looking at a visible sliver of a side pane through the two transoms
  // does not put the reflection on that pane.
  await place([20.24,3.98,-1.9,4.48,1.27,15.199,2.4])
  await tick(161)
  s=await inspect('other-pane')
  assert.equal(s.passCount,1)
  unseen(s)
  assert(!s.flags.cartAt&&!s.flags.cartBridge)
  // Start at the verified elevated sightline. Walk sideways behind the
  // masonry, facing the same way, then return before the wheels stop.
  await place(groups['H+2'].transom)
  s=await tick(13)
  assert(s.flags.cartAt)
  const {yaw}=s.local
  const sidestep=sign=>tick(41,{forward:-sign*Math.sin(yaw),right:-sign*Math.cos(yaw)})
  await sidestep(-1)
  await tick(95)
  s=await inspect('behind-pier')
  assert(s.local.x<13.5&&s.passCount===0&&s.motion.backwards>.25)
  unseen(s)
  await sidestep(1)
  await waitForCart(38)
  s=await inspect('through-glass')
  assert(s.local.x>15&&s.passCount===1&&s.flags.cartNote&&s.caption.includes('倒行'))
  assert(s.motion.backwards>0&&s.motion.backwards<1)
  await resume()
  await tick(212)
  await tick(1,{dx:Math.PI})
  s=await tick(12)
  assert(s.flags.cartBridge&&s.flags.cartNote&&!s.flags.cartAt)
  // Turning back only after the cart stopped cannot justify a line about
  // seeing it roll. The static reflection stays until the next turn.
  await place(groups['H+2'].reversal,{ledger:1})
  await tick(27,{zoom:1})
  await tick(1,{dx:Math.PI,zoom:1})
  await tick(289,{zoom:1})
  await tick(1,{dx:Math.PI,zoom:1})
  await tick(47,{zoom:1})
  s=await inspect('late-turn')
  unseen(s)
  assert.equal(s.motion.backwards,1)
  await tick(1,{dx:Math.PI,zoom:1})
  s=await tick(5,{zoom:1})
  assert(!s.flags.cartLobby&&!s.flags.cartAt)
  // The hall sighting still requires the register, and opening the real
  // landing doors permanently ends the reflected passage.
  for(const flags of [{},{ledger:1,mirror:1}]){
    await place(groups['H+2'].reversal,flags)
    s=await tick(162,{zoom:1})
    unseen(s)
    assert(!s.flags.cartAt&&!s.flags.cartLobby)
  }
  assert.deepEqual(faults,[])
  console.log('PASS · 05 and 07 · lens, occlusion, interruption, recovery and one-shot sighting')
}finally{await browser.close()}
