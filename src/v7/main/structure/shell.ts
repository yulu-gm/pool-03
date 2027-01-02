import type { Kit, FinishSpec, Source } from '../../shared/kit'
import { floors, rooms, type Floor, type MainRoom } from '../../shared/world'
import { sides, pi, ink, trim, ochre, pile, lino, cove, reveal, bronze, nickel, putty, recess, plate } from './finish'

type Room = (typeof rooms)[MainRoom]
type Door = Room['doors'][number]
type Side = 'N'|'S'|'E'|'W'
type Edge = {r:Room; side:Side; sign:number; a:number; b:number}
type Cut = {d:Door; u:number}
type Line = {alongX:boolean; v:number; edges:Edge[]; cuts:Cut[]}

// V7H dimensions are already in metres. Keep walls centred on the measured
// grid. Portal jambs reduce the nominal opening by 160 mm on either side.
// Options are keyed by room id, while customDoors uses a door's shared key.
export type ShellOptions = {
  skipFloors?: string[]
  omitExterior?: string[] // e.g. ['cord:S'] for a custom glazed elevation
  omitWall?: string[] // e.g. ['welllane'] to own both faces of the entire shared wall
  heights?: Record<string,number>
  floors?: Record<string,FinishSpec>
  walls?: Record<string,FinishSpec> // An elevation, e.g. 'med:E', can override a room finish.
  customDoors?: string[]
  transoms?:{axis:'x'|'z';line:number;start:number;end:number;sill:number;head:number}[]
  ceilings?: Record<string,FinishSpec>
  lights?: Source[]
}
const outside = .30, inside = .20
const custom = ['welllane','baypipe','bayramp','frontclock','copywet','ghosthall']
const officeVinyl = new Set(['wet','gate','tea','west','stair','ghost','copy','cloth'])
const worn = ink('concrete', 0x9c9991)
const tile = ink('poolTile',0xcccfc7)
const ivory = ink('plaster',0xd2d0c0)
const pale = ink('wallpaper',0xdfcba2)
const mat = ink('carpet',0x7e5747)
const spa = ink('poolTile',0xd9e0d7)
const lining = ink('paint',0xb2b5a9)
const bead = trim('rubber',0x635448,.52)
const ceilingTrim = trim('enamel',0xb7b39f,.59)
// Continuous three-piece skirting and ceiling angle on both faces
// of each sealed office partition. The disappearing bay uses this
// exact section, including the 12 mm foot and 7 mm cap bead.
export function officeTrim(k:Kit,center:number,length:number,face:number,top:number){
  const d=Math.sign(face)
  k.box(center,.059,face+d*.006,length,.118,.012,cove)
  k.box(center,.12,face+d*.009,length,.007,.014,bead)
  k.box(center,.006,face+d*.017,length,.012,.015,recess)
  k.box(center,top-.012,face+d*.012,length,.024,.024,ceilingTrim)
}
const write = new Map<string,[string,string,string]>([
  ['desk',['REGISTRATION','VISITORS','01']],
  ['hall',['EAST CORRIDOR','','E']],
  ['typing',['TYPING POOL','RECORDS DIVISION','14']],
  ['tea',['BREAK ROOM','EMPLOYEES ONLY','15']],
  ['gate',['STAIRS','MECHANICAL ACCESS','C']],
  ['west',['WEST STAIR','POOL LEVEL','A']],
  ['copy',['DUPLICATING','','07']],
  ['cloth',['LINEN STORES','','09']],
  ['meet',['CONFERENCE','','11']],
  ['stair',['REAR STAIR','TELEPHONE EXCHANGE','E']],
  ['wait',['PAYMENTS','','03']],
  ['sun',['SWIMMING POOL','WEST STAIR','A']],
  ['deck',['HIGH BOARD','NO PUBLIC ACCESS','B']],
  ['pipe',['PLANT ROOM','AUTHORIZED STAFF','C']],
  ['back',['EQUIPMENT','B1 VIDEO FEED','D']],
  ['pbx',['SWITCHBOARD','EXCHANGE ACCESS','E']]
])
const pos = (d:Door) => d.s==='N'||d.s==='S'?d.x:d.z

function linework(list:Room[]) {
  const lines = new Map<string,Line>()
  for(const r of list) for(const side of ['N','S','E','W'] as const){
    const alongX=side==='N'||side==='S'
    const v=({N:r.t, S:r.b, E:r.right, W:r.l})[side]
    const key=(alongX?'x':'z')+v
    let line=lines.get(key)
    if(!line)lines.set(key,line={alongX,v,edges:[],cuts:[]})
    line.edges.push({r,side,sign:side==='E'||side==='N'?1:-1,a:alongX?r.l:r.t,b:alongX?r.right:r.b})
    for(const d of r.doors)if(d.s===side&&!line.cuts.some(c=>c.d.key===d.key))line.cuts.push({d,u:pos(d)})
  }
  return lines
}

function frame(b:Kit,d:Door,rims:Edge[],thick:number,l0:boolean) {
  const width=d.width, y=d.up, head=d.tag?2.40:2.29, depth=.36, h=head+.16
  const channel=d.tag?ink('enamel',0x77776a,.47):ink('enamel',0x83705a,.46)
  const facing=d.tag?putty:bronze
  // Head butts the wall above, the jamb stops below it. Leave a reveal
  // inside the face trim instead of laying full-height plates over the wall.
  b.box(0,y+head+.08,0,width,.16,depth-.036,channel)
  b.block(0,y+head+.08,0,width,.16,depth,'lintel:'+d.key)
  for(const s of sides) {
    const x=s*(width/2-.08)
    b.box(x,y+head/2,0,.16,head,depth-.036,channel)
    b.block(x,y+head/2,0,.16,head,depth,'jamb:'+d.key)
    if(!l0)continue
    // Recessed reveal, cap on a folded steel return, and a low scuff panel.
    for(const a of sides){
      b.box(x,y+head/2,a*.165,.16,head,.006,reveal)
      b.box(x+s*.009,y+head/2,a*.174,.142,head,.012,facing)
      b.box(x+s*.009,y+.146,a*.182,.139,.292,.004,nickel)
    }
  }
  for(const e of rims){
    const side=e.sign
    b.box(0,y+h-.08,side*.171,width,.16,.018,facing)
    if(l0){
      b.box(0,y+h-.143,side*.182,width-.035,.011,.004,reveal)
      const dest=e.r.doors.find(q=>q.key===d.key)?.o, name=dest&&write.get(dest)
      if(name&&dest!=='hall'&&!['ghost','ghostcloth'].includes(d.key)){
        // Read normally from each side. The plate is seated on the actual
        // wall, with a small air gap between it and the projecting head.
        b.group(0,0,side*thick/2,side>0?0:pi,k=>plate(k,0,y+h+.17,0,.87,.211,...name,false,390))
      }
    }
  }
  // A cap strip over the two cut flooring rolls, with dark bevels and
  // brushed countersunk retainers. It never becomes a stand-alone step.
  const span=width-.327
  b.box(0,y+.0025,0,span,.005,.128,nickel)
  if(l0){
    for(const s of sides)b.box(0,y+.0047,s*.056,span,.002,.005,recess)
    for(const s of [-.455,-.15,.15,.455])b.cyl(s*span,y+.0055,0,.006,.002,reveal,7)
  }
}

export function shell(b: Kit, floor: Floor, o: ShellOptions={}) {
  const list=floors[floor].rooms.map(id=>rooms[id as MainRoom]).filter(Boolean)
  const l0=floor==='L0', pool=floor==='P−1'||floor==='00', garage=floor==='B−2', hotel=floor==='H+2'
  const excluded=new Set([...custom,...o.customDoors??[]])
  const wall=({r:{id},side}:Edge)=>o.walls?.[id+':'+side]??o.walls?.[id]??(l0?(['gate','wet','west'].includes(id)?lining:ochre):garage?worn:pool?spa:hotel?pale:ivory)
  const height=(r:Room)=>o.heights?.[r.id]??(r.id==='deck'?5.45:r.h)
  for(const r of list){
    if(!o.skipFloors?.includes(r.id)){
      const surface=o.floors?.[r.id]??(l0?(officeVinyl.has(r.id)?lino:pile):garage?worn:pool?tile:hotel?mat:lino)
      b.box(r.x,-.125,r.z,r.w,.25,r.d,surface)
      b.walk(r.x,0,r.z,r.w,r.d,r.id)
    }
    const top=o.ceilings?.[r.id]
    if(top!=null)b.box(r.x,height(r)+.045,r.z,r.w,.09,r.d,top)
  }
  // The slab continues under the partitions. Mark the buried chart
  // margins for transport without shortening a wall or changing a sill.
  const partition=(s:FinishSpec)=>l0&&typeof s==='object'?{...s,partition:true}:s
  const lines=linework(list)
  // A wall run may be only partially shared with the next room. Split at
  // neighbouring ends and cut the door once, never once per facing room.
  for(const {alongX,v,edges,cuts} of lines.values()){
    const panes=o.transoms?.filter(p=>p.axis===(alongX?'x':'z')&&Math.abs(p.line-v)<.0001)??[]
    const breaks=[...new Set([
      ...panes.flatMap(p=>[p.start,p.end]),
      ...edges.flatMap(e=>[e.a,e.b]),
      ...cuts.flatMap(({u,d})=>[u-d.width/2,u+d.width/2])
    ])].sort((a,b)=>a-b)
    b.group(alongX?0:v,0,alongX?v:0,alongX?0:-pi/2,k=>{
      for(let i=1;i<breaks.length;i++){
        const lo=breaks[i-1],hi=breaks[i],m=(lo+hi)/2,len=hi-lo
        if(len<.00001)continue
        const active=edges.filter(e=>e.a<m&&e.b>m)
        if(!active.length)continue
        if(active.length===1&&o.omitExterior?.includes(active[0].r.id+':'+active[0].side))continue
        if(active.length===2&&o.omitWall){
          const a=active[0].r.id,b=active[1].r.id
          if(o.omitWall.includes(a+b)||o.omitWall.includes(b+a))continue
        }
        const thick=active.length>1?inside:outside
        const H=Math.max(...active.map(e=>height(e.r)))
        const cut=cuts.find(({u,d})=>Math.abs(m-u)<d.width/2)
        const emit=(start:number,end:number)=>{
          const y=(start+end)/2,h=end-start
          if(h<.0001)return
          const a=wall(active[0])
          if(active.length===1 || a===wall(active[1])){
            k.box(m,y,0,len,h,thick,partition(a))
          }else{
            for(const e of active)k.box(m,y,e.sign*thick/4,len,h,thick/2,partition(wall(e)))
          }
          k.block(m,y,0,len,h,thick,'wall:'+active[0].r.id+':'+active[0].side)
        }
        if(cut){
          const {u,d}=cut
          if(excluded.has(d.key))continue
          if(d.up>0)emit(0,d.up)
          emit(d.up+(d.tag?2.56:2.45),H)
          if(lo<=u&&hi>u)k.group(u,0,0,0,f=>frame(f,d,active,thick,l0))
          continue
        }
        const pane=panes.find(p=>p.start<m&&p.end>m)
        if(pane){
          const {sill,head}=pane,h=head-sill,y=(sill+head)*.5
          if(sill<2.13||head>H||h<.24||len<.25)throw Error('Invalid fixed transom')
          emit(0,sill);emit(head,H)
          const metal=trim('enamel',0x636865,.39)
          for(const sign of sides){
            k.box(m,sill+h/2+sign*(h-.056)/2,0,len,.056,thick+.018,metal)
            k.box(m,sill+h/2+sign*(h-.13)/2,0,len-.082,.016,.066,recess)
          }
          k.box(m,sill-.013,0,len+.067,.028,thick+.141,putty)
          const n=Math.ceil(len/2.26)
          for(let i=0;i<=n;i++){
            const u=lo+.032+(len-.064)*i/n
            k.box(u,y,0,.064,h-.112,.129,metal)
            k.block(u,y,0,.064,h,.139,'transom:mullion')
          }
          k.box(m,y,0,len-.075,h-.126,.013,trim('glass',0x9ebec3,.12))
          k.block(m,y,0,len,h,.017,'transom:glass')
        }else emit(0,H)
        for(const e of active){
          // Cut cove, toe and top angle to the actual inside corner. Along
          // a partially shared segment there can be a 50 mm change in depth.
          const returns=(p:number)=>{
            if(p!==e.a&&p!==e.b)return 0
            const row=lines.get((alongX?'z':'x')+p)
            const sign=e.sign*(alongX?1:-1)
            const pt=v+sign*.001
            return (row?.edges.filter(q=>q.a<pt&&q.b>pt).length??1)>1?inside/2:outside/2
          }
          const left=lo+returns(lo),right=hi-returns(hi),length=right-left
          if(length<.008)continue
          const d=e.sign,center=(left+right)/2
          if(l0){officeTrim(k,center,length,d*thick/2,H);continue}
          const rounded=hotel
          if(rounded||floor==='N+1'){
            k.box(center,.059,d*(thick/2+.006),length,.118,.012,hotel?bronze:cove)
            if(rounded){
              k.box(center,.12,d*(thick/2+.009),length,.007,.014,bead)
              k.box(center,.006,d*(thick/2+.017),length,.012,.015,recess)
            }
          }
        }
      }
    })
  }
  for(const light of o.lights??[])b.light(light)
}
