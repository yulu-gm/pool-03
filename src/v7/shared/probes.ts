// Floor-local centres must be in air. Their radius limits influence so that
// reflections at a second desk can never borrow the first desk's room.
export const shellRows=168*2+84+42
export type Probe=[x:number,y:number,z:number,radius:number]
export function probeLayout(entries:Probe[]|undefined,incidence?:import('./incidence').Incidence,practical=false){
  if(!entries?.length)return
  if(entries.length>63||entries.some(p=>p.length!==4||!p.every(Number.isFinite)||p[3]<=0))
    throw Error('Invalid localized reflection field')
  const common={positions:entries,revision:1,width:512,height:Math.ceil(entries.length/8)*48}
  if(!incidence)return common
  const {rows,checksum,points,faces}=incidence
  const slopes={...common,revision:2,height:common.height+rows,gradients:{rows,checksum,points,faces}}
  const floorRows=incidence.floorRows
  const plates=floorRows?{...slopes,revision:3,height:slopes.height+floorRows,floorRows}:slopes
  const layout=incidence.shell?{...plates,revision:4,height:plates.height+shellRows,shell:incidence.shell}:plates
  return practical?{...layout,revision:5,practicalRows:rows,height:layout.height+rows}:layout
}
