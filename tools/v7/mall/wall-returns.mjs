// M1 exterior half-width is 150 mm, common walls use 100 mm.
// These four changes of section used to expose M2 from eye level.
import assert from 'node:assert/strict'
import { Joinery } from '../../../src/galleria/kit.ts'
import { partitions } from '../../../src/v7/mall/shell/walls.ts'
import { rooms, byId } from '../../../src/v7/mall/plan.ts'

const steps=[
  ['phone',0,byId.phoneLink.l,byId.phone.t+.125,1],
  ['east',0,byId.courtLink.right,byId.east.t+.125,-1],
  ['lab',2,byId.phoneLink.t,byId.lab.l+.125,1],
  ['eastCut',2,byId.courtLink.t,byId.eastCut.right-.125,1],
]
const panels=[]
const kit=new Joinery(({pos,normals})=>{
  for(let i=0;i<pos.length;i+=12){
    const axes=[0,1,2].map(a=>[0,3,6,9].map(j=>pos[i+j+a]))
    const lo=axes.map(v=>Math.min(...v)),hi=axes.map(v=>Math.max(...v))
    const axis=lo.findIndex((v,j)=>hi[j]-v<1e-6)
    if(axis<0)continue
    panels.push({lo,hi,axis,sign:Math.sign(normals[i+axis])})
  }
})
for(const r of rooms)partitions(kit,{block(){}},r)
kit.group('end')
let samples=0
for(const [name,d,end,centre,sign] of steps){
  const u=2-d
  const local=panels.filter(({lo,hi})=>hi[d]>end-.075&&lo[d]<end+.075&&
    hi[u]>centre-.085&&lo[u]<centre+.085)
  for(const [i,a] of local.entries())for(const b of local.slice(i+1)){
    if(a.axis!==b.axis||a.sign!==b.sign||Math.abs(a.lo[a.axis]-b.lo[a.axis])>1e-6)continue
    const span=j=>Math.min(a.hi[j],b.hi[j])-Math.max(a.lo[j],b.lo[j])
    assert(span((a.axis+1)%3)<1e-6||span((a.axis+2)%3)<1e-6,name+' coincident returns '+a.lo)
  }
  const faces=local.filter(p=>p.axis===d && p.sign===sign)
  for(let x=0;x<50;x++)for(let j=0;j<480;j++){
    const at=centre+(x-24.5)*.001, y=(j+.5)*.01
    assert(faces.some(({lo,hi})=>lo[u]<=at&&hi[u]>=at&&lo[1]<=y&&hi[1]>=y),
      name+' open wall return at '+[at,y])
    samples++
  }
}
console.log('M1 returns',steps.length,'sections',samples,'samples')
