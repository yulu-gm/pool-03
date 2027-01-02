// The same packed build and the same ten approaches at each cadence.
// Recompute the figures in the hand-off from the render timestamps.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { track,gaze } from './take.mjs'

// The east aisle follows the recorded take. The other routes approach
// a landing from a cold floor just under the sprint limit.
function upstairs(door,points,gaze) {
  let time=0
  const track=points.map(([x,z],i)=>{
    if(i)time+=Math.hypot(x-points[i-1][0],z-points[i-1][1])/4.29
    return [time,x,z]
  })
  return {floor:'M1',door,start:0,end:time-.001,track,gaze}
}
export const routes={
  lobby:upstairs('K',[[-46,5.95],[-22.5,5.95]],[[0,-90,0],[3.22,-73,8],[5.5,-31,20]]),
  side:upstairs('K',[[-40.25,1.1],[-33,8.35],[-27.91,7.3],[-25,7.3]],[[0,-135,0],[2.64,-55,-15],[4.32,-38,15]]),
  phone:upstairs('K',[[-35.45,-3.93],[-29.96,-.02],[-27.62,6.94],[-24.8,6.94]],
    [[0,-115,0],[1.6,-136,4],[2.95,-42,-20],[3.38,-42,-22],[4.05,-35,15]]),
  store:upstairs('K',[[22.3,.45],[20.65,3.8],[16.1,8.35],[15.55,8.37]],[[0,155,0],[1.2,130,2],[2.6,62,11]]),
  freight:upstairs('K',[[36,5.95],[23.5,5.95],[13.89,8.706]],[[0,90,0],[3,72,10],[5.5,59,10]]),
  street:upstairs('K',[[3.8,-9.4],[-8.45,-9.35],[-9.4,-8.4],[-9.45,-8.05],[-9.45,2.55]],
    [[0,90,0],[2.5,96,1],[3.5,175,2],[5.95,61,23]]),
  stair:upstairs('L',[[31.85,-7.52],[31.85,-10.55],[34.45,-10.55],[34.45,-25.6],[23.95,-25.6],[23.95,-22.6]],
    [[0,0,0],[.8,-73,1],[1.46,0,26],[4.63,40,8],[5.33,90,0],[6.92,107,0],[8.2,180,0]]),
  east:{door:'L',start:63.64,end:70.4,track,gaze},
  west:{door:'K',start:0,end:5.87,track:[
    [0,-8.33,-18.09],[1.5012,-8.33,-11.65],[1.8895,-9.67,-10.66],[2.2285,-9.78,-9.21],
    [2.3956,-10.14,-8.59],[2.6688,-11.31,-8.52],[3.007,-12.64,-7.94],[3.3078,-12.67,-6.65],
    [3.7181,-11.59,-5.26],[4.3985,-12.54,-2.5],[5.0615,-14.39,-.34],[5.2316,-15.12,-.34],[5.8785,-17.89,-.51]
  ],gaze:[[0,180,0],[1.2,180,0],[1.68,127,0],[2.13,173,0],[2.57,94,0],[3.2,176,0],
    [3.73,146,0],[4.46,132,0],[5.01,109,0],[5.35,157,0],[5.8785,170,0]]},
  vault:{door:'L',start:0,end:4.98,track:[
    [0,10.6,-18.05],[.6205,11.73,-15.64],[1.0058,12.8,-14.38],[1.4534,12.82,-12.46],
    [2.2338,15.75,-10.84],[3.2879,15.89,-6.32],[4.4447,16.54,-1.4],[4.9858,18.86,-1.47]
  ],gaze:[[0,205,0],[1.1,190,0],[1.7,245,0],[2.35,182,0],[3.72,188,0],[4.22,290,0],[4.47,335,0],[4.9858,356,0]]},
}
const approaches=Object.keys(routes)
const profiles=[
  ['native',0,false,2],
  ['30hz',30,false,3],
  ['15hz',15,false,2],
  ['15hz-compat',15,true,2],
]
const name=id=>'approaches-'+id+'.json'
const round=x=>+x.toFixed(2)
const metrics=values=>{
  const v=values.slice().sort((a,b)=>a-b)
  const pct=f=>v[Math.floor(f*(v.length-1))]
  return {n:v.length,min:v[0],p50:pct(.5),p95:pct(.95),p99:pct(.99),max:v.at(-1)}
}

export function measureRun({events,intervals,loaded,seen,firstDraw}) {
  const begin=events[0][0]
  const firstDrawMs=intervals.find(([at])=>at===firstDraw)?.[1]
  assert(firstDrawMs>0,'No frame interval for the visible neighbour')
  const during=intervals.filter(([end])=>end>=begin && end<=loaded).map(a=>a[1])
  assert(during.length,'No draws during assembly')
  return {buildMs:round(loaded-begin),leadMs:round(seen-loaded),firstDrawMs,
    frames:metrics(during),over50:during.filter(t=>t>50).length}
}

export function summarize(route,hz,compat,series) {
  const frames=series.flatMap(r=>r.intervals.filter(([t])=>t>=r.events[0][0]&&t<=r.loaded).map(a=>a[1]))
  const full=series.flatMap(r=>r.intervals.map(a=>a[1]))
  return {route,runs:series.length,hz,compat,load:metrics(series.map(r=>r.buildMs)),lead:metrics(series.map(r=>r.leadMs)),
    intervals:metrics(frames),over50:frames.filter(t=>t>50).length,missed:series.reduce((s,r)=>s+r.missed,0),
    full:metrics(full),fullOver50:full.filter(t=>t>50).length,firstDraw:metrics(series.map(r=>r.firstDrawMs)),
    sightGaps:series.reduce((s,r)=>s+r.gaps.length,0)}
}

// Replay the plan against the measured feet. Keep the clock of the
// actual renderer separate from the simulation's 80 ms step limit.
export function checkDraws(s,plan,hz=0) {
  const {start,end,track}=plan
  let last=s.firstAt,t=start
  assert(last>0)
  // Count actual draw intervals. Two boundary draws allow the scheduler
  // to catch up after a delayed callback and a slow first frame.
  if(hz)assert(s.intervals.length<=Math.ceil((s.arrived-last)*hz/1000)+2,'Refresh cap bypassed')
  for(const [at,dt,stamp,x,z] of s.intervals){
    assert(at>last && dt>0 && Math.abs(at-last-dt)<.016,'Invalid draw clock')
    const sec=stamp/1000
    const limit=t===start ? .16 : .08 // first draw anchors the interval clock
    assert((sec>t || (sec===t && at===s.arrived)) && sec-t<=limit+.000011 && sec<=end+.000006,'Invalid step clock')
    const i=track.findIndex(p=>p[0]>sec)
    assert(i>0 && Number.isInteger(x) && Number.isInteger(z),'Missing landing route')
    const a=track[i-1],b=track[i],f=(sec-a[0])/(b[0]-a[0])
    const delta=(mm,k)=>mm/1000-(a[k]+f*(b[k]-a[k]))
    assert(Math.hypot(delta(x,1),delta(z,2))<=s.error+.00075,'Wrong approach path')
    last=at
    t=sec
  }
  assert(last===s.arrived && Math.abs(t-end)<.000006,'Incomplete approach')
  for(const mark of [s.loaded,s.seen,s.clear,s.firstDraw])
    assert(s.intervals.some(([at])=>at===mark),'Event outside recorded draws')
}

export function checkApproaches(media,build) {
  const recorded=new Set()
  return profiles.map(([mode,hz,compat,runs])=>{
    const log=JSON.parse(media(name(mode)))
    assert.equal(log.build,build.sha256,'Approach test used a different game')
    assert.deepEqual(log.results.map(o=>o.summary.route),approaches,'Missing landing route')
    const all=[],loading=[],leads=[],loads=[],first=[]
    for(const {summary,errors,series,gpu,version} of log.results){
      assert.deepEqual(errors,[])
      assert(typeof gpu==='string' && gpu.trim() && typeof version==='string' && version.trim(),'Missing browser or device')
      assert.deepEqual([summary.hz,summary.compat,summary.runs,series.length],[hz,compat,runs,runs])
      const plan=routes[summary.route]
      for(const s of series) {
        const [begin,phase]=s.events[0]
        assert.equal(phase,plan.floor==='M1'?'装配影院及二层商廊':'装配商场')
        assert.deepEqual([s.compat,s.bake,s.neighbour,s.glError,s.missed,s.gaps],[compat,'final','final',0,0,[]])
        assert.deepEqual(s.size,compat?[1016,762]:[1280,960])
        assert(typeof s.hdr==='boolean' && !(compat&&s.hdr))
        assert(begin>0 && begin<s.loaded && s.loaded<=s.firstDraw && s.firstDraw<=s.seen &&
          s.seen<=s.clear && s.clear<=s.arrived && s.error>=0 && s.error<.002,summary.route)
        const trace=JSON.stringify(s.intervals)
        assert(!recorded.has(trace),'Repeated approach')
        recorded.add(trace)
        checkDraws(s,plan,hz)
        for(const [key,value] of Object.entries(measureRun(s)))assert.deepEqual(s[key],value,key)
        leads.push(s.leadMs)
        loads.push(s.buildMs)
        first.push(s.firstDrawMs)
        for(const [end,dt] of s.intervals){
          all.push(dt)
          if(end>=begin && end<=s.loaded)loading.push(dt)
        }
      }
      assert.deepEqual(summary,summarize(summary.route,hz,compat,series))
    }
    return {mode,runs:leads.length,late:leads.filter(n=>n<0).length,minLead:Math.min(...leads),
      maxLoad:Math.max(...loads),loadingP95:metrics(loading).p95,firstMax:Math.max(...first),
      frames:all.length,drawHz:round(1000*all.length/all.reduce((sum,dt)=>sum+dt,0)),
      p95:metrics(all).p95,max:Math.max(...all),over50:all.filter(n=>n>50).length}
  })
}

if(import.meta.main){
  process.chdir(fileURLToPath(new URL('../../../',import.meta.url)))
  const game='dist/POOL-03-V7-M2.html',dest='dist/v7-m2-review/'
  const build={sha256:createHash('sha256').update(readFileSync(game)).digest('hex')}
  mkdirSync(dest,{recursive:true})
  if(!process.argv.includes('--check'))for(const [mode,hz,compat,runs] of profiles){
    console.log('Approach profile',mode)
    execFileSync(process.execPath,['tools/v7/mall/upper-egress.mjs','--route=all','--runs='+runs,
      '--hz='+hz,'--out='+dest+name(mode),...compat?['--compat']:[]],
      {stdio:'inherit',env:{...process.env,POOL03_V7_URL:game}})
  }
  console.table(checkApproaches(file=>readFileSync(dest+file),build))
}
