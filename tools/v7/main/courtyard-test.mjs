import {walkTest} from './hotel-walk.mjs'
const paths={
  'court perimeter':[[-6.52,-14.38],[9.94,-14.38],[9.94,-.513],[-6.52,-.513],[-6.52,-14.38]],
  'desk to rear lamp':[[1.75,1.31],[1.75,-1.13],[-3.41,-1.13],[-3.41,-7.35],[-6.51,-7.35]],
  'cross court under trusses':[[-8.32,-1.05],[-6.26,-1.05],[-6.26,-7.35],[11.88,-7.35]],
}
const barriers=[]
for(const q of [-1,1]){
  const inside=1.75+q*4.01,outside=1.75+q*8.11
  paths['courtyard loop '+q]=[[inside,-1.05],[outside,-1.05],[outside,-14.4],[inside,-14.4],[inside,-1.05]]
  for(const t of [-1,1]){
    const post=-7.35+t*1.86,bench=-7.35+3.509*t
    barriers.push(['lamp '+q+' '+t,[inside,post],[1.75+q*6.35,post]])
    barriers.push(['bench '+q+' '+t,[outside,bench],[1.75+q*6.25,bench]])
  }
  barriers.push(['planter '+q,[inside,-13.316],[1.75+q*6.06,-13.316]])
  barriers.push(['sash '+q,[outside,-9.72],[1.75+q*9.45,-9.72]])
}
await walkTest('H+2','hotel',paths,{},barriers)
console.log(Object.keys(paths).length+' loop and passage routes in both directions, '+barriers.length+' barriers')
