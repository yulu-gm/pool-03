// Read the same pieces of carpet from opposite directions. Reversal
// belongs to the pile. The diffuse illumination must stay on the floor.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {launch,local,errors} from '../browser.mjs'
import {modules} from '../import.mjs'
import {installMeter} from './linear.mjs'
import {shots,groups} from '../cameras.mjs'
const {floor}=await modules("import {frame} from './src/v7/shared/world';export const floor=frame('L0')")
const args=process.argv.slice(2),low=args.includes('--low'),win=args.includes('--win')
const label=args.find(x=>x.startsWith('--out='))?.slice(6)||('pile'+(low?'-low':win?'-win':''))
assert(/^[\w-]+$/.test(label))
const target=args.find(x=>x.startsWith('--target='))?.slice(9)||'dist/POOL-03-V7.html'
const dir='checks/v7/'+label
mkdirSync(dir,{recursive:true})
const cells=Object.fromEntries([.61,.844,1.11,1.349,1.741,2.104].map((z,i)=>['strip'+i,[-1.62,.001,z,9]]))
const X=-12.30+.6096*6
const setup={
  arrival:[shots.desk,{lit:[-11.04,.001,1.77,8],wall:[-6.15,1.57,4.41,8]}],
  east:[[-4.55,1.61,1.20,-1.62,.001,1.20],cells],
  west:[[1.31,1.61,1.20,-1.62,.001,1.20],cells],
  ballast:[groups.L0.ballast,{new:[X+.132,3.085,1.2,6],spent:[X-.132,3.085,1.2,6]}],
  empty:[[-12.31,1.62,3.35,-12.30,3.085,1.21],{dead:[-12.433,3.085,1.2,6]}]
}
const browser=await launch()
try{
  const p=await browser.newPage({viewport:{width:1152,height:864},offline:true})
  const issues=errors(p)
  if(win)await p.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await p.goto(local(target)+'?qa'+(low?'&low':''))
  await p.waitForFunction(()=>window.poolQA)
  await p.evaluate(installMeter)
  const result={}
  for(const [id,[q,points]] of Object.entries(setup)){
    const targets=Object.fromEntries(Object.entries(points).map(([name,[x,y,z,r]])=>[name,[...floor.world(x,y,z),r]]))
    for(const mode of ['clean','clay']){
      const data=await p.evaluate(async([q,mode,targets,art])=>{
        if(mode==='clean')await poolQA.place('L0',q,{},5,q[1])
        poolQA.draw(mode)
        const {projection:m}=poolQA.sensorInput()
        const patches={}
        for(const [name,[x,y,z,r]] of Object.entries(targets)){
          const part=i=>x*m[i]+y*m[i+4]+z*m[i+8]+m[i+12]
          const u=576*(1+part(0)/part(3)),v=432*(1-part(1)/part(3))
          patches[name]=[u-r,v-r,u+r,v+r]
        }
        return {sample:inspectLight(patches),png:art?poolQA.image():null}
      },[q,mode,targets,args.includes('--images')])
      if(data.png)writeFileSync(dir+'/'+id+'-'+mode+'.png',Buffer.from(data.png.split(',')[1],'base64'))
      result[id+'_'+mode]=data.sample
      const s=data.sample
      assert.equal(s.hot,0)
      console.log(id,mode,...Object.values(s.patch).map(v=>v.mean))
    }
  }
  writeFileSync(dir+'/meter.json',JSON.stringify(result,null,2))
  assert.deepEqual(issues,[])
  if(!args.includes('--survey')){
    const l=result.ballast_clean.patch
    const dead=result.empty_clean.patch.dead.mean
    assert(l.new.mean>l.spent.mean*3&&l.spent.mean>dead*.68&&dead>.003,'black or unpaired diffuser')
    // Both samples clear the edge of the insert starting at z=1.29.
    for(const id of ['strip1','strip2']){
      const clean=result.east_clean.patch[id].mean/result.west_clean.patch[id].mean
      const clay=result.east_clay.patch[id].mean/result.west_clay.patch[id].mean
      assert(id==='strip1'?clean>1.09:clean<.91,id+' pile failed to reverse '+clean)
      assert(Math.abs(1-clay)<.08,id+' illumination moved '+clay)
    }
  }
}finally{await browser.close()}
