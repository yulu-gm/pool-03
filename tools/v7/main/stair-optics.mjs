import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'

// Work on the measured meshes, not the ideal line of the guard or the
// unit bounding boxes generated for their lightmaps.
export function checkHardware({parts,bounds,pos,cuts,markers,stock,windows}){
  const mesh=name=>parts.filter(({p})=>p.geometry?.name===name).map(o=>o.p)
  const ties=mesh('stair-tie'),welds=mesh('stair-weld'),lites=mesh('stair-wire')
  const walls=bounds.filter(o=>o.p.kind==='box'&&['paint','concrete'].includes(o.p.mat.mat))
  assert.equal(ties.length,21) // C's free end opens onto the shared apron
  const caps=[...cuts.values()].filter(pair=>pair.length===1&&pair[0].ring.length===10)
  for(const p of ties){
    const axis=new Vector3().setFromMatrixColumn(p.original,1).normalize()
    const foot=new Vector3().setFromMatrixPosition(p.original)
    const surface=(s,w)=>stock.containsPoint(s.applyMatrix4(w.inv))
    const ring=Array.from({length:10},(_,i)=>pos(p,i))
    assert(walls.some(w=>w.box.distanceToPoint(foot)<.001&&ring.every(v=>
      surface(v.clone().addScaledVector(axis,-.001),w)&&!surface(v.clone().addScaledVector(axis,.001),w))),
      'Wall socket is not seated '+foot.toArray())
    const neck=Math.max(...Array.from({length:p.geometry.attributes.position.count},(_,i)=>p.geometry.attributes.position.getY(i)))
    assert(caps.some(([{mid,ring}])=>{
      const d=mid.clone().sub(foot),normal=d.dot(axis)
      const side=d.addScaledVector(axis,-normal)
      return Math.abs(side.y)<.0001&&side.length()<.09&&normal>neck&&normal-neck<mid.distanceTo(ring[0])
    }),'Wall socket misses the grip at '+foot.toArray())
  }
  assert.equal(welds.length,42)
  for(const p of welds){
    const centre=new Vector3().setFromMatrixPosition(p.original)
    const pair=cuts.get(centre.toArray().map(x=>Math.round(x*10000)).join())
    assert(pair?.length===2&&pair[0].ring.length===10,'Weld off the grip cut at '+centre.toArray())
  }
  assert.equal(lites.length,40)
  for(const p of lites){
    const {position,color}=p.geometry.attributes
    const {x:w,y:h}=new Vector3().setFromMatrixScale(p.matrix)
    assert.equal(p.mat.mark.key,'stairs:wired')
    assert.equal(p.mat.scale,96*.0127)
    assert.equal(p.mat.circuit,8)
    let edge=0,centre=0
    for(let i=0;i<position.count;i++){
      const u=Math.abs(position.getX(i)),v=Math.abs(position.getY(i)),t=color.getX(i)
      assert(t>0&&t<=1&&color.getY(i)>0&&color.getZ(i)>0,'Invalid pane transmission')
      if(w/2-u<.001||h/2-v<.001)edge=Math.max(edge,t)
      if(u<w*.23&&v<h*.18)centre=Math.max(centre,t)
    }
    assert(edge>0&&edge<.6&&centre>.73,'Rebate shading must follow the glass, independent of atlas placement')
  }
  assert.equal(parts.filter(({p})=>p.mat.mark?.key==='stairs:channel').length,23)
  // The opening between C and D is offset by a full 112 mm wall. The
  // lintel must seat on both jambs and cover both leaves of that offset.
  const head=walls.find(w=>w.box.containsPoint(new Vector3(34,2.932,3.029))&&
    w.box.containsPoint(new Vector3(38,3.182,3.251)))
  assert(head&&Math.abs(head.box.min.y-2.931)<.0001,'Incomplete C/D lintel')
  for(const [x,z] of [[34.034,3.196],[36,3.084],[37.966,3.196]]){
    assert(walls.some(w=>w.box.containsPoint(new Vector3(x,2.93,z))&&
      Math.abs(w.box.max.y-head.box.min.y)<.0001),'Missing C/D bearing')
  }
  // Reprojecting switchbackC (414,410) and (421,485) gives two paths
  // through D's westernmost fixed light. The louvres must intercept the
  // sun before it enters C, including the edges of the solar disc.
  const tower=windows.find(l=>l.id==='daylight:D'&&l.w>3)
  const sun=new Vector3(...tower.sun)
  const u=new Vector3(sun.y,-sun.x,0).normalize(),v=sun.clone().cross(u)
  const screen=bounds.filter(o=>o.p.kind==='box'&&o.p.mat.shadow!==false&&o.at.z>tower.z&&o.at.z<tower.z+.18)
  const fins=screen.filter(o=>o.size.y>1.2&&o.size.x<.005&&Math.abs(o.p.matrix.elements[8])>.04)
  assert.equal(fins.length,11)
  for(const fin of fins)for(const side of ['min','max']){
    const at=fin.at.clone().setY(fin.box[side].y)
    assert(screen.some(o=>o.size.x>.6&&o.size.y<.02&&o.box.distanceToPoint(at)<.00001),
      'Louvre misses channel at '+at.toArray())
  }
  const side=new Vector3(...tower.normal),centre=new Vector3(tower.x,tower.y,tower.z)
  for(const [x,y]of [[37.829,-.287],[37.797,-1.301]])for(let i=0;i<=16;i++){
    const a=Math.PI*i/8,r=i?.00465:0
    const direction=sun.clone().addScaledVector(u,r*Math.sin(a)).addScaledVector(v,r*Math.cos(a)).normalize()
    const ray=new Ray(new Vector3(x,y,11.789),direction)
    const depth=side.dot(centre.clone().sub(ray.origin))/side.dot(direction)
    const at=ray.at(depth,new Vector3())
    if(Math.abs(at.x-tower.x)>tower.w*.5||Math.abs(at.y-tower.y)>tower.d*.5)continue
    assert(screen.some(o=>{
      const hit=ray.clone().applyMatrix4(o.inv).intersectBox(stock,new Vector3())
      return hit&&hit.applyMatrix4(o.p.matrix).distanceTo(ray.origin)<depth-.009
    }),'Unscreened solar sliver at C '+[x,y,i])
  }
  // The unbroken stair wall must remain flush between the rail and
  // the landing light. Along the first turn a proud 6 mm cover formed
  // a floating outline in side light and in the screen contact pass.
  for(const z of [4.9,5.1,5.42,6,6.4,7.8,8.92,9.83]){
    const level=-2.9125*(z-5.1)/4.73
    for(const h of [.83,1.04,1.21,1.42]){
      const point=new Vector3(34.09,level+h,z)
      assert(walls.some(w=>w.box.distanceToPoint(point)<.00001),'Missing plaster at C '+point.toArray())
      const ray=new Ray(new Vector3(point.x+.01,point.y,z),new Vector3(-1,0,0))
      for(const o of parts)if(o.p.mat.mat==='paint'&&o.box.distanceToPoint(point)<.01){
        const hit=ray.clone().applyMatrix4(o.inv).intersectBox(stock,new Vector3())
        if(hit)assert(hit.applyMatrix4(o.p.matrix).x-point.x<.0007,'Proud cover at C '+point.toArray())
      }
    }
  }
  const covers=mesh('stair-cage')
  assert.equal(covers.length,1)
  const marker=markers.find(l=>l.id==='marker:C')
  const origin=new Vector3(marker.x,marker.y,marker.z),cover=covers[0]
  const distance=Array.from({length:cover.geometry.attributes.position.count},(_,i)=>origin.distanceTo(pos(cover,i)))
  assert(Math.min(...distance)<.001,'C bulkhead source missing the crown')
  return {ties:ties.length,elbowWelds:welds.length,lites:lites.length}
}

// Runs inside the offline game. Sample the clean display in code values
// and the actual DV iris control in stops. A redraw would cut the meter,
// so after the first frame only use 60 Hz look input and a fixed stance.
export async function optics(cameras){
  const a=poolQA,gl=document.querySelector('#screen').getContext('webgl2')
  const {width:w,height:h}=gl.canvas,pixels=new Uint8Array(4*w*h)
  const turn=new Set(['sillA','lockB','gateC','transomD','catchE','jambF'])
  // Small pairs on the same pane, clear of the steelwork. The lower
  // rebate on A/D/F and upper rebate on B should attenuate the field
  // before metering, even on the compatibility render path.
  const panes={
    sillA:{centre:[790,176,830,198],edge:[790,483,830,501]},
    lockB:{centre:[261,666,300,695],edge:[262,475,288,494]},
    transomD:{centre:[785,605,810,629],edge:[785,663,810,680]},
    jambF:{centre:[711,499,744,535],edge:[711,771,744,790]}
  }
  const display={},sweeps={}
  for(const name of [...turn,'workC','litesA','hopperB','returnD','grillD','sillD','sillF','ventF']){
    const {floor,q,tag}=cameras[name]
    await a.place(floor,q.slice(0,6),q[7],5,q[1]-q[6])
    await a.wait()
    const {tag:current}=a.draw('clean')
    if(current!==tag)throw Error('Wrong stair at '+name)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Cannot read display at '+name)
    const bins=new Uint32Array(256)
    for(let i=0;i<pixels.length;i+=4){
      const y=Math.round(.244*pixels[i]+.672*pixels[i+1]+.084*pixels[i+2])
      bins[y]++
    }
    let count=0,p99=0
    while(count<w*h*.99)count+=bins[p99++]
    display[name]={p99:p99-1,nearWhite:bins.slice(246).reduce((a,b)=>a+b,0)/(w*h)}
    if(panes[name]){
      const {centre,edge}=inspectLight(panes[name]).patch
      display[name].transmission=[centre.mean,edge.mean]
    }
    if(!turn.has(name))continue
    a.draw('dv')
    const sample=()=>Math.log2(inspectLight({},true).ev)
    const stops=[sample()]
    for(let i=0;i<120;i++){
      const s=await a.step(1,{dx:i<90?Math.PI/90:0},true)
      if(s.tag!==tag||s.lost||!s.ground)throw Error('Lost stationary DV view at '+name)
      stops.push(sample())
    }
    const jump=Math.max(...stops.slice(1).map((v,i)=>Math.abs(v-stops[i])))
    sweeps[name]={frames:stops.length-1,range:Math.max(...stops)-Math.min(...stops),jump}
  }
  return {display,sweeps}
}
