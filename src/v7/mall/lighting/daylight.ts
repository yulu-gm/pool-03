import { byId } from '../plan.ts'

// One sun direction for both roofs and the moving figures. The solar disc
// is slightly widened by the diffusing glass. Slopes are metres per metre.
export const sun={x:-.316,z:.326,spread:.008}

function opening(id:'foam'|'east',y:number,nx:number,nz:number,rise:number){
  const {x,z}=byId[id]
  const halfX=nx*.95, halfZ=nz*.9
  return {id,x,z,y,nx,nz,halfX,halfZ,eaves:y+rise}
}

export const roofs=[
  opening('foam',9.7,12,6,1.47),
  opening('east',4.8,4,8,.92),
]
