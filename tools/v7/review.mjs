// Local contact sheet. Capture and index the same offline file the player opens.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, existsSync, mkdtempSync, renameSync, rmdirSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { verifyTake } from './mall/take.mjs'

const dest='dist/v7-m2-review'
const offline='dist/POOL-03-V7-M2.html'
const read=p=>readFileSync(p,'utf8')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const hash=p=>digest(readFileSync(p))
const locations={
  '二层 · 票房':{
    marquee:'临空商廊 · 电影招牌', foyer:'售票前厅', tickets:'二号窗口', wicket:'对讲器和票槽',
    kettle:'爆米花机', admissions:'检票入口', trap:'隔光墙', usher:'引座台',
  },
  '二层 · 放映':{
    cinema:'末排看银幕',stalls:'西侧过道',velvet:'座椅和扶手',aisle:'中间阶梯',orchestra:'从幕前回望',
    spools:'双机放映间',projectionist:'放映机一号',film:'倒数片头',
    lobbyExit:'散场门', lobbyOut:'散场廊',vault:'拷贝库',cans:'倒片机',
  },
  '二层 · 商户与楼梯':{
    gallery:'公共廊',landing2K:'K · 二层回桥', westVest:'西端食街', food:'美食广场',
    warming:'保温柜',cooler:'冰品冷柜',kitchen:'后厨备餐台',cooktop:'铁板煎台',banquette:'卡座与餐桌',
    diner:'家庭餐厅',pantry:'餐厅侧廊', timeclock:'消防管与考勤钟', eastLobby:'东梯前室',studio:'婚纱影楼',
    tripod:'影楼座机',samples:'选片台',landing2L:'L · 二层落点',
  },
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
  '二层 · 试片与倒影':{
    'proof-reader':'影楼 · 翻起相架','house-ready':'场灯未暗',employee:'试片 · 售票员',
    'third-bell':'第三声铃','second-show':'重放 · 换人','screen-light':'放映光路','house-dark':'放映中的观众席',
    'running-reel':'一号机走片',changeover:'二号机走片',
  },
  '二层 · 提前半拍':{
    'first-59':'首映 · 第 59 帧','again-59':'重放 · 第 59 帧',
    'first-65':'首映 · 第 65 帧','again-65':'重放 · 第 65 帧',
    reach:'首映 · 铃响前','other-hand':'重放 · 铃响前',
    'first-75':'首映 · 第三铃','again-75':'重放 · 第三铃',
    'first-87':'首映 · 贴耳','again-87':'重放 · 贴耳',
    receiver:'首映 · 回望',witness:'重放 · 玻璃内的拍摄者',
  },
  '二层 · 散场与藏身':{
    'house-relays':'由西向东熄灯','last-pair':'剩下两盏','trap-approach':'暗廊来人','side-step':'西侧登阶',
    'on-the-rake':'追上阶梯','centre-step':'中间过道落脚','west-aisle':'西侧平路 · 迎面',
    'cross-aisle':'银幕前横过道 · 回望','east-aisle':'东侧平路 · 散场门',
    'film-coat':'引座员更衣柜','reel-locker':'拷贝库铁柜','kitchen-prep':'备餐长台下','proof-table':'选片台下',
  },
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
const takes=[
  ['first-59','again-59',59],['first-65','again-65',65],['reach','other-hand',74],
  ['third-bell','second-show',75],['first-75','again-75',75],
  ['first-87','again-87',87],['receiver','witness',109]
]

// Bind the exact JPEG bytes and the live camera / event records to this
// capture. A replacement frame can be a perfectly decodable 1280×960 JPEG.
export function inspectStills(media){
  const seal=createHash('sha256'),frames=new Map()
  for(const name of ['capture','gameplay','takes','devices','night','water','upper']){
    const data=media(name+'.json')
    seal.update(digest(data))
    for(const f of JSON.parse(data)){
      assert(!frames.has(f.file),'Duplicate '+f.file)
      frames.set(f.file,f)
    }
  }
  // Two passes of the same reel. Compare the frame number inside each
  // screening, never the unrelated wall clock of the two captures.
  for(const [first,again,n] of takes){
    const a=frames.get(first+'-clean.jpg'),b=frames.get(again+'-clean.jpg')
    assert.deepEqual([a.gate.take,b.gate.take],['first','repeat'])
    assert.deepEqual([a.gate.frame,b.gate.frame],[n,n])
    assert.deepEqual([a.pose,a.eye,a.zoom],[b.pose,b.eye,b.zoom],'Mismatched projection views '+first)
  }
  const shots=[]
  for(const [group,items] of Object.entries({...locations,...events})){
    for(const [id,title] of Object.entries(items)){
      const files={},seen=new Set()
      // Measurements of the finished pixels and reflection flags differ
      // by mode. The eye, actors, cues and projector clock must be frozen.
      let first
      for(const view of ['tape','clean','clay']){
        const file=id+'-'+view+'.jpg',record=frames.get(file)
        assert.ok(record,'Missing '+file)
        assert.equal(record.bake,'final',file)
        assert.deepEqual(record.size,[1280,960],'Unexpected internal render size '+file)
        const {file:filename,view:mode,wet,polish,treads,mask,...state}=record
        if(mode!==undefined)assert.equal(mode,view,filename)
        first??=state
        assert.deepEqual(state,first,'Viewpoint or event changed at '+file)
        const jpg=media(file)
        assert(jpg.length>8000 && jpg.readUInt16BE(0)===0xffd8 && jpg.readUInt16BE(jpg.length-2)===0xffd9,file)
        const sha=digest(jpg)
        assert(!seen.has(sha),'Duplicate mode at '+file)
        seen.add(sha)
        seal.update(sha)
        files[view]=file
        frames.delete(file)
      }
      const {pose,room,size}=first
      const pair=takes.find(([a,b])=>id===a||id===b)
      shots.push({id,title,group,scene:poses.includes(id),files,pose,room,size,...pair&&{pair}})
    }
  }
  assert.equal(frames.size,0,'Unindexed frame: '+frames.keys().next().value)
  return {shots,stills:seal.digest('hex')}
}

// Match the two copies of the walk before packing, without running the
// page or requiring the current checkout's route template or geometry.
export function verifyFilmRecord(film,route){
  verifyTake(film)
  assert.equal(digest(route),film.routeHash,'Route does not match the recorded take')
  const {plan,trackLog,rooms,transitions,bells,duration,dist,closest,sha256}=film
  assert(plan.rooms.length===12 && plan.cover.length===4,'Incomplete route survey')
  assert(film.projection===true && film.escape===true,'Incomplete screening or escape')
  assert([film.peak,film.worst,dist].every(Number.isFinite) && film.peak>=dist/duration && film.worst>=0,
    'Invalid walking statistics')
  for(const events of [rooms,transitions]){
    let previous=0
    for(const [t,id] of events){
      assert(Number.isFinite(t) && t>=previous && t<=duration && id!=='caught','Invalid walk event')
      previous=t
    }
  }
  let last,visibleSamples=0
  for(const point of trackLog){
    const [wall,t,x,z,,metres,hx,hz,inFrame]=point
    assert(point.every(Number.isFinite) && (point.length===6||point.length===9),'Bad route sample')
    assert(wall>=0 && wall<=film.elapsed+.00001 && t>=0 && t<=duration && metres>=0,'Bad route clock')
    if(point.length===9){
      assert(inFrame===0 || inFrame===1,'Invalid pursuer visibility flag')
      if(inFrame){
        // closest uses every draw. The sparser route can miss that minimum
        // but cannot beat it, except for rounding both positions to 10 µm.
        assert(Math.hypot(hx-x,hz-z)+.00002>=closest,'Inconsistent on-camera pursuer distance')
        visibleSamples++
      }
    }
    if(last){
      const step=metres-last[5]
      // Positions and both clocks are rounded to five decimal places.
      assert(wall>last[0] && t>=last[1] && step>=0,'Route moved backwards in time or distance')
      assert(Math.hypot(x-last[2],z-last[3])<=step+.00003 && step<=(t-last[1])*film.peak+.00006,
        'Impossible route step at '+t)
    }
    last=point
  }
  assert(visibleSamples>0,'Missing on-camera pursuer samples')
  // The first and last draws are always sampled. At least half of the
  // intervals took the reported median or longer (rounded to 0.01 ms).
  const span=1000*(last[0]-trackLog[0][0]),n=film.frames-1
  const {p50,max,over50}=film.drawIntervalsMs
  assert((p50-.005)*Math.ceil(n/2)<=span+.011 && (max+.005)*n>=span-.011,'Draw count conflicts with route clocks')
  const spike=film.longestDrawInterval
  assert(Number.isInteger(over50) && over50>=0 && over50<=n && (over50>0)===(spike.ms>50),
    'Invalid count of long draws')
  // Older takes have only the simulation stamp. New ones also carry a
  // millisecond-rounded recording stamp and the last visible load phase.
  if('wallAt' in spike || 'lastLoadPhase' in spike){
    const before=trackLog.findLast(([wall])=>wall<spike.wallAt-.001)??trackLog[0]
    const after=trackLog.find(([wall])=>wall>spike.wallAt+.001)??last
    assert(Number.isFinite(spike.wallAt) && Number.isFinite(spike.at) && typeof spike.lastLoadPhase==='string' &&
      spike.wallAt>=trackLog[0][0]-.001 && spike.wallAt<=last[0]+.001 &&
      spike.at>=before[1]-.001 && spike.at<=after[1]+.001,'Longest draw clocks disagree')
  }
  const trace={plan,trackLog,rooms,transitions,bells,duration,dist,closest,sha256}
  const payload=JSON.stringify(trace).replaceAll('<','\\u003c')
  assert(route.includes('const {'+Object.keys(trace).join(',')+'}='+payload),'Route page and recording log disagree')
}

// The archive and an extracted copy use the same check, independent of
// the working tree's game, light maps and any previous captures.
export function verifyReview(game,media,withFilm){
  const build=JSON.parse(media('build.json'))
  assert.equal(digest(game),build.sha256,'Game and gallery belong to different builds')
  const {shots,stills}=inspectStills(media)
  assert.equal(stills,build.stills,'Changed frame or capture record')
  const film=withFilm?JSON.parse(media('walkthrough.json')):null
  if(withFilm){
    verifyFilmRecord(film,media('route.html'))
    assert.equal(film.build,build.sha256,'Run npm run film:v7 on this build')
    const movie=media('walkthrough.mp4')
    assert.equal(movie.length,film.bytes,'Truncated movie')
    assert.equal(digest(movie),film.sha256,'Movie changed after recording')
  }
  return {build,shots,film}
}

// package.mjs writes the same UTF-8 bytes inside the game and beside it.
// Compare the copy in the hand-off, independent of the local dependencies.
export function verifyLicenses(game,licenses){
  const tag='<script type="text/plain" id="licenses">'
  const at=game.indexOf(tag),start=at+tag.length,end=game.indexOf('</script>',start)
  assert(at>=0 && end>start && game.indexOf(tag,start)<0,'Missing or duplicate license block')
  assert(game.subarray(start,end).equals(licenses),'LICENSES.txt differs from the offline game')
}

// An optional Windows report in a hand-off must describe this exact file
// and a complete run, including real standard and fallback camera sweeps.
export function verifyWindows(bytes,build){
  const r=JSON.parse(bytes)
  assert.equal(r.build,build.sha256,'Windows tests used a different offline file')
  assert(r.complete===true && r.options.all===true && r.offline===true && !('error' in r),'Incomplete Windows run')
  assert.deepEqual(r.faults,[])
  assert(r.edge && r.options.channel && Date.parse(r.finishedAt)>=Date.parse(r.startedAt),'Missing Windows run metadata')
  assert(Number.isInteger(r.frames) && r.frames>=20 && r.width>=320)
  assert.equal(r.view,'tape')
  const modes=[false,true],names=r.options.scenes
  assert(names.length && names.every(Boolean),'No Windows cameras')
  assert(r.benchmarks.every(row=>modes.includes(row.compat)))
  for(const compat of modes){
    const expected=compat?[...new Set([...names.slice(0,2),'foyer','cinema'])]:names
    const group=r.benchmarks.filter(row=>row.compat===compat)
    assert.deepEqual(group.map(row=>row.scene),expected,'Missing Windows camera sweep')
    for(const {fps,ms,p50,p95,p99,max,long,calls} of group){
      assert([fps,ms,p50,p95,p99,max,calls].every(n=>Number.isFinite(n) && n>0))
      assert(p50<=p95 && p95<=p99 && p99<=max && ms<=max && Number.isInteger(long) && long>=0 && long<=r.frames)
      // A value within half a hundredth of 50 ms rounds to the threshold
      // from either side. Counts use unrounded intervals.
      assert(long ? max>=50 : max<=50,'Windows long-frame count disagrees with maximum')
      // Reciprocal measurements, each independently rounded to 0.01.
      assert(Math.abs(fps*ms-1000)<=.005*(fps+ms)+.0001,'Windows FPS and frame time disagree')
    }
  }
  // Six shared surfaces, two M1 charts, three M2 charts. A count alone
  // cannot show whether the reported floors still own the right leases.
  function checkResident({floor,resident},images){
    assert(Array.isArray(resident) && resident.includes(floor),'Active floor is missing')
    const first=resident.includes('M1'),upper=resident.includes('M2')
    assert.equal(images,(first||upper?6:0)+(first?2:0)+(upper?3:0),'Incorrect live map count')
  }
  // --all implies the individual switches. Check what actually booted,
  // including the driver, interrupted uploads and manual retry scenarios.
  assert.deepEqual(r.boots?.map(b=>b.options),[
    {},{compat:true},...modes.map(compat=>({memory:true,compat})),
    {memory:true,noKHR:true,refuseHigh:true,fallback:true},
    ...modes.map(compat=>({memory:true,scene:'cinema',compat})),
    {memory:true,scene:'court',partial:'colour'},{memory:true,scene:'cinema',partial:'screen'},{blocked:true}
  ],'Missing Windows startup scenario')
  for(const {options:o,...boot} of r.boots){
    assert(boot.glError===0 && boot.bake==='final' && boot.msaa===false && boot.load>0 && boot.gpu)
    assert(boot.size[0]>0 && boot.size[1]>0 && Array.isArray(boot.longTasks) && Array.isArray(boot.phases))
    assert.equal(boot.floor,o.scene==='cinema'?'M2':'M1')
    if(o.compat||o.blocked)assert(boot.hdr===false && boot.size[0]*boot.size[1]<=785000)
    if(o.noKHR)assert.equal(boot.parallel,false)
    if(o.memory){
      assert(boot.storage.totalMiB>0 && boot.storage.images===(boot.floor==='M1'?11:9))
      checkResident(boot,boot.storage.images)
    }
    if(o.partial)assert(boot.storage.lightBands>=6 && (o.partial!=='screen'||boot.storage.screenBands>=4))
  }
  assert.deepEqual(r.tours?.map(t=>t.compat),modes,'Missing Windows memory tour')
  for(const {groundFloor:g,upper:u,openingMiB,peakMiB,peakImages,texMiB,bufferMiB,depthMiB} of r.tours){
    assert(g.rooms===20 && u.rooms===12 && g.hunter>0 && g.cart>0 && u.hunter>0)
    assert(peakImages===11 && peakMiB>openingMiB && openingMiB>0)
    assert([texMiB,bufferMiB,depthMiB].every(n=>Number.isFinite(n) && n>=0))
    assert(Math.abs(texMiB+bufferMiB+depthMiB-peakMiB)<.03,'Inconsistent GL storage totals')
  }
  assert.deepEqual(r.restores?.map(s=>s.n),[1,2],'Missing context restore')
  for(const s of r.restores){
    assert(s.floor==='M1' && s.reference>10 && s.reference<245 && Math.abs(s.grey-s.reference)<=6)
    assert(s.programs>0 && s.storage.totalMiB>0 && s.storage.images===11)
  }
  assert.deepEqual(r.mirrors?.map(s=>s.name+'/'+s.mode),
    ['court/tape','landingK/tape','gallery/tape','tickets/tape','tickets/clay','cinema/tape'],'Missing mirror test')
  for(const s of r.mirrors){
    assert(s.glError===0 && s.idlePrints===0 && Object.keys(s.draws).every(id=>id===s.floor))
    if(s.name==='landingK'||s.name==='gallery')assert(s.visible.includes('M1') && s.visible.includes('M2'))
    if(s.mode==='clay'||s.name==='cinema')assert.deepEqual(s.draws,{})
    else if(s.name!=='landingK')assert(s.draws[s.floor]>0)
  }
  const storage=(bytes,limit=Infinity)=>['tex','buf','depth'].every(k=>
    Number.isFinite(bytes?.[k]) && bytes[k]>=0 && bytes[k]<limit)
  function stable(a,b){
    assert([a.programs,a.textures,a.geometries].every(n=>Number.isInteger(n) && n>0),'Missing GL counts')
    for(const k of ['bytes','programs','textures','geometries'])assert.deepEqual(a[k],b[k],'Unstable GL '+k)
  }
  assert.equal(r.cycles?.length,3,'Missing J/K/L lap')
  for(const lap of r.cycles){
    for(const [key,floor,images] of [['across','B−2',8],['joined','M2',11],['away','M2',9],
        ['east','M1',11],['alone','M2',9],['back','M1',11],['west','M1',8]]){
      const s=lap[key]
      assert(s?.floor===floor && s.err===0 && s.images===images && storage(s.bytes),'Invalid lap at '+key)
      checkResident(s,s.images)
      if(images===9)assert.deepEqual(s.resident,['M2'])
      if(key!=='across')assert.equal(s.reads,11)
      if(key!=='across' && key!=='joined')stable(s,r.cycles[0][key])
    }
    const {joined,across,east,away,back,alone}=lap
    assert(!back.resident.includes('B−2'),'B−2 still resident after returning via K')
    assert.deepEqual([joined.decodes-across.decodes,east.decodes-away.decodes,back.decodes-alone.decodes],[3,2,2])
  }
  assert(r.cancelled?.mounted===false && r.cancelled.glError===0 && r.cancelled.images===8,'Incomplete cancellation')
  assert.deepEqual(r.cancelled.bytes,r.cycles.at(-1).west.bytes)
  assert(r.retired?.images===0 && r.retired.peakImages===11 && storage(r.retired.bytes,65536),'Incomplete teardown')
  assert.deepEqual(r.projections?.map(p=>p.compat),modes,'Missing projector test')
  for(const {compat,cycles,restore} of r.projections){
    assert.deepEqual(cycles.map(c=>c.take),['first','repeat','repeat'])
    for(const c of cycles){
      assert(c.glError===0 && c.bells===3 && c.images===9 && c.frames>=40 && c.frames<=(compat?74:147))
      // The film advances at most once per view frame, even on the
      // second pass through the ticket-window mirror.
      assert(Number.isInteger(c.frames) && Number.isInteger(c.viewFrames) && c.viewFrames>=c.frames,
        'Invalid view frame count during projection')
      assert([c.fps,c.p95,c.max].every(n=>Number.isFinite(n) && n>0) &&
        c.p95<=c.max && 1000/c.fps<=c.max+.001,'Invalid projection timings')
      assert(storage(c.bytes) && c.targets.length>0 && c.targets.length<=2 && c.peakPasses===(c.take==='first'?1:2))
      for(const [, [w,h]] of c.targets)
        assert(Number.isInteger(w) && Number.isInteger(h) && w>0 && w*3===h*4 && w<=1024,'Invalid projection dimensions')
      assert.deepEqual(c.resident,['M2'])
    }
    assert(cycles[0].turn[0]>5 && cycles[0].turn[1]===0 && cycles[1].turn[1]>5 && cycles[2].turn[1]>cycles[1].turn[1])
    stable(cycles[1],cycles[2])
    assert.equal(cycles[2].newAllocations,0)
    assert.deepEqual(cycles[2].targets,cycles[1].targets)
    const {before,after,interrupted,difference,end}=restore
    assert(before.error===0 && after.error===0 && end.error===0 && end.bells===3)
    assert(before.contrast>5 && after.contrast>5 && Number.isFinite(difference) && difference>=0 && difference<4)
    assert(end.action==='重放第三声铃' && end.images===9 && storage(end.bytes),'Invalid state after restored projection')
    assert(before.time>2.6 && before.time<5.4 && interrupted.time>=before.time && interrupted.time-before.time<=.08 && interrupted.frame>0)
    assert.deepEqual(after.pose,before.pose)
    assert.deepEqual([after.frame,after.time,after.take,after.bells],[interrupted.frame,interrupted.time,before.take,before.bells])
  }
  return r
}

if(import.meta.main){
  process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
  const light=JSON.parse(read('assets/v7/mall/light/manifest.json'))
  assert.equal(light.quality,'final')
  const upper=JSON.parse(read('assets/v7/mall/light/upper/manifest.json'))
  assert.equal(upper.quality,'final')
  const build={sha256:hash(offline),signature:upper.signature,ground:light.signature}
  const taking=process.argv.includes('--capture')
  let source=dest
  if(taking){
    // A direct --capture can target an older HTML after a new light bake.
    // Check the actual bytes before attributing either signature to it.
    const embedded=new Set()
    for(const [,data] of read(offline).matchAll(/data:image\/webp;base64,([a-zA-Z0-9+/=]+)/g))
      embedded.add(digest(Buffer.from(data,'base64')))
    for(const map of [light,upper])for(const [name,sha] of Object.entries(map.checksums))
      assert(embedded.has(sha),'Rebuild before capture: missing '+name+' '+sha.slice(0,8))
    assert(embedded.has(hash('assets/v7/mall/upper/estelle.webp')),'Rebuild after taking the studio prints')
    mkdirSync(dest,{recursive:true})
    // Missing frames must never be supplied by an older take.
    mkdirSync('bake/tmp/v7-mall',{recursive:true})
    source=mkdtempSync('bake/tmp/v7-mall/roll-')
    console.log('New take',source)
    const env={...process.env,POOL03_V7_URL:offline,QUERY:'qa',OUT:source,WIDTH:'1280',FINAL:'1',MODES:'tape,clean,clay'}
    // Keep the seam test's diagnostic, unpaired images outside the contact sheet.
    const run=(script,...args)=>execFileSync(process.execPath,['tools/v7/'+script+'.mjs',...args],{env,stdio:'inherit'})
    run('verify-browser','--images')
    run('capture',...poses)
    assert.equal(hash(offline),build.sha256,'Build changed during capture')
  }
  const files=new Set()
  const {shots,stills}=inspectStills(file=>{
    files.add(file)
    return readFileSync(source+'/'+file)
  })
  if(taking){
    for(const file of files)renameSync(source+'/'+file,dest+'/'+file)
    if(!readdirSync(source).length)rmdirSync(source)
  }
  build.stills=stills
  if(!taking)assert.deepEqual(JSON.parse(read(dest+'/build.json')),build,'Capture the current build before re-indexing')
  const template=read('tools/v7/review.html')
  // New capture runs can share a folder with an earlier recording. Never
  // advertise a take from a different build in the contact sheet.
  const film=dest+'/walkthrough'
  const meta=existsSync(film+'.json') && JSON.parse(read(film+'.json'))
  const clip=meta && meta.build===build.sha256 && existsSync(film+'.mp4') &&
    meta.sha256===hash(film+'.mp4') && existsSync(dest+'/route.html') &&
    meta.routeHash===hash(dest+'/route.html') ? Math.round(meta.duration) : 0
  const data=JSON.stringify({build,shots,clip}).replaceAll('<','\\u003c')
  writeFileSync(dest+'/index.html',template.replace('/* EVIDENCE */',()=>data))
  if(taking)writeFileSync(dest+'/build.json',JSON.stringify(build,null,2)+'\n')
  console.log(dest+'/index.html',shots.length,'verified triplets',build.sha256)
}
