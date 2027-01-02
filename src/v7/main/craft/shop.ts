// Small fittings are made in metres. Front is +Z. Reuse the old print shop's
// brushwork without linking the V6 level generator or its material programs.
import * as T from 'three'
import type { Finish, FinishSpec, Kit, Rotation, Surface, XYZ } from '../../shared/kit'
import { graphic, fill, border, line, type, stain } from '../../../print'

export const pi = Math.PI, side = [-1, 1]
export const up: XYZ = [-pi / 2, 0, 0], out: XYZ = [pi / 2, 0, 0], along: XYZ = [0, 0, pi / 2]
export const origin: XYZ = [0, 0, 0]
export const paint = (mat: Finish, color: number, rough?: number, bevel?: number): Surface =>
  ({ mat, color, rough, bevel })
export const round = (m: Surface, bevel: number): Surface => ({ ...m, bevel })
export const small = (m: Surface): Surface => ({ ...m, shadow: false, density: 0 })
export const api = {
  oak: paint('wood', 0x865632), walnut: paint('wood', 0x63432f), trim: paint('wood', 0x523227),
  formica: paint('laminate', 0xd8caac, .46), ash: paint('laminate', 0xa58968, .51),
  shell: paint('enamel', 0xb8b297), sage: paint('enamel', 0x92998a), stone: paint('paint', 0x968f79),
  lake: paint('enamel', 0x657d71), teal: paint('vinyl', 0x46645b), moss: paint('fabric', 0x76765a),
  red: paint('enamel', 0x923422), ink: paint('rubber', 0x282621), black: paint('rubber', 0x161714),
  blacktop: paint('plastic', 0x313232, .33), key: paint('plastic', 0xe1dbc2, .41),
  abs: paint('plastic', 0xc5bba3, .5), brass: paint('brass', 0xb89350, .32),
  steel: paint('steel', 0x9a9a90, .35), nickel: paint('steel', 0xbfc0b6, .28),
  iron: paint('steel', 0x545651, .46), rim: paint('steel', 0x373b36, .44),
  paper: paint('paper', 0xe4d8b9), manila: paint('paper', 0xbba274),
  oxide: paint('rust', 0x784028), glass: paint('glass', 0xa3c3bc, .095),
  crock: paint('ceramic', 0xe5deca, .26), carbon: paint('paper', 0x879da2),
}
export function rng(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Rounded rectangular contours at successive Z planes. Split the cap
// normals from the side, and return the profile inward for a real recess.
export function skin(b: Kit, p: XYZ, rows: [number,number,number,number][], surface: Surface,
  turn: Rotation = up, steps = 3, caps: boolean | 'last' = true, receiver?:number) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = []
  const n = 4 * (steps + 1)
  for (const [w,h,bend,z] of rows) {
    const r = Math.min(w*.499, h*.499, bend), first = pos.length/3
    for (let i=0; i<n; i++) {
      const q = Math.floor(i/(steps+1)), a = pi*.5*(q + (i%(steps+1))/steps)
      const x = (q===0||q===3?1:-1)*(w*.5-r) + r*Math.cos(a)
      const y = (q<2?1:-1)*(h*.5-r) + r*Math.sin(a)
      pos.push(x,y,z); uv.push(.5+x/w,.5+y/h)
      const u=first+i,v=first+(i+1)%n
      if (first>0) ix.push(u-n,v-n,u,v-n,v,u)
    }
  }
  if (caps) for (const start of caps==='last'?[n*(rows.length-1)]:[0,n*(rows.length-1)]) {
    const base=pos.length/3
    for (let i=0; i<n; i++) {
      const j=start+i
      pos.push(pos[3*j],pos[3*j+1],pos[3*j+2])
      uv.push(uv[2*j],uv[2*j+1])
      if (i>1) start ? ix.push(base,base+i-1,base+i) : ix.push(base,base+i,base+i-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix); g.computeVertexNormals()
  if(receiver!==undefined)g.userData.lightFace=receiver
  b.mesh(g,...p,surface,turn)
}

export function tube(b: Kit, points: XYZ[], radius: number, surface: Surface, n=14, sides=7) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  b.mesh(new T.TubeGeometry(curve,n,radius,sides),0,0,0,surface)
}
export function turned(b: Kit, p: XYZ, outline:[number,number][], surface: Surface, n=20, r: Rotation=0) {
  b.mesh(new T.LatheGeometry(outline.map(([a,h])=>new T.Vector2(a,h)),n),...p,surface,r)
}
export function ring(b: Kit,p: XYZ,r:number,t:number,s:Surface,rot:Rotation=up,n=20) {
  b.mesh(new T.TorusGeometry(r,t,5,n),...p,small(s),rot)
}
export function screw(b: Kit,x:number,y:number,z:number,r=.0045,metal=api.steel) {
  b.cyl(x,y,z+r*.23,r,r*.48,small(metal),9,out)
  b.box(x,y,z+r*.5,r*1.49,r*.28,r*.14,small(api.ink),[0,0,x*31+y*5])
}
export function bail(b: Kit,x:number,y:number,z:number,w=.185,vertical=false,metal=api.steel) {
  const d=.039, r=w>.24?.009:.0065
  for(const s of side){
    const u=vertical?x:x+s*w/2, v=vertical?y+s*w/2:y
    b.box(u,v,z+.002,.022,.025,.004,small(metal))
    b.cyl(u,v,z+d*.5,r,d,small(metal),7,out)
  }
  b.cyl(x,y,z+d,r*1.15,w+r*1.35,small(metal),9,vertical?0:along)
}
export function barrel(b: Kit,x:number,y:number,z:number,h=.09,r=.008){
  b.cyl(x,y,z,r*.72,h+.007,small(api.rim),9)
  for (const i of [-1,0,1]) b.cyl(x,y+h*i/3,z,r,h/3-.0015,small(api.steel),9)
}
export function lock(b:Kit,x:number,y:number,z:number) {
  b.cyl(x,y,z+.002,.012,.007,api.steel,13,out)
  b.cyl(x,y,z+.006,.009,.003,small(api.brass),11,out)
  b.box(x,y,z+.008,.0028,.012,.001,small(api.ink))
}

export function label(title:string,sub='',bg='#23443e',fg='#ecdfc6',w=224,h=sub?70:42){
  return graphic(['L0',title,sub,bg,fg,w,h].join('/'),w,h,(g,w,h)=>{
    fill(g,bg,0,0,w,h)
    border(g,fg,3,3,w-6,h-6,1.4)
    type(g,title,w*.5,h*(sub?.354:.5),h*(sub?.424:.63),fg,w-16)
    if(sub)type(g,sub,w*.5,h*.744,h*.233,fg,w-16,'bold monospace')
    stain(g,w,h,.082)
  })
}
export function danger(legend='HIGH VOLTAGE'){
  return graphic('L0-danger-'+legend,196,103,(g,w,h)=>{
    fill(g,'#e5dcc0',0,0,w,h)
    border(g,'#252422',2,2,w-4,h-4,2)
    fill(g,'#a2311d',5,5,w-10,41)
    type(g,'DANGER',98,26,36,'#f7f0d2',w-25)
    type(g,legend,98,63,22,'#232420',w-16)
    line(g,'#342921',1.5,8,78,w-8,78)
    type(g,'AUTHORIZED PERSONNEL ONLY',98,87,12,'#232420',w-17,'bold monospace')
    stain(g,w,h,.124)
  })
}
// Return a folded impact mark to a metal lip. The flecks cluster at the
// specific contact site, without changing the surrounding paint batch.
export function nicks(b:Kit,x:number,y:number,z:number,w:number,seed:number,c:FinishSpec=small(api.iron)){
  const rand=rng(seed)
  for(let i=0;i<8;i++) b.box(x+w*(rand()-.5),y+rand()*.005,z+.0006+rand()*.0005,
    w*(.007+.144*rand()),.0007+rand()*.003,.0016,c,[0,0,(rand()-.5)*.46])
}
