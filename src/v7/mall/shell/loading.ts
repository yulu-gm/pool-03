import { type Joinery, k } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import { brass, bronze, dark, ivory, rubber, sides, solid, steel, teal } from './fabric.ts'
import { cable, rivet, rounded } from '../concourse/hardware.ts'

// Reused service openings keep the mortises, closer mounting plate and
// painted-over fasteners. No arm or hinge pin hangs over an empty doorway.
export function strippedFrame(g: Joinery, t: number, opening: number, depth: number, h: number) {
  for (const y of [.304, 1.217, h - .29]) {
    g.place(t * (opening - .001), y, depth - .052, -t * Math.PI / 2, () => {
      g.front(0, 0, 0, .084, .132, 0x685a48, k.steel)
      g.front(.002, 0, .001, .074, .126, 0x888270, k.steel)
      for (const a of sides) for (const b of sides)
        g.front(.021 * a, .042 * b, .0022, .008, .008, dark, k.rubber)
    })
  }
  const x = t * (opening - .228)
  g.box(x, h + .065, depth + .002, .321, .084, .005, 0x736d5c, k.enamel)
  for (const a of sides) for (const b of sides)
    g.front(x + .134 * a, h + .065 + .024 * b, depth + .005, .01, .01, rubber, k.steel)
}

// Pair of hollow metal doors held open against the phone lobby wall. Local
// +Z faces the lobby. The exposed dock sides carry horizontal panic bars.
export function loadingDoors(g: Joinery, s: Survey, opening: number, depth: number, h: number) {
  const wall = depth - .075, hinge = depth + .018
  const z = hinge + .084, width = opening - .024, height = h - .047
  const gap = .022, face = .023
  for (const t of sides) {
    const x = t * (opening + gap + width / 2)
    const pin = t * (opening + .004)
    solid(g, s, 'loading:leaf', x, z, width, face * 2, .023, height + .023)
    solid(g, s, 'loading:push', x, z + .068, width - .064, .09, .957, 1.069)
    g.place(x, 0, z, 0, () => {
      const color = t > 0 ? 0x53736d : 0x4c6963
      g.box(0, .023 + height / 2, 0, width, height, .046, color, k.enamel)
      g.detail(9, () => {
        for (const a of sides) {
          const edge = a * (width / 2 - .015)
          g.box(edge, .023 + height / 2, face, .031, height - .005, .006, teal, k.enamel)
        }
        g.box(0, .035, 0, width - .009, .036, .055, rubber, k.rubber)
        // Brushed kick plate, fixing screws and stepped edge protection.
        g.box(0, .262, face + .002, width - .038, .412, .005, 0x959084, k.stainless)
        for (const a of [-.46, 0, .46]) for (const y of [.079,.448]) rivet(g, a, y, .028, .005, dark)
        g.front(0, .46, .028, width - .052, .004, 0xaba08c, k.steel)
        for (const a of sides) {
          const u = .408 * a
          g.box(u, 1.012, .048, .122, .111, .056, 0x635e54, k.steel)
          g.box(u, 1.012, .082, .083, .086, .036, 0x93948a, k.stainless)
          for (const y of [.977, 1.049]) rivet(g, u, y, .1, .0045)
        }
        rounded(g, 0, 1.013, .094, .826, .065, .042, .014, steel, k.stainless)
        g.front(0, 1.015, .116, .7, .031, 0x575a54, k.rubber)
        g.sign('dock:push', 0, 1.015, .117, .187, .026, 152, 24, k.print)
        // Inspection tag only on the active leaf, missing decal on the other.
        if (t > 0) {
          g.box(.231, 1.544, .025, .219, .296, .005, bronze, k.brass)
          g.sign('dock:card', .231, 1.542, .029, .204, .277, 156, 216, k.print)
          rivet(g, .231, 1.681, .03, .005)
        } else {
          g.front(.086, 1.56, .024, .272, .113, 0x56706a, k.enamel)
          for (const a of sides) g.front(.086 + .122 * a, 1.56, .025, .008, .008, dark, k.steel)
        }
        // Rear magnetic keeper extends all the way from the wall to the leaf.
        const u = .368 * t
        g.box(u, .424, wall - z + .014, .124, .142, .03, dark, k.steel)
        g.rod([u, .424, wall - z + .024], [u, .424, -.023], .04, steel, k.steel, 10, .048, true)
      })
    })
    for (const y of [.304,1.217,h - .29]) {
      g.box(pin + t * .038, y, depth + .007, .082, .154, .016, steel, k.stainless)
      g.box(pin + t * .013, y, (hinge + z) / 2, .014, .114, z - hinge, brass, k.brass)
      g.box(pin + t * .033, y, z, .042, .114, .018, bronze, k.steel)
      g.rod([pin,y - .081,hinge],[pin,y + .081,hinge], .015, bronze, k.steel, 9, .015, true)
      for (const a of sides) {
        const v = y + a * .061
        g.rod([pin,v - .009,hinge], [pin,v + .009,hinge], .017, steel, k.steel, 9)
        rivet(g, pin + t * .048, v, depth + .016, .005)
      }
    }
    // A two-link closer spans the jamb. Both pivots are anchored.
    const a = t * (opening - .131), b = t * (opening + .384)
    g.box(a - t * .045, h + .059, depth + .039, .302, .088, .082, 0x716e62, k.enamel)
    g.rod([a, h - .034, depth + .064],[a, h + .02, depth + .064], .019, steel, k.steel, 8)
    g.box(b, h - .063, z + .043, .132, .064, .048, steel, k.steel)
    g.rod([a,h - .032,depth + .064],[pin + t * .081,h - .032,z + .124],.013,dark,k.steel,6)
    g.rod([pin + t * .081,h - .032,z + .124],[b,h - .043,z + .049],.011,steel,k.steel,6)
    g.rod([pin + t * .081,h - .048,z + .124],[pin + t * .081,h - .013,z + .124],.021,bronze,k.steel,8,.021,true)
  }
  const y = h + .537
  g.box(0, y, wall + .073, 2.184, .482, .149, dark, k.enamel)
  for (const a of sides) {
    g.box(0, y + a * .215, wall + .146, 2.138, .018, .023, brass, k.brass)
    for (const t of sides) rivet(g, 1.071 * t, y + a * .211, wall + .149, .0065)
    g.lamp(.547 * a, y - .039, wall + .216, 0xdaf2dd, .101, .166, 0)
  }
  g.sign('path:LOADING J', 0, y, wall + .15, 2.108, .393, 528, 96, k.neon, ivory, 1.36)
  g.box(1.653, y, wall + .043, .193, .191, .088, 0x8d897c, k.enamel)
  g.box(1.653, y, wall + .093, .178, .176, .014, steel, k.steel)
  for (const a of sides) rivet(g, 1.653 + a * .065, y - a * .064, wall + .1, .006)
  cable(g, [[1.08,y,wall + .05],[1.596,y,wall + .05]], .014, steel, k.steel)
  g.rod([1.653,y + .083,wall + .041],[1.653,4.8,wall + .041],.014,steel,k.steel,8)
  for (const v of [y + .28,4.361,4.779]) g.box(1.653,v,wall + .031,.061,.034,.063,bronze,k.steel)
}
