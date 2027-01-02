// Build a file:// review book without re-encoding any captured framebuffer.
// node tools/v7/review.mjs review --album
// node tools/v7/album.mjs review [--out=checks/v7/book]
import {execFileSync} from 'node:child_process'
import {renameSync,constants,copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {index} from './album/list.mjs'
import {reel} from './reel.mjs'

const args=process.argv.slice(2)
const label=args.find(v=>!v.startsWith('--'))||'review'
assert(/^[\w-]+$/.test(label),'Expected a label in checks/v7')
const folder='checks/v7/'+label
const out=resolve(args.find(v=>v.startsWith('--out='))?.slice(6)||'checks/v7/book')
assert(!['.','..','dist','src','assets'].some(p=>out===resolve(p)),'Supply a review folder')
const read=p=>readFileSync(p,'utf8')
const digest=b=>createHash('sha256').update(b).digest('hex')
const {floors,rooms,links}=JSON.parse(read('src/v7/shared/plan.json'))
const capture=JSON.parse(read(folder+'/capture.json')),records=JSON.parse(read(folder+'/measure.json'))
assert(capture.extended&&capture.complete&&capture.modes.length===3&&capture.width*3===capture.height*4,'Incomplete or non-4:3 reel')
const takes=new Map(reel(true).map(t=>[t.name,t]))
const seen=new Set(),byName=new Map(records.map(t=>[t.name,t]))
assert(records.length===takes.size&&records.length===capture.shots)
const optical={dv:'DV',clean:'无滤镜',clay:'白模'}
const book={capture,levels:[],rooms:[],shots:[]}
for(const key of [...Object.keys(floors).filter(k=>!k.startsWith('M')),'links']){
  book.levels.push({id:key,title:floors[key]?.name??'楼梯与连廊'})
}
assert.equal(book.levels.length,7)
const linksTitle={A:'西侧楼梯',B:'档案室后梯',C:'检修梯',D:'设备梯',E:'后梯',F:'酒店南梯',J:'卸货连廊',H:'贯通电梯'}
mkdirSync(out+'/images',{recursive:true})
let bytes=0
for(const [level,id,text] of index){
  const link=links[id]
  const title=rooms[id]?.title??(id+'  '+linksTitle[id])
  const connects=link?link.a.f+' ↔ '+link.b.f:''
  const room={id,level,title,connects,first:book.shots.length,count:0}
  assert(title&&book.levels.some(l=>l.id===level))
  assert(level===(link?'links':rooms[id].f))
  book.rooms.push(room)
  for(const item of text.split('/')){
    const cut=item.indexOf(' '),name=item.slice(0,cut),caption=item.slice(cut+1)
    assert(caption&&!seen.has(name)&&takes.has(name)&&byName.has(name),'Bad or missing take '+name)
    const m=byName.get(name),take=takes.get(name)
    assert(m.room===id,name+' reached '+m.room+' instead of '+id)
    for(const [k,v] of Object.entries(take))assert.deepEqual(m[k],v,name+' changed '+k)
    const {centre,angles,zoom,vfov}=m.optic
    assert(centre.length===3&&angles.length===3&&[...centre,...angles,zoom,vfov,m.at].every(Number.isFinite),name+' optical pose')
    const lens=centre.map(x=>+x.toFixed(3))
    const turn=angles.map(x=>+(x*180/Math.PI).toFixed(2))
    const extra=id==='J'?'西门外为商场接口占位区':connects
    const shot={id:name,level,room:id,caption,title,extra,lens,turn,zoom,vfov,at:m.at,triangles:m.triangles,calls:m.calls,floor:m.floor}
    const unique=new Set()
    for(const mode of Object.keys(optical)){
      const file=name+'-'+mode+'.png'
      const b=readFileSync(folder+'/'+file)
      const sum=digest(b)
      assert.equal(sum,m.shots[mode],file+' has changed on disk')
      assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[capture.width,capture.height])
      unique.add(sum)
      const dest=out+'/images/'+file
      if(!existsSync(dest)||digest(readFileSync(dest))!==sum){
        const stage=dest+'.stage',source=folder+'/'+file
        if(process.platform==='darwin')execFileSync('cp',['-c',source,stage])
        else copyFileSync(source,stage,constants.COPYFILE_FICLONE)
        assert.equal(digest(readFileSync(stage)),sum,'Image copy changed '+file)
        renameSync(stage,dest)
      }
      bytes+=b.length
    }
    assert.equal(unique.size,3,name+' duplicated render mode')
    seen.add(name);room.count++;book.shots.push(shot)
  }
}
assert.equal(seen.size,records.length)
assert.deepEqual(new Set([...Object.keys(rooms),...Object.keys(links)]),new Set(book.rooms.map(r=>r.id)))
const template=read('tools/v7/album/layout.html')
const markup=template.replace('/*STYLE*/',()=>read('tools/v7/album/style.css'))
  .replace('/*DATA*/',()=>JSON.stringify(book).replaceAll('<','\\u003c'))
  .replace('/*VIEW*/',()=>read('tools/v7/album/view.js'))
writeFileSync(out+'/index.html',markup)
writeFileSync(out+'/capture.json',JSON.stringify({capture,records},null,2))
console.log(out,'·',records.length,'stations ·',seen.size*3,'verified PNGs ·',(bytes/1048576).toFixed(1),'MiB ·',capture.sha256)
