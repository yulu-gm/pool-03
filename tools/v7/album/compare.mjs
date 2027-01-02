// node tools/v7/album/compare.mjs initial70 latest70 --out=../POOL-03-V7光照对照
// Keep both V7 frames in camera space. V6 has a different map and is
// shown on a separate contact sheet. Never warp it to align with V7.
import {mkdirSync,readFileSync,writeFileSync,existsSync,constants,copyFileSync,renameSync} from 'node:fs'
import {resolve,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {index} from './list.mjs'
import {study,principal,highlights} from '../main/light-study.mjs'
const [old,now,...options]=process.argv.slice(2)
const output=resolve(options.find(k=>k.startsWith('--out='))?.slice(6)||'checks/v7/comparison')
const script=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const read=n=>JSON.parse(readFileSync(n))
const hash=n=>createHash('sha256').update(readFileSync(n)).digest('hex')
assert(!['.','..','src','assets','dist','tools','checks','checks/v7'].some(d=>resolve(d)===output))
const {floors,rooms}=read('src/v7/shared/plan.json')
const links={A:'西侧楼梯',B:'档案室后梯',C:'检修梯',D:'设备梯',E:'后梯',F:'酒店南梯',J:'卸货连廊',H:'贯通电梯'}
const refs={
  startup:'lobby',desk:'pane',east:'offices',return:'yellow',archive:'shallow',
  sunlight:'pool',d3turn:'h1',d3sun2:'h2',pipe:'intake',panel:'main',bay:'bay',ramp:'shutter',
  pbx:'pbx',guest501:'passage',hallway:'passage',lamp501:'sconce',porterCourt:'gallery188',
  placard:'gallery188',bridge:'bridge',linen:'linen',front:'front',party:'party',moon:'moon',water:'moon'
}
const root='checks/v7/',legacy=read(root+'legacy/roll.json')
function get(label){
  assert(/^[a-zA-Z0-9_-]+$/.test(label))
  const base=root+label+'/',meta=read(base+'capture.json')
  const all=read(base+'measure.json'),rows=new Map(all.map(a=>[a.name,a]))
  assert.equal(rows.size,all.length)
  assert.equal(meta.shots,all.length)
  assert.deepEqual(meta.modes,['clean','dv','clay'])
  assert(meta.width===1152&&meta.height===864&&meta.profile==='default')
  return {base,meta,rows}
}
const a=get(old),b=get(now)
assert.equal(hash(b.meta.file),b.meta.sha256,'Rephotograph the current build')
if(existsSync(a.meta.file))assert.equal(hash(a.meta.file),a.meta.sha256,'Changed baseline')
if(existsSync(legacy.file))assert.equal(hash(legacy.file),legacy.sha256,'Changed reference')
const order=[],stops={}
for(const [level,room,entries] of index){
  for(const bit of entries.split('/')){
    const [name,...label]=bit.split(' ')
    stops[name]={room,level,label:label.join(' ')}
  }
}
const extra=new Set(highlights)
const main=new Set()
for(const [level,sequence] of Object.entries(study)){
  for(const name of sequence.split(' ')){
    const target=stops[name]
    assert(target&&level===target.level&&!main.has(target.room),name)
    main.add(target.room)
    order.push(name,...highlights.filter(k=>stops[k].room===target.room))
  }
}
assert.equal(main.size,50)
assert.equal(order.length,principal.length+highlights.length)
let bytes=0
const copied=new Set()
const todo=new Map()
function schedule(path,key,expected){
  assert.equal(hash(path),expected,path)
  if(copied.has(key))return
  copied.add(key)
  todo.set(key,{path,expected})
}
const takes=order.map(name=>{
  const l=a.rows.get(name),r=b.rows.get(name)
  assert(l&&r,'Missing pair '+name)
  for(const key of ['q','eye','at','pose','optic','floor','room'])assert.deepEqual(l[key],r[key],name+'/'+key)
  const {room,level,label}=stops[name],ref=refs[name]
  const title=rooms[room]?.title??(room+' '+links[room])
  assert(title&&room===l.room,name+'/'+room)
  for(const mode of a.meta.modes){
    const file=name+'-'+mode+'.png'
    schedule(a.base+file,'a/'+file,l.shots[mode])
    schedule(b.base+file,'b/'+file,r.shots[mode])
    if(ref){
      const legacyFile=ref+'-'+mode+'.png'
      schedule(root+'legacy/'+legacyFile,'v6/'+legacyFile,legacy.shots[ref][mode].hash)
    }
  }
  const values=d=>['clean','clay'].map(k=>{
    const {broad:ev,hot,peak}=d.radiance[k]
    assert(Number.isFinite(ev+peak+hot))
    return {ev,hot,peak}
  })
  return {name,ref,room,level,title,label,extra:extra.has(name),optic:r.optic,a:values(l),b:values(r)}
})
for(const sub of ['a','b','v6'])mkdirSync(output+'/'+sub,{recursive:true})
for(const [key,{path,expected}] of todo){
  const dst=output+'/'+key
  assert(resolve(path)!==dst)
  if(!existsSync(dst)||hash(dst)!==expected){
    // Prefer independent APFS clones. The fallback is byte-identical.
    if(process.platform==='darwin')execFileSync('cp',['-c',path,dst+'.stage'])
    else copyFileSync(path,dst+'.stage',constants.COPYFILE_FICLONE)
    assert.equal(hash(dst+'.stage'),expected)
    renameSync(dst+'.stage',dst)
  }
  bytes+=readFileSync(path).length
}
const page={takes,levels:Object.keys(study).map(id=>[id,floors[id]?.name??'楼梯与连廊']),
  previous:a.meta.sha256,current:b.meta.sha256,legacy:legacy.sha256,browser:b.meta.browser}
const html=script('./compare.html').replace('/*GALLERY*/',JSON.stringify(page).replaceAll('<','\\u003c'))
writeFileSync(output+'/index.html',html)
writeFileSync(output+'/capture.json',JSON.stringify({...page,files:[...todo].map(([file,r])=>[file,r.expected])}))
console.log(relative('.',output),page.current,takes.length,copied.size,Math.round(bytes/10485.76)/100+' MiB')
