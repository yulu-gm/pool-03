// node work/maps/study-h/progression-test.mjs
// Headless model check of the map's choice graph, not physical collision or UI.
import assert from 'node:assert/strict'
import {data} from './revision.js'
import {initial,choices,advance,pass,verified,levelOf,evidence} from './caseflow.js'

function walk(line,s=initial()){
 for(const step of line.split(' ')) s=advance(s,step)
 return s
}
function refuse(s,...keys){
 for(const key of keys)assert.throws(()=>advance(s,key),/Unreachable choice/)
}
function finish(line,s){
 const f=walk(line,s).flags
 assert(f.done && f.master && f.badge && verified(f),line)
 return f
}
const hub=walk('fold garage power up')
refuse(initial(),'north','short','high','finish')
refuse(walk('garage'),'mall')
refuse(hub,'short')
const upstairs=advance(hub,'north')
assert.deepEqual(upstairs.via,['gate','back'])
refuse(upstairs,'office')
assert.deepEqual(walk('paper office',upstairs).via,['pbx','stair'])
assert.deepEqual(walk('paper office short',upstairs).via,['stair','pbx'])
assert.deepEqual(advance(upstairs,'returnD').via,['back','gate'])

// The moon pool can be investigated before any dated recording. Visit it
// twice, then use the switchboard as the only independent source.
const early=walk('hotel mirror pool00 badge desk05',upstairs)
refuse(early,'finish')
const both=walk('pool00 master desk05',early)
refuse(both,'finish')
assert(!verified(both.flags))
const paper=finish('backF paper hotel finish',both)
assert(paper.paper&&!paper.record&&!paper.call)

// The closed archive and the one-way room must each retain a way out.
const wet=walk('pool archive')
refuse(wet,'garage','north','pool')
assert.equal(advance(wet,'high').at,'deck')
assert.equal(walk('copy garage',wet).at,'pipe')
const slip=walk('shadow miss shadow slip')
assert.deepEqual(choices(slip).map(a=>a.key),['dispatch','out'])
const night=walk('dispatch',slip)
assert.equal(night.at,'sorting')
refuse(night,'out','returnN','returnM')
refuse(walk('repair returnN',night),'return','redial')
refuse(walk('repair returnN east film downE',night),'return','redial')
assert.equal(walk('garage power mall return').at,'ramp')
assert.equal(walk('repair returnN east film downE call redial',night).at,'desk')
refuse(walk('pool drain deep'),'waterdoor')
assert.equal(walk('garage power up pool drain deep waterdoor').at,'linen')
assert.equal(advance(slip,'out').at,'cloth')
assert(slip.flags.night)
refuse(walk('shadow miss'),'slip')
const pool=walk('pool tape')
refuse(pool,'tracks')
assert(walk('drain tracks',pool).via.includes('well'))
assert.deepEqual(walk('drain tracks archive',pool).via,['lane','columns','deck','wet'])
const preview=walk('garage power record')
assert(preview.flags.preview&&!verified(preview.flags))
const record=finish('up pool tape west garage record up north hotel mirror pool00 master badge desk05 finish',preview)
assert(record.record&&!record.paper&&!record.call)

// Both mall branches terminate at Store; the detour cannot borrow the door
// even for one transition. Missing the opening does not consume the event.
const crossing=walk('garage power mall roller')
assert.deepEqual(advance(crossing,'through').via,['foam','store'])
assert.deepEqual(advance(crossing,'bypass').via,['foam','prom','store']
)
const back=walk('garage power mall east film downE roller')
assert.deepEqual(advance(back,'through').via,['store','foam'])
assert.deepEqual(advance(back,'bypass').via,['store','prom','foam'])
assert.equal(walk('bypass call',back).flags.call,1)
assert.equal(walk('through call',back).flags.call,1)
assert.deepEqual(walk('garage power mall cinema downE').via,['promenade','eastLink','east'])
assert.equal(walk('bypass roller through',crossing).flags.roller,2)
const phone=walk('bypass market repair returnN cinema film downE call',crossing)
assert.deepEqual(walk('bypass market repair returnN',crossing).via,['parcel','escalator','store'])
const call=finish('return up north hotel mirror pool00 badge master desk05 finish',phone)
assert(call.call&&!call.paper&&!call.record)
const unfiled=walk('garage power mall east film downK call')
assert(unfiled.flags.call&&!unfiled.flags.repair)
const recommended=[]
let guide=initial()
while(!guide.flags.done){
 assert(recommended.length<100,'Recommended route cycles: '+recommended.join(' '))
 const {key}=choices(guide)[0]
 recommended.push(key)
 guide=advance(guide,key)
}
console.log('Recommended route:',recommended.length,'choices;',recommended.join(' '))

// Hold the complete flag vector in one integer. Every state below is an
// exact pair of (room, flags). Visit history and narrative text are outputs
// of advance(), never inputs to choices(). Guard that premise in the proxy.
const rooms=Object.keys(levelOf)
const bits={shadow:3,roller:12}
for(const name of ['copy','fold','power','drain','preview','film','view','mirror','done',...evidence.map(e=>e[0])]){
 assert(!(name in bits)&&Object.keys(bits).length<29,name)
 bits[name]=1<<(Object.keys(bits).length+2)
}
const keys=Object.keys(bits)
function unpack(code){
 const flags={}
 for(const k of keys)if(code&bits[k])flags[k]=(code&bits[k])/(bits[k]&-bits[k])
 return flags
}
function pack(flags){
 let code=0
 for(const [k,n] of Object.entries(flags)){
  const mask=bits[k],value=(mask&-mask)*n
  assert(mask&&Number.isInteger(n)&&n>0&&(mask&value)===value,k+' '+n)
  code|=value
 }
 return code
}
const traversed=new Set(),seenKeys=new Set(),routed=new Set()
function checkPath(at,flags,a){
 const p=a.path
 for(const id of p)routed.add(id)
 assert.equal(p[0],at,a.key)
 assert.equal(p.at(-1),a.dest,a.key)
 let link=''
 for(let i=1;i<p.length;i++){
  const u=p[i-1],v=p[i]
  if(a.rift&&i===p.length-1){
    const rules={dispatch:['ghost','sorting',flags.night],redial:['phone','desk',flags.call&&flags.night&&!flags.power],waterdoor:['abyss','linen',flags.power&&flags.drain]}
    const [x,y,on]=rules[a.key]
    assert(on&&x===u&&y===v&&u===a.anchor&&!a.link)
    return
  }
  const e=data.edges.find(([x,y])=>x===u&&y===v||x===v&&y===u)
  assert(e,a.key+' '+u+'→'+v)
  const [x,y,k]=e
  assert(pass(x,y,k,flags,u),a.key+' blocked: '+u+'→'+v)
  if(levelOf[u]!==levelOf[v]){
   assert(k&&i===p.length-1,a.key+' crosses floors before ending')
   link=k
   traversed.add(k+':'+u+'→'+v)
  }else assert(!k)
  // Independent gate oracle: a permissive regression in pass() must fail.
  if(k==='D'||x+y==='bayramp')assert(flags.power)
  if(k==='E')assert(flags.paper)
  if(k==='H')assert(flags.mirror)
  if(x+y==='ghosthall')assert(u==='hall'&&flags.shadow===1)
  if(x+y==='ghostcloth')assert(u==='ghost')
  if(x+y==='copywet')assert(flags.copy)
  if(x+y==='welllane')assert(flags.drain)
  if(x+y==='foamstore')assert(flags.roller===1&&a.key==='through')
 }
 assert.equal(a.link,link)
 assert.equal(a.anchor,link?p.at(-2):p.at(-1))
}
// A local transition table depends on a small subset of the flags. Cache
// choices by the bits actually read, expanding the mask on newly seen
// branches. A new bit invalidates the old table, not any visited states.
const tables=rooms.map(()=>({mask:0,cache:new Map()}))
let compiled=0
function actions(room,code){
 const table=tables[room]
 const cached=table.cache.get(code&table.mask)
 if(cached)return cached
 const at=rooms[room],values=unpack(code)
 let mask=table.mask
 const flags=new Proxy(values,{
  get(obj,k){assert(Object.hasOwn(bits,k),'Unknown flag '+String(k));mask|=bits[k];return obj[k]},
  has(){throw Error('Unexpected flag lookup')},
  ownKeys(){throw Error('Unexpected flag enumeration')}
 })
 const state=new Proxy({at,flags},{
  get(obj,k){assert(Object.hasOwn(obj,k),'Unexpected state field '+String(k));return obj[k]}
 })
 const list=choices(state)
 assert.equal(list.length===0,!!flags.done,'Stuck at '+at+' '+JSON.stringify(values))
 assert.equal(new Set(list.map(a=>a.key)).size,list.length)
 const routes=list.map(a=>{
  checkPath(at,flags,a)
  seenKeys.add(a.key)
  if(a.key==='finish')assert(flags.master&&flags.badge&&verified(flags))
  const next=advance({...initial(),at,flags:values,visited:[at]},a.key)
  assert.deepEqual(next.via,a.path)
  assert.equal(next.at,a.dest)
  assert.deepEqual(next.flags,{...values,...a.change})
  const target=rooms.indexOf(next.at)
  assert(target>=0)
  const writeMask=Object.keys(a.change).reduce((b,k)=>b|bits[k],0)
  return {target,clear:~writeMask,set:pack(a.change)}
 })
 if(mask!==table.mask){table.mask=mask;table.cache.clear()}
 table.cache.set(code&mask,routes)
 compiled++
 return routes
}

// Tarjan's SCC algorithm. A closed component with no exit and no "done"
// state is a softlock even if there are many choices inside the component.
// The stack holds only open components. Store the discovery number on the
// room row of each flag vector, with -1 meaning a component has been popped.
const rows=new Map(),stack=[]
let count=0,edges=0,components=0,ends=0
function visit(room,code,row){
 const order=++count
 row[room]=order
 let low=order
 const here={room,row,escape:false}
 stack.push(here)
 const options=actions(room,code)
 edges+=options.length
 for(let i=0;i<options.length;i++){
  const {target,clear,set}=options[i]
  const next=(code&clear)|set
  let dest=row
  if(next!==code){
   dest=rows.get(next)
   if(!dest){dest=new Int32Array(rooms.length);rows.set(next,dest)}
  }
  const back=dest[target]||visit(target,next,dest)
  if(dest[target]<0)here.escape=true
  else low=Math.min(low,back)
 }
 if(low===order){
  components++
  let item,escape=false
  do{
   item=stack.pop()
   item.row[item.room]=-1
   escape||=item.escape
  }while(item!==here)
  if(!escape){
   if(!(code&bits.done))assert.fail('Softlock at '+rooms[room]+': '+JSON.stringify(unpack(code)))
   ends++
  }
 }
 return low
}
const root=initial(),word=pack(root.flags)
rows.set(word,new Int32Array(rooms.length))
visit(rooms.indexOf(root.at),word,rows.get(word))
assert.equal(stack.length,0)
assert(ends>0)
for(const [a,b,k] of data.edges)if(k){
 assert(traversed.has(k+':'+a+'→'+b),'Unused '+k+' from '+a)
 assert(traversed.has(k+':'+b+'→'+a),'Unused '+k+' from '+b)
}
// Separately check the UI's default suggestion from *every* reachable state,
// not just the initial scene. Reuse the completed SCC rows as memo tables.
function suggested(room,code,row){
 const n=row[room]
 if(n>0)return n
 if(!n)assert.fail('Suggested route loops at '+rooms[room]+': '+JSON.stringify(unpack(code)))
 row[room]=0
 const first=actions(room,code)[0]
 if(!first)return row[room]=1
 const next=(code&first.clear)|first.set
 return row[room]=suggested(first.target,next,rows.get(next))+1
}
let longest=0
for(const [code,row] of rows)for(let i=0;i<row.length;i++){
 if(row[i]===-1)longest=Math.max(longest,suggested(i,code,row)-1)
}
console.log({states:count,transitions:edges,flagVectors:rows.size,components,terminals:ends,choices:seenKeys.size,crossings:traversed.size,compiled,longestSuggestion:longest})
console.log('Rooms outside narrative routes:',rooms.filter(r=>!routed.has(r)).join(' '))
console.log('All reachable states have a legal continuation to the ending.')
