import { type Joinery, k } from '../../../../galleria/kit.ts'
import { type Survey, obstacle, rect } from '../../../shared/space.ts'

export const sides = [-1,1] as const
export const brass = 0xbd995f, oxide = 0x82623e, iron = 0x312e2c, walnut = 0x7c4830
export const felt = 0x353439, carpet = 0x565569, stripe = 0x865043
export const slab = 1.65, deckEdge = -10.31

// Surveyed chair pitch with the cross aisle behind C. The two walking
// lanes on the outside of the retaining skirts remain at entrance level.
export const rake = (i:number) => ({
  z: -25 + 7.4 + 1.18*i + (i>=3 ? .8 : 0),
  y: i*.30 + (i>=3 ? .15 : 0),
  depth: i===2 ? 1.98 : 1.18,
})

export function terraces(g: Joinery, s: Survey) {
  function tier(id:string, x:number, y:number, z0:number, width:number, depth:number, c:number) {
    const z = z0+depth/2
    if (y>0) {
      g.box(x,y/2,z,width,y,depth,c,k.carpet,31)
      // The riser is solid to a body approaching from below. Once on the
      // previous tread, the remaining 150 mm are within the step allowance.
      s.block(obstacle(id,x,z,width,depth,y))
      s.support({id, ...rect(x,z,width,depth), y})
    }
  }
  for (let i=0; i<6; i++) {
    const {z,y,depth} = rake(i)
    const start=z-.59
    for (const side of sides) {
      // Behind row C, continue the upper tread straight across. Leaving
      // the full 1.98 m plinth at seat level would introduce a 300 mm
      // drop at the only wide break in the rake.
      if(i===2) {
        const cut=z+.483
        tier('film:bank',side*3.71,y,start,6.08,cut-start,carpet)
        tier('film:transfer',side*3.71,y+.3,cut,6.08,start+depth-cut,carpet)
        const low=side*3.71-3.009, high=side*3.71+3.009
        g.flat(low,high,cut+.019,cut+.036,y+.303,brass,k.brass)
        g.flat(low,high,cut+.044,cut+.071,y+.303,stripe,k.carpet)
      } else tier('film:bank',side*3.71,y,start,6.08,depth,carpet)
      if (i>0) {
        // Flush aluminium nosing and a narrow non-slip insert.
        const x=side*3.71
        g.box(x,y-.011,start-.002,6.074,.029,.014,oxide,k.brass,31)
        g.flat(x-3.037,x+3.037,start+.005,start+.053,y+.0035,iron,k.rubber)
      }
    }
    const count = i===5 ? 1 : i===2 ? 3 : 2
    const step = depth/count
    for (let j=0;j<count;j++) {
      const rise=y+j*.15, edge=start+step*j
      for (const x of [-7.19,0,7.19]) {
        const w=x===0 ? 1.34 : .88
        tier('film:aisle',x,rise,edge,w,step,carpet)
        if (!rise) continue
        g.detail(8,()=>{
          g.box(x,rise-.011,edge+.009,w-.006,.03,.028,oxide,k.brass,31)
          g.flat(x-w/2+.003,x+w/2-.003,edge+.023,edge+.071,rise+.004,iron,k.rubber)
          g.flat(x-w/2+.003,x+w/2-.003,edge+.071,edge+.082,rise+.004,brass,k.brass)
          for (const side of sides) {
            const u=x+side*(w*.5-.056)
            g.flat(u-.011,u+.011,edge+.082,edge+step-.009,rise+.003,stripe,k.carpet)
            // An amber lens in the grip channel at each end of the
            // nosing. An operator walking DOWN cannot see a riser lamp.
            const a=u-side*.024
            g.flat(a-.051,a+.051,edge+.027,edge+.068,rise+.005,oxide,k.brass)
            g.flat(a-.041,a+.041,edge+.032,edge+.063,rise+.006,0xffab51,k.backup,false,1.38)
          }
        })
        g.place(x,rise,edge,Math.PI,()=>{
          // A hooded, low voltage tread light shines out through the
          // riser onto the lower tread, on the independent exit circuit.
          g.box(0,-.081,.006,.316,.063,.021,iron,k.enamel)
          g.box(0,-.073,.021,.275,.035,.009,oxide,k.brass)
          g.front(0,-.079,.026,.237,.014,0xffaf58,k.backup,1.46)
          g.box(0,-.054,.023,.286,.012,.025,iron,k.steel)
          g.lamp(0,-.078,.052,0xffbf73,.092,.114,-3)
        })
      }
    }
  }
  tier('film:landing',0,slab,deckEdge,15.26,-7.1-deckEdge,carpet)
  // Retaining walls are solid, including the horizontal returns below the
  // handrail. Align their top with each seat plinth and turn up at the
  // landing to protect the drop down to the two exit corridors.
  for (const side of sides) {
    for (let i=1;i<=6;i++) {
      const {z,y,depth} = i===6 ? {z:deckEdge+.59,y:slab+.055,depth:-7.1-deckEdge} : rake(i)
      const x = side*7.684, z0=z-.59, mid=z0+depth/2, h=y+.822
      s.block(obstacle('film:cheek',x,mid,.128,depth,h+.056))
      g.box(x,h/2,mid,.108,h,depth,0x483d3f,k.twill,31)
      g.box(x,h+.026,mid,.128,.052,depth,walnut,k.wood)
      g.box(x,h-.033,mid,.118,.017,depth-.008,brass,k.brass)
      g.box(x,.077,mid,.116,.154,depth-.008,iron,k.rubber,31)
      g.box(x,h*.50,z0+.025,.124,h-.19,.047,iron,k.steel,15)
      if (i<6) for (const back of sides) {
        const out=side*back
        g.place(out*.055+x,y+.595,z0+.234,out*Math.PI/2,()=>{
          g.box(0,0,.005,.216,.154,.012,brass,k.brass)
          g.sign('a2:row:'+i,0,0,.012,.201,.14,120,84,k.print)
        })
      }
    }
  }
}
