// Read the real source canvases once, after upload. These checks do not
// run during the frame-time measurements. Four copied texels on all four
// sides, including corners, must equal the edge they extend.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {launch,local,errors} from '../browser.mjs'
import {groups} from '../cameras.mjs'
import {modules} from '../import.mjs'

const file=process.env.V7_HTML||'dist/POOL-03-V7.html'
const folder=process.env.V7_TEST_DIR||'checks/v7/bleed'
const {mainModules,measure,layout}=await modules(`
  export {mainModules} from './src/v7/main'
  export {measure} from './src/v7/shared/survey'
  export {layout} from './src/v7/shared/print-layout'
`)
const layers=new Map(),art={}
mainModules((id,f)=>layers.set(id,f))
for(const [id,provider] of layers){
  const marks=new Map()
  for(const p of measure((await provider()).build).parts){
    if(p.mat.mark)marks.set(p.mat.mark.key,p.mat.mark)
  }
  art[id]=[...marks.values()]
}
const locations={L0:'desk','P−1':'pool','B−2':'bay','N+1':'pbx','H+2':'guest501','00':'moon'}
function tap(sheets){
  const gl=WebGL2RenderingContext.prototype,upload=gl.texSubImage2D
  const done=window.bleed={}
  gl.texSubImage2D=function(){
    const r=upload.apply(this,arguments)
    const image=arguments[arguments.length-1]
    if(!(image instanceof HTMLCanvasElement))return r
    const {width:w,height:h}=image,info=sheets[w+'x'+h]
    if(!info||done[info.id])return r
    const ctx=image.getContext('2d')
    const pixels=new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)
    let samples=0,errors=0
    let firstMismatch
    const check=(x,y,a,b)=>{
      if(pixels[x+y*w]!==pixels[a+b*w]){
        firstMismatch??={x,y,sourceX:a,sourceY:b}
        errors++
      }
      samples++
    }
    for(const [x,y,width,height] of info.rects){
      const right=x+width-1,bottom=y+height-1
      for(let g=1;g<=4;g++){
        for(let u=x;u<=right;u++){
          check(u,y-g,u,y);check(u,bottom+g,u,bottom)
        }
        for(let v=y-4;v<=bottom+4;v++){
          const near=Math.max(y,Math.min(bottom,v))
          check(x-g,v,x,near);check(right+g,v,right,near)
        }
      }
    }
    done[info.id]={w,h,marks:info.rects.length,samples,errors,firstMismatch}
    return r
  }
}
const browser=await launch()
const result={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),host:process.platform}
try{
  for(const low of [false,true]){
    const sheets={}
    for(const [id,marks]of Object.entries(art)){
      if(!marks.length)continue
      const {w,h,cells}=layout(marks,low),key=w+'x'+h
      assert(!sheets[key],'Ambiguous atlas dimensions '+key)
      sheets[key]={id,rects:[...cells.values()]}
    }
    const page=await browser.newPage({viewport:{width:1024,height:768},offline:true})
    const issues=errors(page)
    await page.addInitScript(tap,sheets)
    await page.goto(local(file)+'?qa'+(low?'&low':''))
    await page.waitForFunction(()=>window.poolQA&&document.body.dataset.ready==='1',null,{timeout:35000})
    for(const [id,k] of Object.entries(locations)){
      await page.evaluate(([id,q])=>poolQA.place(id,q.slice(0,6),q[7]||{},5,q[1]-(q[6]||0)),[id,groups[id][k]])
    }
    const rows=await page.evaluate(()=>window.bleed)
    result[low?'low':'normal']=rows
    await page.close()
    assert.deepEqual(issues,[])
    for(const {id}of Object.values(sheets))assert(rows[id],id+' atlas was not loaded')
    console.log(low?'low':'normal',Object.keys(rows).length,'sheets',Object.values(rows).reduce((a,b)=>a+b.samples,0),'samples',Object.values(rows).reduce((a,b)=>a+b.errors,0),'mismatches')
  }
}finally{
  await browser.close()
  mkdirSync(folder,{recursive:true})
  writeFileSync(folder+'/pixels.json',JSON.stringify(result,null,2))
}
for(const test of [result.normal,result.low])for(const [id,row] of Object.entries(test))assert.equal(row.errors,0,id+' bleed')
