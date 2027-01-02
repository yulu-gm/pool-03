// 04 uses two mounting planes. Both transport and the wet return on
// the floor use this schedule, including the two failed ballasts.
const supply=[
  [.213,.122,0],
  [0,.341,.329],
  [.428,.121,.129],
  [.084,.052,.157]
]
export const ribLamps=supply.map((line,i)=>line.map((power,j)=>{
  const spare=i===2&&j===2
  const color=spare?0xffcf98:i===1&&j===1?0xe6faee:i===0||i===3?0xdcf3ff:0xcfe8dc
  return {x:-3.773+i*4.925,z:7.08+j*4.44,y:3.998,power,color,circuit:spare?7:0}
}))
export const pendants=[
  {x:2.886,y:3.067,z:12.894,power:.325,color:0xffecd2,id:'04 locker task'},
  {x:8.973,y:3.109,z:10.638,power:.34,color:0xffd699,id:'04 gauge task'}
]
export const edge=.091,lensGain=5.24
