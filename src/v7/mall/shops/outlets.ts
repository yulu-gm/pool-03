import { k, type Joinery, type V } from '../../../galleria/kit.ts'
import { cable, rivet } from '../concourse/hardware.ts'
import { black, belt, buff, sides, steel } from './millwork.ts'

// Grounded duplex receptacle and moulded right-angle plugs. The coordinates
// returned here are the ends of the strain reliefs, in the caller's frame.
export function outlet(g: Joinery, x: number, y: number, wall: number, both = false) {
  const ends: V[] = []
  g.place(x, y, wall, 0, () => {
    g.box(0,0,.002,.076,.121,.005,0x8b8065,k.rubber)
    g.box(0,0,.006,.073,.116,.007,buff,k.laminate)
    rivet(g,0,0,.01,.0032,steel)
    for (const t of sides) {
      const v = t * .019
      g.rod([0,v,.009],[0,v,.012],.016,0xb4ab96,k.laminate,14,.015,true)
      if (!both && t > 0) {
        for (const u of sides) g.front(.0064*u,v+.003,.0124,.0023,u>0?.007:.008,black,k.rubber)
        g.rod([0,v-.006,.012],[0,v-.006,.0126],.0023,black,k.rubber,7,.0023,true)
        continue
      }
      const p = t > 0 ? .064 : .041
      g.rod([0,v,.011],[0,v,p],.0158,black,k.rubber,10,.012,true)
      for (let j = 0; j < 3; j++) {
        const a = .015 + j * .005
        g.rod([0,v,a],[0,v,a+.002],.016,belt,k.rubber,10)
      }
      const z = p-.009
      g.rod([0,v,z],[0,v-.028,z],.007,belt,k.rubber,8,.0047,true)
      ends.push([x,y+v-.027,wall+z])
    }
  })
  return ends
}

export function mains(g: Joinery, points: V[]) {
  const path:V[] = [points[0]]
  // Keep the plug and strain relief fixed. Use short quadratic fillets
  // on the bend so the cable is still tangent at each clip.
  for (let i=1; i<points.length-1; i++) {
    const a=points[i-1], b=points[i], c=points[i+1]
    for (let n=0;n<=3;n++) {
      const u=n/3, left=.41*(1-u)**2, right=.41*u*u
      path.push(b.map((v,j)=>v+(a[j]-v)*left+(c[j]-v)*right) as V)
    }
  }
  path.push(points[points.length-1])
  cable(g, path, .0039, 0x2c2825, k.rubber)
}
