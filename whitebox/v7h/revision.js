import original from './layout.json' with {type:'json'}
import {office} from './office.js'
import {retail} from './retail.js'
import {upperMall} from './upperMall.js'
import {market} from './market.js'

// Keep the datum of D. New wings must not move the assembled M and N shafts
// or the fifth cubicle. Extend slab coverage independently of its origin.
import {waiting} from './waiting.js'
export const revisions={'L0':{
  ...office,
  rooms:[...office.rooms,['wait','缴费等候区',0,3.6,2,1.6]],
  edges:[...office.edges,['west','wait'],['wait','meet']],
  decorate:(r,b)=>waiting(r,b)||office.decorate(r,b)
},'M−1':market,M1:retail,M2:upperMall}
export const gates={...office.gates,...retail.gates,...upperMall.gates,...market.gates,westwait:[-29.1,6,2.4],waitmeet:[-18.9,10.8,2.32],columnsabyss:[-20,-17.28,2.4]}
const rebuilt=new Set(original.levels.filter(l=>l.code==='M1'||l.code==='M2').flatMap(l=>l.rooms.map(r=>r[0])))
export const data={
  levels:original.levels.map(raw=>({
    ...raw, rooms:['M1','M2'].includes(raw.code)?revisions[raw.code].rooms:raw.rooms.map(r=>r[0]==='cloth'?['cloth','布草存放间',...r.slice(2)]:r).concat(revisions[raw.code]?.rooms||[],raw.code==='P−1'?[['abyss','08 深潜大厅',0,-5.5,3.75,5.5]]:[]),
    origin:[2,3].map(i=>Math.max(...raw.rooms.map(cell=>cell[i]+cell[i+2]))*.5)
  })),
  // The lower and upper plant flights share the east office landing.
  // The hotel service lift has been retired, leaving the rear stair return.
  edges:original.edges.filter(([a,b,k])=>k||!rebuilt.has(a)).map(e=>({
    K:['foam','promenade','K','N','S'],L:['east','eastLink','L','N','N'],
    C:['gate','pipe','C','E','E'],D:['gate','back','D','E','N'],B:['deck','wet','B','N','N']
  })[e[2]]||e).filter(e=>e[2]!=='P'&&e[2]!=='G').concat(revisions.L0.edges,market.edges,retail.edges,upperMall.edges,[['columns','abyss']])
}
export const before=original
export function circulation(id,revision=true){
  const info=revision?data:original,space=info.levels.find(l=>l.code===id).rooms.map(c=>c[0]).filter(k=>k!=='ghost')
  const internal=info.edges.filter(([a,b,t])=>!t&&space.includes(a)&&space.includes(b)&&!['copywet','foamstore'].includes(a+b))
  const count=space.length,seen=new Set(),bridges=[]
  function flood(k,block){
    if(seen.has(k))return
    seen.add(k)
    for(const link of internal){
      if(link===block)continue
      const [a,b]=link
      if(k===a)flood(b,block)
      if(k===b)flood(a,block)
    }
  }
  let components=0
  for(const k of space)if(!seen.has(k)){components++;flood(k)}
  for(const link of internal){
    seen.clear();flood(link[0],link)
    if(!seen.has(link[1]))bridges.push(link)
  }
  return {loops:internal.length-count+components,bridges,count,doors:internal.length,components}
}
