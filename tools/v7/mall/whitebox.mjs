// Exercise the original map and assertions with the same desktop browser
// as the fitted mall. No source or game state is patched on disk.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { executablePath } from '../browser.mjs'

const cwd=new URL('../../../whitebox/v7h/',import.meta.url)
const original=process.argv.includes('--original')
const run=(args,input)=>execFileSync(process.execPath,args,{cwd,input,stdio:['pipe','inherit','inherit']})
const once=(code,anchor,replacement)=>{
  assert.equal(code.split(anchor).length,2,'Review V7H test adapter for '+anchor)
  return code.replace(anchor,()=>replacement)
}
for(const name of ['vertical-check','lift-check','mall-test','retail-test','cinema-h-test',
  'hide-check','mission-test','threshold-check','progression-test','chase-check','build']){
  console.log('V7H',name)
  run([name+'.mjs'])
}

// case-ui advances by 80 ms per animation frame. On a high-refresh
// display a single Playwright retry delay can spend the entire decoy
// window. Observe readiness at frame cadence, then use the same buttons.
function waitForOrder(key) {
  if(document.querySelector('#panel [data-move=retry].go'))
    throw Error('Caught before '+key+' at '+document.getElementById('clock').textContent)
  const button=document.querySelector('#panel [data-move='+key+']')
  return button && !button.disabled && button.getClientRects().length>0
}
for(const name of ['blackout-check','mall-ui','cross-ui','verify','case-ui']){
  let source=readFileSync(new URL(name+'.mjs',cwd),'utf8')
  if(executablePath)source=once(source,"channel:'chrome'",'executablePath:'+JSON.stringify(executablePath))
  if(name==='case-ui' && !original){
    const deck="await p.locator(move('deck')).evaluate(b=>b.click())"
    source=once(source,deck,"await p.waitForFunction(waitForOrder,'deck')\n      "+deck)
    source=once(source,"await p.waitForSelector(move('hatch')+', '+move('retry')+'.go')",
      "await p.waitForFunction(waitForOrder,'hatch')")
    source+='\n'+waitForOrder.toString()+'\n'
  }
  console.log('V7H',name,executablePath??'chrome',name==='case-ui'&&!original?'(deck/hatch RAF waits)':'(original waits)')
  run(['--input-type=module'],source)
}
