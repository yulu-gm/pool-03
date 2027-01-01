// Sample the real window, switches and game clocks. No story flag injection.
// Optional --images captures all three modes with the same pose and cue.
import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { openGame } from '../browser.mjs'

const out=process.env.OUT || 'bake/tmp/v7-mall/shop-motion'
const images=process.argv.includes('--images')
const frames=[]
if(images)await mkdir(out,{recursive:true})
const {page,browser,errors}=await openGame({width:+process.env.WIDTH || 1152})
function look(x,z,u,v,h) {
  return {floor:'M1',x,z,y:0,yaw:Math.atan2(x-u,z-v),pitch:Math.atan2(h-1.586,Math.hypot(x-u,z-v))}
}
const clocks=look(14.7,-12.76,12.1,-17.3,1.27)
const detail=look(13.42,-16.54,11.43,-16.67,1.92)
async function capture(id,view){
  let first
  for(const mode of images?['tape','clean','clay']:['clean']){
    const s=await page.evaluate(([v,m])=>window.__v7.shot(v,m),[view,mode])
    assert(!s.hit && !s.lost && s.supported,JSON.stringify(s.pose)+' '+s.hit)
    if(process.env.FINAL)assert.equal(s.bake,'final')
    first ??= s
    assert.deepEqual([s.pose,s.eye,s.game],[first.pose,first.eye,first.game])
    if(images){
      const file=id+'-'+mode+'.jpg'
      const {pose,eye,room,size,bake,time,game}=s
      await page.locator('#finder').screenshot({path:out+'/'+file,quality:95})
      frames.push({file,pose,eye,room,size,bake,time,spin:game.discSpin,stopped:game.clockStopped,flash:game.printsFlash})
    }
  }
  return first
}
const step=(n,action)=>page.evaluate(({n,action})=>{
  const q=window.__v7, root=q.stage.active.root
  const platter=root.getObjectByName('shop:platter')
  const lamp=root.getObjectByName('shop:exposure').children[0].geometry.attributes.paper
  const hands=root.getObjectByName('shop:quartz').children[0].geometry.attributes.position
  q.start()
  if(action) {
    if(q.stats().action!==action)throw Error('Expected '+action+', got '+q.stats().action)
    q.invoke('action')
  }
  const output=[]
  for(let i=0;i<n;i++) {
    q.step(1/60,[0,0])
    const state=q.stats().game
    output.push({light:lamp.getX(0),spin:state.discSpin,angle:platter.rotation.y,
      stopped:state.clockStopped,stroke:hands.version,phase:state.phase})
  }
  q.pause()
  return output
},{n,action})
try{
  const first=await capture('clock-room',clocks)
  await capture('clock-start',detail)
  const elapsed=await step(125)
  assert.equal(elapsed.at(-1).stroke,elapsed[0].stroke+2)
  await capture('clock-two',detail)
  await capture('contact','lab')
  const strip=await step(1,'查看连拍底片')
  await capture('exposure','lab')
  strip.push(...await step(85))
  const peaks=strip.flatMap(({light},i)=> light>.8 && (!i||strip[i-1].light<=.8) ? [i/60] : [])
  assert.equal(peaks.length,3)
  for(const [i,t] of [0,.41,1.05].entries())assert(Math.abs(peaks[i]-t)<.03)
  assert.equal(strip.at(-1).light,strip.at(-6).light)
  await capture('record-rest','records')
  const spin=await step(42,'戴上试听耳机')
  await capture('record-turn','records')
  assert(spin[0].spin>0 && spin[0].spin<.3 && spin.at(-1).spin>.99)
  assert(!spin.at(-1).stopped)
  const chase=await step(100)
  const freeze=chase.find(({stopped})=>stopped)
  // The record counter may still be occluded by the shopfront.
  assert(freeze && chase.at(-1).stopped && ['hunt','search'].includes(chase.at(-1).phase))
  const lure=await step(124,'让唱机空转')
  assert(lure.at(-1).phase==='lured' && lure.every(e=>e.stopped && e.stroke===freeze.stroke))
  const sweep=e=>Math.atan2(Math.sin(e),Math.cos(e))
  const velocity=sweep(lure[0].angle-lure[1].angle)*60
  assert(Math.abs(velocity-2*Math.PI/1.8)<.001)
  await capture('clock-stopped',detail)
  assert.equal(await page.evaluate(()=>window.__v7.lens.renderer.getContext().getError()),0)
  assert.deepEqual(errors,[])
  if(images)await writeFile(out+'/devices.json',JSON.stringify(frames,null,2)+'\n')
  console.log('M1',first.bake,'exposures',peaks,'rpm',(velocity*30/Math.PI).toFixed(3),
    'clock stopped and lure active')
} finally {await browser.close()}
