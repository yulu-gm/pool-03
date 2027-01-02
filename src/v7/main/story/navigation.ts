import type { Block } from '../../shared/kit'
import { rooms } from '../../shared/world'

export type Point = { x: number, z: number }
type Barrier = {
  x: number, z: number, c: number, s: number, rx: number, rz: number,
  lo: number, hi: number, l: number, r: number, t: number, b: number, checked: number, edge: boolean, glass:boolean
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const heading = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z)
export const porterRadius = .435
const cell = .20
const { l: left } = rooms.west, { right } = rooms.gate, { t: top } = rooms.cloth, { b: bottom } = rooms.tea
const nx = Math.round((right - left) / cell), nz = Math.round((bottom - top) / cell)
const size = nx * nz
const clamp = (k: number, end: number) => Math.max(0, Math.min(k, end - 1))
const col = (x: number) => clamp(Math.floor((x - left) / cell), nx)
const row = (z: number) => clamp(Math.floor((z - top) / cell), nz)
const at = (k: number): Point => ({x:left + (k % nx + .5)*cell, z:top + (Math.floor(k/nx) + .5)*cell})
const span = 2.4, bx = Math.ceil((right-left)/span), bz = Math.ceil((bottom-top)/span)
const bucketX = (x: number) => clamp(Math.floor((x-left)/span),bx)
const bucketZ = (z: number) => clamp(Math.floor((z-top)/span),bz)

// Clip in the obstacle's basis. For a body, the two slabs give a conservative
// interval. If its entry is in a rounded corner, also test the exact swept
// circle. A square proxy incorrectly blocks the tea room counter's near edge.
function hits(o: Barrier, a: Point, b: Point, pad: number, fromY?: number, toY?: number) {
  let enter = 0, exit = 1
  const dx = b.x-a.x, dz = b.z-a.z
  const rx = o.rx+pad, rz = o.rz+pad
  const sx = (a.x-o.x)*o.c - (a.z-o.z)*o.s, vx = dx*o.c - dz*o.s
  if(Math.abs(vx)<1e-8){if(Math.abs(sx)>rx)return false}
  else {
    const p = (-rx-sx)/vx, q = (rx-sx)/vx
    enter = Math.max(enter, Math.min(p,q))
    exit = Math.min(exit, Math.max(p,q))
    if(enter>exit)return false
  }
  const sz = (a.x-o.x)*o.s + (a.z-o.z)*o.c, vz = dx*o.s + dz*o.c
  if(Math.abs(vz)<1e-8){if(Math.abs(sz)>rz)return false}
  else {
    const p = (-rz-sz)/vz, q = (rz-sz)/vz
    enter = Math.max(enter, Math.min(p,q))
    exit = Math.min(exit, Math.max(p,q))
    if(enter>exit)return false
  }
  if(fromY===undefined||toY===undefined){
    if(!pad)return true
    const px=sx+vx*enter,pz=sz+vz*enter
    if(Math.abs(px)<=o.rx||Math.abs(pz)<=o.rz)return true
    const ux=sx-Math.sign(px)*o.rx,uz=sz-Math.sign(pz)*o.rz
    const t=Math.max(enter,Math.min(exit,-(ux*vx+uz*vz)/(vx*vx+vz*vz||1)))
    return (ux+vx*t)**2+(uz+vz*t)**2<=pad*pad
  }
  const y0=fromY+(toY-fromY)*enter, y1=fromY+(toY-fromY)*exit
  return Math.max(y0,y1)>=o.lo && Math.min(y0,y1)<=o.hi
}

// The same immutable collision boxes drive path clearance and eye rays.
// Only the floor graph is cached. The path targets and sight rays stay live.
export function navigation(solids: readonly Block[], radius = porterRadius, height = 2.10) {
  const bins: Barrier[][] = Array.from({length:bx*bz},()=>[])
  const walk = new Uint8Array(size)
  walk.fill(1)
  let serial = 0
  function put(x:number, z:number, w:number, d:number, yaw:number, lo:number, hi:number, edge=false, glass=false) {
    const c=Math.cos(yaw), s=Math.sin(yaw), rx=w/2, rz=d/2
    const ww=Math.abs(c)*rx+Math.abs(s)*rz, dd=Math.abs(s)*rx+Math.abs(c)*rz
    const o:Barrier = {x,z,c,s,rx,rz,lo,hi,l:x-ww,r:x+ww,t:z-dd,b:z+dd,checked:0,edge,glass}
    for(let j=bucketZ(o.t); j<=bucketZ(o.b); j++)for(let i=bucketX(o.l); i<=bucketX(o.r); i++)bins[j*bx+i].push(o)
    if(hi<=.15||lo>=height)return
    const pad=radius+.035, bound=pad*(Math.abs(c)+Math.abs(s))
    for(let j=row(o.t-bound);j<=row(o.b+bound);j++){
      const v=top+(j+.5)*cell-z
      for(let i=col(o.l-bound);i<=col(o.r+bound);i++){
        const u=left+(i+.5)*cell-x
        const dx=Math.max(0,Math.abs(c*u-s*v)-rx),dz=Math.max(0,Math.abs(s*u+c*v)-rz)
        if(dx*dx+dz*dz<=pad*pad)walk[j*nx+i]=0
      }
    }
  }
  for(const b of solids) {
    const lo=b.y-b.h*.5, hi=b.y+b.h*.5
    if(hi>.14&&lo<3)put(b.x,b.z,b.w,b.d,b.yaw,lo,hi,false,b.id.includes('glass'))
  }
  // The porter cannot use a stair, the temporary fifth partition, or the
  // one-way crash bar. These extra edges never block an actual eye ray.
  for(const x of [left,right])put(x,0,.01,bottom-top,0,0,3,true)
  for(const z of [top,bottom])put(0,z,right-left,.01,0,0,3,true)
  put((rooms.ghost.l+right)*.5,(top+rooms.ghost.b)*.5,right-rooms.ghost.l,rooms.ghost.b-top,0,0,3,true)

  function clear(a: Point, b: Point, pad=radius, fromY?:number, toY?:number, h=height, low=.15) {
    const walking = fromY===undefined
    if(walking && (Math.min(a.x,b.x)<left||Math.max(a.x,b.x)>right||Math.min(a.z,b.z)<top||Math.max(a.z,b.z)>bottom))return false
    const extent=pad*Math.SQRT2
    const l=Math.min(a.x,b.x)-extent, r=Math.max(a.x,b.x)+extent
    const t=Math.min(a.z,b.z)-extent, s=Math.max(a.z,b.z)+extent
    serial++
    for(let z=bucketZ(t);z<=bucketZ(s);z++)for(let x=bucketX(l);x<=bucketX(r);x++){
      for(const o of bins[z*bx+x]){
        if(o.checked===serial)continue
        o.checked=serial
        if(r<o.l || l>o.r || s<o.t || t>o.b)continue
        if(walking ? o.hi<=low||o.lo>=h : o.edge||o.glass)continue
        if(hits(o,a,b,pad,fromY,toY))return false
      }
    }
    return true
  }
  const visible = (a:Point, b:Point, fromY=1.58, toY=1.58) => clear(a,b,0,fromY,toY)
  // Snapping only applies at the destination and never reaches through a wall.
  function nearest(p:Point, snap=false) {
    let best=-1, d=snap?1.4:.65
    const min=col(p.x-d), max=col(p.x+d), start=row(p.z-d), end=row(p.z+d)
    for(let j=start;j<=end;j++)for(let i=min;i<=max;i++){
      const k=j*nx+i
      if(!walk[k])continue
      const q=at(k), dist=distance(q,p)
      if(dist<d&&clear(q,p,snap ? .03 : radius)){d=dist;best=k}
    }
    return best
  }

  // A reusable indexed heap keeps search work local, with no per-cell
  // JavaScript objects or repeated sorting on a pursuit replan.
  const heap=new Int32Array(size+1), pos=new Int32Array(size), parent=new Int32Array(size)
  const cost=new Float32Array(size), score=new Float32Array(size)
  let count=0
  function insert(n:number) {
    let i=pos[n]||++count
    while(i>1&&score[heap[i>>1]]>score[n]){
      heap[i]=heap[i>>1]; pos[heap[i]]=i; i>>=1
    }
    heap[i]=n; pos[n]=i
  }
  function remove() {
    const top=heap[1], tail=heap[count--]
    if(count>0){
      let i=1
      while(i*2<=count){
        let j=i*2
        if(j<count&&score[heap[j+1]]<score[heap[j]])j++
        if(score[tail]<=score[heap[j]])break
        heap[i]=heap[j]; pos[heap[i]]=i; i=j
      }
      heap[i]=tail; pos[tail]=i
    }
    pos[top]=-1
    return top
  }
  function route(a: Point, b: Point, snap=false): Point[] | null {
    if(clear(a,b))return [a,b]
    const start=nearest(a), end=nearest(b,snap)
    if(start<0||end<0)return null
    const tx=end%nx, tz=Math.floor(end/nx)
    const dest=snap?at(end):b
    if(clear(a,dest))return [a,dest]
    pos.fill(0)
    count=0; score[start]=cost[start]=0
    insert(start)
    function relax(n:number, k:number, step:number) {
      if(!walk[k]||pos[k]===-1)return
      const c=cost[n]+step
      if(pos[k]&&cost[k]<=c+.00001)return
      const u=Math.abs(k%nx-tx),v=Math.abs(Math.floor(k/nx)-tz)
      cost[k]=c
      score[k]=c+Math.max(u,v)+.41421356*Math.min(u,v)
      parent[k]=n
      insert(k)
    }
    while(count){
      const n=remove()
      if(n===end)break
      for(let s=-1;s<=1;s+=2){
        relax(n,n+s,1)
        relax(n,n+s*nx,1)
        if(walk[n+s]&&walk[n+nx])relax(n,n+s+nx,Math.SQRT2)
        if(walk[n+s]&&walk[n-nx])relax(n,n+s-nx,Math.SQRT2)
      }
    }
    if(pos[end]!==-1)return null
    const raw=[dest]
    for(let i=end;i!==start;i=parent[i])raw.push(at(i))
    raw.push(at(start),a)
    const path=[a]
    for(let i=raw.length-1;i>0;){
      let j=i-1
      if(!clear(raw[i],raw[j]))return null
      // Pull each segment taut, retaining the full clearance at every corner.
      while(j>0&&clear(raw[i],raw[j-1]))j--
      if(distance(path[path.length-1],raw[j])>.00001)path.push(raw[j])
      i=j
    }
    return path
  }
  const bend = (p:Point,yaw:number) => {
    const front={x:p.x-Math.sin(yaw)*.98,z:p.z-Math.cos(yaw)*.98}
    return !clear(p,front,.45,undefined,undefined,2.82,2.11)
  }
  return {route,visible,clear,bend}
}
export type Navigation = ReturnType<typeof navigation>
