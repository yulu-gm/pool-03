// Local contact sheet. Capture and index the same offline file the player opens.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const dest='dist/v7-m1-review'
const offline='dist/POOL-03-V7-M1.html'
const read=p=>readFileSync(p,'utf8')
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const light=JSON.parse(read('assets/v7/mall/light/manifest.json'))
assert.equal(light.quality,'final')
const build={sha256:hash(offline),signature:light.signature}
const locations={
  '喷泉大厅':{
    court:'喷泉厅 · 初始机位',reveal:'从内街入厅',mezzanine:'步桥俯瞰',basin:'停喷的水池',inside:'池壁水线',
    drip:'滴水喷嘴',clock:'壁钟',case:'帆船橱窗',windows:'内街入口',
  },
  '西门与百货':{
    westSign:'西门导视',west:'西门电话厅',operator:'投币电话',phone:'听筒和拨号盘',booth:'电话隔间',
    store:'白浪百货',cargo:'货门关闭',east:'东天井展厅',seats:'展厅座椅',runway:'天井走道',
  },
  '内街和北街':{
    prom:'中庭内街',glass:'玻璃反射',glassPan:'右移 56 厘米',glazing:'橱窗正视',extinguisher:'灭火器箱',
    avenue:'店招与吊顶',back:'回望内街',westCut:'钟表西巷',eastCut:'钟表东巷',north:'北街',stationClock:'双面停钟',
  },
  '店内':{
    lab:'冲印店 · 放大机',prints:'交件台',proof:'冲印台入口',optics:'眼镜店',chart:'视力表',
    gifts:'礼品店',disc:'唱片行',records:'试听唱机',handle:'店员衣柜入口',watch:'钟表行',
    arcade:'游艺厅',service:'机台背面',books:'滨海书店',electro:'家电行',
  },
  '后场':{
    phoneLink:'职员侧廊',westDesk:'值班工作台',disconnect:'电源开关',door:'钢门与踢板',
    alley:'送货后巷',fireDoor:'礼品店后门',pressure:'立管阀门与压力表',courtLink:'展厅补货廊',eastDesk:'收货工作台',
    stockRun:'库房通廊',deliveries:'书店后门',
  },
  '层间连接':{
    J:'J · 卸货连廊',loading:'J · 装卸门',panic:'J · 逃生推杆',K:'K · 喷泉厅扶梯',landingK:'K · 步桥尽头',
    L:'L · 东梯',M:'M · 电话厅西梯',N:'N · 百货双扶梯',landingN:'N · 地下方向',
  },
}
const events={
  '灯光和追逐':{
    street:'脚步声传来',relays:'远端开始熄灯',blackout:'备用照明',silhouette:'重新亮灯',pursuit:'内街追逐',
    hunter:'近距离追兵',bridge:'从步桥看压板',effigy:'巡游偶',freight:'压板生效',open:'货门开放',
  },
  '藏身':{
    locker:'店员衣柜内','lab-print':'冲印台下','books-wrap':'包书台下','arcade-change':'代币柜内',
  },
  '设备与水面':{
    contact:'底片未曝光',exposure:'短促曝光','record-rest':'静止唱片','record-turn':'转动唱片',
    'clock-room':'钟表柜台','clock-start':'秒针起始','clock-two':'两秒后','clock-stopped':'异响后停摆',
    pickup:'夜班 · 接听',redial:'夜班 · 回拨 041',falling:'水滴下落',impact:'触水瞬间',ripples:'水面涟漪',
  },
}
const poses=Object.values(locations).flatMap(Object.keys)
const taking=process.argv.includes('--capture')
if(taking){
  mkdirSync(dest,{recursive:true})
  const env={...process.env,POOL03_V7_URL:offline,OUT:dest,WIDTH:'1280',FINAL:'1',MODES:'tape,clean,clay'}
  // Keep the seam test's diagnostic, unpaired images outside the contact sheet.
  const run=(script,...args)=>execFileSync(process.execPath,['tools/v7/'+script+'.mjs',...args],{env,stdio:'inherit'})
  run('verify-browser','--images')
  run('capture',...poses)
  assert.equal(hash(offline),build.sha256,'Build changed during capture')
}else{
  assert.deepEqual(JSON.parse(read(dest+'/build.json')),build,'Capture the current build before re-indexing')
}
const frames=new Map()
for(const name of ['capture','gameplay','takes','devices','night','water']){
  for(const f of JSON.parse(read(dest+'/'+name+'.json'))){
    assert(!frames.has(f.file),'Duplicate '+f.file)
    frames.set(f.file,f)
  }
}
const shots=[]
for(const [group,items] of Object.entries({...locations,...events})){
  for(const [id,title] of Object.entries(items)){
    const meta={id,title,group,scene:poses.includes(id),files:{}}
    for(const view of ['tape','clean','clay']){
      const file=id+'-'+view+'.jpg',record=frames.get(file)
      assert.ok(record,'Missing '+file)
      assert.equal(record.bake,'final',file)
      assert.deepEqual(record.pose,meta.pose??record.pose,'Viewpoint changed at '+id)
      assert.deepEqual(record.size,meta.size??record.size,'Buffer changed at '+id)
      const jpg=readFileSync(dest+'/'+file)
      assert(jpg.length>8000 && jpg.readUInt16BE(0)===0xffd8 && jpg.readUInt16BE(jpg.length-2)===0xffd9,file)
      meta.pose=record.pose
      meta.room=record.room
      meta.size=record.size
      meta.files[view]=file
      frames.delete(file)
    }
    shots.push(meta)
  }
}
assert.equal(frames.size,0,'Unindexed frame: '+frames.keys().next().value)
const template=read('tools/v7/review.html')
// New capture runs can share a folder with an earlier recording. Never
// advertise a take from a different build in the contact sheet.
const film=dest+'/walkthrough'
const meta=existsSync(film+'.json') && JSON.parse(read(film+'.json'))
const clip=meta && meta.build===build.sha256 && existsSync(film+'.mp4') &&
  meta.sha256===hash(film+'.mp4') ? Math.round(meta.duration) : 0
const data=JSON.stringify({build,shots,clip}).replaceAll('<','\\u003c')
writeFileSync(dest+'/index.html',template.replace('/* EVIDENCE */',()=>data))
writeFileSync(dest+'/build.json',JSON.stringify(build,null,2)+'\n')
console.log(dest+'/index.html',shots.length,'verified triplets',build.sha256)
