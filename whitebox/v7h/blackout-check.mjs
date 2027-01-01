import { build } from 'esbuild'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const code=await build({stdin:{contents:`import{blackout,cuts}from './blackout.js';import*as T from 'three'
const p=blackout(),r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
window.draw=(t,w,h)=>{p.seek(t,w/h);r.setSize(w,h);r.render(p.scene,p.camera);return [t,r.info.render.calls,r.info.render.triangles]}
document.body.style.margin=0
document.body.appendChild(r.domElement)
window.times=cuts.map(c=>c.at)
`,resolveDir:process.cwd()},bundle:true,format:'iife',write:false,nodePaths:[resolve('../../node_modules')]})
const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const p=await b.newPage({viewport:{width:1024,height:746}})
const err=[]
p.on('pageerror',e=>{err.push(e.message);console.log(e.message)})
p.on('console',m=>{if(m.type()==='error')err.push(m.text());console.log(m.text().slice(0,1150))})
try{
 await p.setContent('<body></body>')
 await p.addScriptTag({content:code.outputFiles[0].text})
 const times=process.argv.length>2?process.argv.slice(2).map(Number):await p.evaluate(()=>window.times)
 for(const t of times){
   const [w,h]=t>12?[368,416]:[1024,746]
   const res=await p.evaluate(([t,w,h])=>window.draw(t%12,w,h),[t,w,h])
   console.log(res)
   if(process.env.CAPTURE)await p.screenshot({path:'bk-'+t+'.png',clip:{x:0,y:0,width:w,height:h}})
 }
 assert.deepEqual(err,[])
}finally{await b.close()}
