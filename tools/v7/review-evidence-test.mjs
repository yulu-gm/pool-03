// CPU only. Use the complete set of files in REVIEW_DIR as a positive
// control, then damage one observation at a time in memory.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {verifyFilmRecord,verifyReview,verifyWindows} from './review.mjs'
import {checkApproaches,checkDraws,routes} from './mall/approaches.mjs'

const root=process.env.REVIEW_DIR??'dist/v7-m2-review'
const read=file=>readFileSync(root+'/'+file)
const {build,shots,film}=verifyReview(read('../POOL-03-V7-M2.html'),read,true)
const route=read('route.html')
const report=verifyWindows(read('windows.json'),build)
console.log('Verified',build.sha256,shots.length,'triplets,',film.trackLog.length,'steps,',report.benchmarks.length,'sweeps')

const windowsCases={
  'oversized 4:3 target':r=>r.projections[0].cycles[0].targets[0][1]=[2048,1536],
  'square fallback target':r=>r.projections[1].cycles[0].targets[0][1]=[512,512],
  'empty target':r=>r.projections[0].cycles[0].targets[0][1]=[0,0],
  'both projectors running at premiere':r=>r.projections[0].cycles[0].turn[1]=2,
  'missing replay action':r=>r.projections[1].restore.end.action=null,
  'negative restored buffer size':r=>r.projections[0].restore.end.bytes.buf=-1,
  'late device loss':r=>{
    const {before,after,interrupted}=r.projections[0].restore
    before.time=after.time=interrupted.time=5.5
  },
  'missing restored charts':r=>r.restores[0].storage.images=2,
  'missing active floor at startup':r=>r.boots[2].resident=['M2'],
  'missing partner charts at startup':r=>r.boots[2].resident=['M1'],
  'premature J eviction':r=>r.cycles[0].across.resident=['B−2'],
  'B−2 retained after K':r=>r.cycles[0].back.resident.push('B−2'),
  'no live GL counts':r=>r.projections[0].cycles.forEach(c=>delete c.textures),
  'bad frame rate':r=>r.benchmarks[0].fps*=2,
  'unordered percentiles':r=>r.benchmarks[0].p99=r.benchmarks[0].max+1,
  'inconsistent long-frame count':r=>{
    const scan=r.benchmarks.find(c=>c.max!==50)
    scan.long=scan.max<50?r.frames:0
  },
  'zero projection frame rate':r=>r.projections[1].cycles[1].fps=0,
  'empty projection frames':r=>r.projections[1].cycles[1].viewFrames=0,
  'unsorted projection timings':r=>r.projections[1].cycles[1].p95=1e9,
  'missing projection timing':r=>delete r.projections[1].cycles[1].p95,
}
for(const [name,damage] of Object.entries(windowsCases)){
  const copy=structuredClone(report)
  damage(copy)
  assert.throws(()=>verifyWindows(JSON.stringify(copy),build),assert.AssertionError,name)
}

// A valid pair of clocks on either side of the rounding boundary. This
// also exercises the new fields when the control is an older recording.
const [wall,t]=film.trackLog[100]
const spike={...film.longestDrawInterval,wallAt:+wall.toFixed(3),at:+t.toFixed(3),lastLoadPhase:''}
verifyFilmRecord({...film,longestDrawInterval:spike},route)
// Model a recorder regression. The page and JSON both contain the same
// broken samples, so the route hash and payload checks alone would pass.
function matchingTrack(copy){
  const html=route.toString().replace(JSON.stringify(film.trackLog),()=>JSON.stringify(copy.trackLog))
  assert(html.includes(JSON.stringify(copy.trackLog)),'Missing modified track in test page')
  copy.routeHash=createHash('sha256').update(html).digest('hex')
  return html
}
const filmCases={
  'wrong projection type':[r=>r.projection='false',/Incomplete screening/],
  'wrong escape type':[r=>r.escape='false',/Incomplete screening/],
  'prolonged loss of picture':[r=>r.blackout=1.5,/relay interruption/],
  'negative worst error':[r=>r.worst=-1,/walking statistics/],
  'impossible peak speed':[r=>r.peak=.1,/walking statistics/],
  'impossible draw count':[r=>r.frames=1520000,/Draw count/],
  'negative stall count':[r=>r.drawIntervalsMs.over50=-1,/long draws/],
  'wrong wall time for longest draw':[r=>r.longestDrawInterval={...spike,wallAt:spike.wallAt+2},/draw clocks/],
  'missing load phase':[r=>r.longestDrawInterval={...spike,lastLoadPhase:undefined},/draw clocks/],
  'caught during escape':[r=>r.transitions.splice(1,0,[20,'caught']),/walk event/],
  'wall clock reversal':[r=>r.trackLog[40][0]=r.trackLog[39][0],/backwards/],
  'unrecorded teleport':[r=>r.trackLog[40][2]=10000,/Impossible route step/],
  'missing pursuer track':[r=>r.trackLog=r.trackLog.map(p=>p.slice(0,6)),/Missing on-camera pursuer/,matchingTrack],
  'no visible pursuer':[r=>r.trackLog.forEach(p=>{if(p.length===9)p[8]=0}),/Missing on-camera pursuer/,matchingTrack],
  'invalid visibility flag':[r=>r.trackLog.find(p=>p[8]===1)[8]=2,/Invalid pursuer visibility/,matchingTrack],
  'closer than recorded minimum':[r=>{
    const p=r.trackLog.find(p=>p[8]===1)
    p[6]=p[2]
    p[7]=p[3]
  },/Inconsistent on-camera pursuer distance/,matchingTrack],
  'stale heading in route page':[r=>r.trackLog[40][4]+=.5,/recording log disagree/],
  'stale hiding marker in route page':[r=>r.plan.cover[0].x+=1,/recording log disagree/],
}
for(const [name,[damage,reason,page]] of Object.entries(filmCases)){
  const copy=structuredClone(film)
  damage(copy)
  const html=page?page(copy):route
  assert.throws(()=>verifyFilmRecord(copy,html),reason,name)
}
console.log('Rejected',Object.keys(windowsCases).length,'Windows and',Object.keys(filmCases).length,'movie evidence faults')

if(process.argv.includes('--approaches')){
  const modes=checkApproaches(read,build)
  const id='approaches-native.json', log=JSON.parse(read(id))
  const example=log.results[0],sprint=example.series[0]
  // Use a limit well below the measured callback rate, independent of
  // whether this display's native refresh happens to be faster than 30 Hz.
  const rate=1000*sprint.intervals.length/(sprint.arrived-sprint.firstAt)
  assert.throws(()=>checkDraws(sprint,routes[example.summary.route],rate/2),/Refresh cap bypassed/)
  const faults={
    'missing device':r=>delete r.gpu,
    'missing run':r=>r.series.pop(),
    'repeated run':r=>r.series[1]=r.series[0],
    'partial route':r=>r.series[0].intervals.splice(0,5),
    'missing last frame':r=>r.series[0].intervals.pop(),
    'wrong approach':(r,other)=>r.series=other.series,
    'off route':r=>r.series[0].intervals[5][3]+=20,
    'missing frames during assembly':r=>r.series[0].frames.n--,
    'wrong draw rate':r=>r.summary.full.p95++,
    'wrong load stats':r=>r.summary.load.max++,
    'bad resolution':r=>r.series[0].size=[1,1],
    'wrong assembly':r=>r.series[0].events[0][1]='unrelated',
    'missing sightline frame':r=>r.series[0].clear+=.001,
  }
  for(const [label,damage] of Object.entries(faults)){
    const copy=structuredClone(log)
    damage(...copy.results)
    assert.throws(()=>checkApproaches(file=>file===id?JSON.stringify(copy):read(file),build),assert.AssertionError,label)
  }
  console.log('Verified',modes.reduce((n,m)=>n+m.runs,0),'sprints, rejected',Object.keys(faults).length+1,'approach evidence faults')
}
