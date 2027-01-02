import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

export const executablePath=process.env.CHROME_PATH || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium', '/usr/bin/google-chrome'
].find(existsSync)

export async function openGame({width=1280, query='qa', mobile=false, url=process.env.POOL03_V7_URL}={}) {
  const browser=await chromium.launch({executablePath,headless:true,
    args:['--enable-webgl','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  try {
    const page=await browser.newPage({viewport:{width,height:Math.round(width*.75)},isMobile:mobile,hasTouch:mobile})
    const errors=[]
    page.on('pageerror',error=>{errors.push(error.message);console.error(error)})
    page.on('console',msg=>{
      if(msg.type()==='error')errors.push(msg.text())
      if(['warning','error'].includes(msg.type()))console.warn(msg.text().slice(0,800))
    })
    await page.route('**/@vite/client',route=>route.fulfill({contentType:'text/javascript',body:''}))
    const base=url?(/^https?:|^file:/.test(url)?url:pathToFileURL(path.resolve(url)).href):'http://127.0.0.1:5177/v7.html'
    if(base.startsWith('file:'))await page.context().setOffline(true)
    await page.goto(base+'?'+query,{waitUntil:'domcontentloaded',timeout:60000})
    await page.waitForFunction(()=>window.__v7||document.body.dataset.mode==='ready'||document.querySelector('#retry:not([hidden])'),null,{timeout:100000})
    const failure=await page.evaluate(()=>document.querySelector('#retry:not([hidden])')&&document.getElementById('phase').textContent)
    if(failure)throw new Error(failure)
    return {page,browser,errors}
  } catch(e) { await browser.close();throw e }
}
