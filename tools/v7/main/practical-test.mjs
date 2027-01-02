// The ordinary boots, exercise profile, lift and stairs all run through
// the real scene loader. Compare the pre-CCD image before advancing time.
import {launch,local,errors} from '../browser.mjs'
import {reel,prepareTake} from '../reel.mjs'
import {principal} from './light-study.mjs'
import {installMeter} from './linear.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
const args=process.argv.slice(2),low=args.includes('--low'),all=args.includes('--all')
const folder='checks/v7/bodyLight'+(low?'-low':'')
mkdirSync(folder,{recursive:true})
const browser=await launch()
try{
  const page=await browser.newPage({viewport:{width:960,height:720},offline:true})
  const failed=errors(page)
  if(args.includes('--win'))await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{get:()=>'Win32'}))
  await page.goto(local('dist/POOL-03-V7.html')+'?qa'+(low?'&low':''))
  await page.waitForFunction(()=>window.poolQA,null,{timeout:40000})
  await page.evaluate(installMeter)
  const stations=all?[...principal,'sillH','roofH','panelH','returnH','reserveLight','underC','treadA','beam08']:'east pipe pbx lock hallway arrival00 carH roofH crossJ switchbackC moon back treadA reserveLight'.split(' ')
  const extra=[{"name":"stampB","floor":"B−2","q":[24.26,1.58,0.354,25.38,0.031,0.356,0,{"power":1,"l0C":1}]},{"name":"reserveB","floor":"B−2","q":[24.26,1.58,0.354,25.38,0.031,0.356,0,{}]},{"name":"stripB","floor":"B−2","q":[22.17,1.58,0.354,21.23,0.031,0.33,0,{"power":1,"l0C":1}]},{"name":"lobe501","floor":"H+2","q":[-22.52,1.58,7.09,-21.38,0.03,7.1]},{"name":"step501","floor":"H+2","q":[-22.79,0.94,7.21,-21.86,0.03,7.19]},{"name":"sconcePost","floor":"H+2","q":[-24.213,1.58,8.4,-24.94,0.5,6.061]},{"name":"step04","floor":"P−1","q":[8.96,1.58,11.83,8.946,0.036,13.04]},{"name":"station04","floor":"P−1","q":[4.13,1.58,12.91,5.37,0.057,12.94]},{"name":"lampEast","floor":"L0","q":[6.36,1.56,1.221,7.73,0.014,1.221]},{"name":"farEast","floor":"L0","q":[6.36,1.56,1.221,3.73,0.014,1.221]}]
  if(!all&&args.includes('--focus'))stations.length=0
  stations.push(...extra.map(t=>t.name))
  const shots=[]
  for(const t of [...reel(true),...extra]){
    if(!stations.includes(t.name))continue
    const s=await page.evaluate(prepareTake,t)
    const rows=await page.evaluate(async({name,save})=>{
      const a=window.poolQA
      const shot=(v)=>{
        a.practical(v)
        const s=a.draw('clean')
        let pixels
        const m=inspectLight({},false,(p)=>{pixels=p})
        return {s,hot:m.hot,p:pixels,g:s.gpu,photo:save?a.image():null}
      }
      const initial=a.state(),rows=[]
      for(const pitch of [null,-1.04]){
        if(pitch!==null)a.point({yaw:initial.pose.yaw,pitch})
        a.draw('clean');a.draw('clean')
        const base=shot(false),lit=shot(true)
        let hi=0,affected=0,bright=0,shade=0,rise=0,total=0
        for(let i=1;i<base.p.length;i+=4){
          const old=base.p[i],d=old-lit.p[i]
          if(old>.01&&d/old>hi)hi=d/old
          affected+=+(d>.002&&d>.045*old)
          bright+=+(d>.02)
          total+=old
          shade+=d
          if(-d>rise)rise=-d
        }
        const cast=lit.s.localCast
        rows.push({name,pitch,owner:cast?.owner??'',n:cast?.views??0,affected,bright,hi:+hi.toFixed(4),loss:+(shade/total).toFixed(5),
          rise,hot:lit.hot,delta:lit.g.calls-base.g.calls,poly:lit.g.triangles-base.g.triangles,
          clock:initial.time===lit.s.time,programs:lit.s.programs-base.s.programs,photo:lit.photo})
      }
      return rows
    },{name:t.name,save:args.includes('--images')&&args.includes(t.name)})
    for(const r of rows){
      if(r.photo)writeFileSync(folder+'/'+r.name+(r.pitch===null?'':'-foot')+'-clean.png',Buffer.from(r.photo.split(',')[1],'base64'))
      delete r.photo
      assert(r.clock&&r.n>=0&&r.n<=(low?0:4))
      assert.equal(r.delta,+!!r.n)
      assert.equal(r.poly,1775*r.n)
      assert.equal(r.rise,0,r.name+' gained light')
      assert.equal(r.hot+r.programs,0,r.name+' changed programs or clipped')
      assert(r.loss>=0&&r.loss<.61&&r.hi<.941)
      if(low)assert.equal(r.loss+r.affected,0)
      shots.push(r)
      console.log([r.name,r.pitch===null?'rest':'look',r.owner||'-',r.n,r.affected,r.bright,r.hi,r.loss,r.rise,r.hot,r.delta,r.poly].join(' '))
    }
  }
  writeFileSync(folder+'/survey.json',JSON.stringify(shots,null,2))
  assert.equal(shots.length,stations.length*2)
  if(!low){
    const by=(name,down=false)=>shots.find(t=>t.name===name&&!!t.pitch===down)
    for(const name of ['stampB','stripB','lobe501','step501','step04','station04','lampEast']){
      assert(by(name).affected>4500&&by(name).loss>.006,'Absent receiver '+name)
    }
    assert(by('reserveB').loss<by('stampB').loss*.05)
    assert(by('farEast').loss<by('lampEast').loss*.25)
    if(all||!args.includes('--focus')){
      for(const zone of ['L0','P−1','B−2','N+1','H+2','00','flights','J','lift']){
        assert(shots.some(t=>t.owner===zone&&t.loss>.001&&t.affected>1000),'Missing contribution '+zone)
      }
      assert(by('reserveLight',true).affected>3200,'Lost backup branch')
    }
  }
  assert.deepEqual(failed,[])
}finally{await browser.close()}
