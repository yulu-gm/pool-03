import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const dir=resolve('./dist')
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1170,height:688},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))})
 await p.goto(pathToFileURL(dir+'/POOL-03-V7H-Whitebox.html').href)
 await p.waitForSelector('body[data-ready]')
 await p.addStyleTag({content:'#view :is(#back,#filmHUD,#tools,#help,#caption){display:none!important}'})
 const frames=[]
 const click=async sel=>p.locator(sel).first().click()
 async function snap(label,caption){
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
    const data=(await p.locator('#view').screenshot()).toString('base64')
    frames.push(`<figure><img src="data:image/png;base64,${data}"><figcaption><b>${label}</b>${caption}</figcaption></figure>`)
 }

 const level=async id=>{await click('#mall');await click('[data-mall="'+id+'"]')}
 await snap('M1　首层商街','喷泉厅、百货和两条背街，货门关闭仍有 11 条回环')
 await click('[data-tour="1"]')
 await p.locator('#tourProgress').fill('32')
 await snap('M1　穿店折返','从冲印店进送货巷，穿过唱片行回到内街')
 await level('M2')
 await click('[data-tour="0"]')
 await p.locator('#tourProgress').fill('21')
 await snap('M2　临空商廊','从扶梯到东梯，走公共廊即可避开影院')
 await click('[data-detail="0"]')
 await click('[data-cinema="audience"]')
 await click('[data-cinema="dvMask"]')
 await snap('M2　影厅剖视','六排 96 席，模拟满座和 4:3 试映遮幅')
 await level('M−1')
 await click('[data-practice="hide"]')
 await snap('M−1　地下旧货街','维修铺与拆机库背后都有通路，沿线设 7 处藏点')
 await click('[data-study="watch"]')
 await click('[data-run="0"]')
 await click('[data-command="closest"]')
 await snap('M−1　追逐预演','停在双方最接近的一刻，检查遮挡与退路')
 assert.deepEqual(errors,[])
 const sheet=await b.newPage({viewport:{width:1600,height:1000}})
 await sheet.setContent(`<!doctype html><html lang=zh><meta charset=utf-8><style>
 *{box-sizing:border-box;margin:0}body{padding:40px 46px 28px;background:#f0f2ec;color:#163a31;font-family:"PingFang SC","Microsoft YaHei",sans-serif}
 header,figcaption{display:flex;align-items:center}header{margin-bottom:30px}
 h1{font-size:32px;font-weight:620;letter-spacing:.6px}
 header strong{font:700 32px Menlo,monospace;letter-spacing:2px;margin-right:34px}
 header span{margin-left:auto;font:600 19px Menlo,monospace;letter-spacing:1.4px}
 main{display:grid;grid-template-columns:1fr 1fr;gap:18px 24px}
 figure{min-width:0}figcaption{padding:16px 0 12px;font-size:19px;color:#384e47}
 b{color:#156757;font-size:18px;letter-spacing:1px;font-weight:650;margin-right:22px}
 img{display:block;width:100%}
 </style><body><header><strong>POOL–03</strong><h1>潮汐广场　商场三层白盒</h1><span>V7H　/　45 个空间　·　24 条回环　·　15 处藏点</span></header><main>${frames.join('')}</main></body></html>`)
 await sheet.screenshot({path:dir+'/POOL-03-V7H-Preview.jpg',quality:92,fullPage:true})
 console.log('Saved 6 frames from the offline build.')
}finally{await b.close()}
