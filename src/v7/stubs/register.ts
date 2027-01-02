import type { ImportArea, WingModule } from '../shared/contract'

const temporary=(load:ImportArea)=>Object.assign(load,{transient:true})

export const standIns: WingModule = {
  floors: {
    'B−2': temporary(async () => ({create:(await import('./index')).garage})),
    L0: temporary(async () => ({create:(await import('./index')).office})),
  },
  entries: {
    night:{ pose:{floor:'L0',x:16.27,y:0,z:-6.9,yaw:-Math.PI/2,pitch:-.036}, flags:{night:1,shadow:2} },
    ramp:{ pose:{floor:'B−2',x:20.67,y:0,z:11.2,yaw:-Math.PI/2,pitch:-.046}, flags:{power:1} },
  },
  views:{},
}
