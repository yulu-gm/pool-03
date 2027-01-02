// Floor-local centres must be in air. Their radius limits influence so that
// reflections at a second desk can never borrow the first desk's room.
export const shellRows=168*2+84+42
// Four horizontal slices, 128 cells per slice. Opposite corners are
// local metres at the outer faces of the volume. Density is extinction /m.
export type Air={lo:[number,number,number];hi:[number,number,number];rows:number;density:number}
export type Probe=[x:number,y:number,z:number,radius:number]
export function probeLayout(entries:Probe[]|undefined,incidence?:import('./incidence').Incidence,practical=false,air?:Air){
  if(air){
    if(!entries?.length||!incidence)throw Error('Scattering requires a directional field')
    if(!Number.isInteger(air.rows)||air.rows<4||air.rows>256||!(air.density>0&&air.density<=.012)||
      air.lo?.length!==3||air.hi?.length!==3||
      [0,1,2].some(i=>!(Number.isFinite(air.lo[i])&&Number.isFinite(air.hi[i])&&air.hi[i]>air.lo[i])))
      throw Error('Invalid scattering volume')
  }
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
  const local=practical?{...layout,revision:5,practicalRows:rows,height:layout.height+rows}:layout
  return air?{...local,revision:6,air,height:local.height+air.rows}:local
}
