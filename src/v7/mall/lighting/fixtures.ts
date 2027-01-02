import { type Joinery, k, random, type V } from '../../../galleria/kit.ts'
import { byId } from '../plan.ts'
import { windows } from '../shell/marquees.ts'
import { rows } from '../circuits.ts'
import { roofs } from './daylight.ts'

type Room = { id: string; x: number; z: number; w: number; d: number }

// The visible diffuser and the transport aperture are made by the same
// operation. Positions are the centres of the 1200 × 600 mm ceiling bays.
// Negative lamp types are long tubes. Type 3 and -3 share a battery circuit.
const white = 0xc6c1ae, trim = 0x79796c, dark = 0x383933
function pan(g: Joinery, x: number, y: number, z: number, color: number, watts: number,
  strip = false, cell = false) {
  const w = strip ? .103 : .294
  const drop = strip ? .128 : .048
  const y0 = y - drop
  g.box(x, y - drop / 2, z, 1.192, drop, 2 * w, white, k.enamel, 47)
  g.box(x, y0 - .003, z, 1.163, .01, 2 * w - .035, dark, k.steel, 47)
  const margin = strip ? .033 : .042, span = w - margin
  if (watts) {
    // End caps and a translucent prismatic lens below the sheet metal.
    g.flat(x - .553, x + .553, z - span, z + span, y0 - .009, color,
      cell ? k.backup : k.bulb, true, strip ? 2.36 : 2.61)
    g.lamp(x, y0 - .019, z, color, watts, .546, cell ? -3 : strip ? -2 : -1)
  } else g.flat(x - .553, x + .553, z - span, z + span, y0 - .009, 0xaca790, k.enamel, true)
  for (const q of [-1, 1]) {
    g.box(x, y0 - .012, z + q * (span + .007), 1.122, .012, .016, trim, k.steel, 47)
    if (strip) g.box(x + q * .427, y0 - .016, z, .014, .017, span * 2, trim, k.steel, 47)
    else g.box(x + q * .563, y0 - .011, z, .019, .015, span * 2, trim, k.steel, 47)
  }
  if (!strip)
    g.box(x, y0 - .014, z, 1.12, .017, .013, white, k.enamel, 47)
}

function can(g: Joinery, x: number, y: number, z: number, emergency: boolean) {
  const t = emergency ? 0xffc084 : 0xffe2b6
  g.lathe(x, z, [[y - .033, .084], [y - .033, .121], [y, .125]], trim, k.steel, 10)
  g.rod([x, y - .036, z], [x, y - .03, z], .084, t, emergency ? k.backup : k.bulb, 10, .084, true)
  g.lamp(x, y - .046, z, t, emergency ? 1.42 : 2.35, .081, emergency ? 3 : 2)
}

// A steel-framed, shallow pitched rooflight. The return, gasket and purlin
// depths are modelled, so the cast lattice deforms correctly over the void.
function lantern(g: Joinery, roof:typeof roofs[number]) {
  const {id,y,nx,nz,halfX:x,halfZ:z,eaves}=roof
  const room=byId[id], X = room.w / 2, Z = room.d / 2
  const rail = 0x626765, cap = 0x92968b, jamb = 0xb9b8a9
  const curb = y + .22, ridge = eaves + z * .137
  const side = [-1, 1]
  g.group('lantern-' + room.id)
  g.place(room.x, 0, room.z, 0, () => {
    g.detail(8, () => {
      for (const s of side) {
        g.flat(-X, X, s * (Z + z) / 2 - (Z - z) / 2,
          s * (Z + z) / 2 + (Z - z) / 2, y, 0xd2cebf, k.render, true)
        g.flat(s * (X + x) / 2 - (X - x) / 2, s * (X + x) / 2 + (X - x) / 2,
          -z, z, y, 0xd2cebf, k.render, true)
        g.box(0, y + .044, s * (z + .13), x * 2 + 1.08, .332, .26, jamb, k.fascia)
        g.box(s * (x + .13), y + .044, 0, .26, .332, z * 2, jamb, k.fascia)
        // Flashing descends over the curb. The dark slip joint hides cut edges.
        for (const h of [curb, eaves]) {
          g.box(0, h, s * z, x * 2 + .23, .107, .166, rail, k.steel)
          g.box(s * x, h, 0, .166, .107, z * 2 - .166, rail, k.steel)
        }
        g.wall(0, (eaves + curb) / 2, s * z, x * 2, eaves - curb,
          s < 0 ? 0 : Math.PI, 0xa1d9f3, k.sky)
        g.wall(s * x, (eaves + curb) / 2, 0, z * 2, eaves - curb,
          -s * Math.PI / 2, 0xa1d9f3, k.sky)
        const edge = s * z
        const a: V = [-x, eaves, edge], b: V = [x, eaves, edge]
        const c: V = [x, ridge, 0], d: V = [-x, ridge, 0]
        if (s < 0) g.panel(a, b, c, d, 0xaeddfa, k.sky)
        else g.panel(d, c, b, a, 0xaeddfa, k.sky)
        // Triangular gable panes, each facing into the room.
        for (const end of side) {
          const l: V = [end * x, eaves, edge], m: V = [end * x, eaves, 0], u: V = [end * x, ridge, 0]
          if (s === end) g.panel(l, u, m, m, 0xa1d9f3, k.sky)
          else g.panel(l, m, u, u, 0xa1d9f3, k.sky)
        }
      }
    })
    g.detail(4, () => {
      for (let j = 0; j <= nx; j++) {
        const px = -x + 1.9 * j
        for (const sign of side) {
          g.box(px, (curb + eaves) / 2, sign * z, .091, eaves - curb, .129, rail, k.steel)
          g.box(px, curb + .113, sign * (z - .05), .192, .202, .07, cap, k.steel)
          g.rod([px, eaves - .041, sign * z], [px, ridge - .041, 0], .071, rail, k.steel, 4)
          if (j % 2 === 0) {
            // Tension rod tied to a pair of welded gussets at the wall plate.
            g.rod([px, eaves - .164, sign * z], [px, eaves - .164, 0], .022, rail, k.steel, 5)
            g.rod([px, eaves - .164, sign * z * .55], [px, eaves - .065, 0], .028, cap, k.steel, 4)
          }
        }
        if (j % 2 === 0) g.rod([px, eaves - .164, 0], [px, ridge, 0], .026, cap, k.steel, 5)
      }
      for (let j = 1; j < nz; j++) {
        const pz = -z + 1.8 * j
        for (const s of side)
          g.box(s * x, (curb + eaves) / 2, pz, .117, eaves - curb, .079, rail, k.steel)
        g.box(0, ridge - Math.abs(pz) * .137 - .036, pz, x * 2,
          j === nz / 2 ? .135 : .082, j === nz / 2 ? .113 : .053, rail, k.steel)
      }
    })
  })
}

// Positions are on the actual suspended grid, never a regular field of
// shadowless point lights. A few of the old ballasts have burnt out.
type Bank = [number[], number[], number, number]
const banks: Record<string, Bank> = {
  phone: [[-37.2, -31.2], [-5.4, 0, 6, 12.6, 17.4], 0xffe5bc, 3.93],
  store: [[10.8, 15.6, 19.2], [-5.4, 0, 6, 12, 17.4], 0xffeccb, 2.86],
  prom: [rows.prom.x, [rows.prom.z], 0xe0f4e2, 3.26],
  northWalk: [rows.north.x, [rows.north.z], 0xefedcd, 3.22],
  lab: [[-25.2, -21.6], [-17.4, -13.8], 0xffdeb3, 2.45],
  optics: [[-18, -13.2], [-18, -14.4], 0xe5fbff, 3.28],
  gifts: [[-9.6, -4.8], [-18, -14.4], 0xffdfae, 2.12],
  disc: [[0, 4.8], [-18, -14.4], 0xefd5bd, 2.16],
  watch: [[13.2, 16.8], [-20.4, -14.4], 0xffde9e, 2.11],
  arcade: [[-24, -19.2, -14.4], [-34.8, -30], 0xaac9ff, 1.14],
  books: [[-8.4, -3.6, 1.2], [-34.8, -30], 0xffeac9, 2.97],
  electro: [[7.2, 12, 18], [-34.8, -30], 0xd5efee, 2.33],
  westCut: [[9.6], [-20.4, -14.4], 0xe4f4d7, 2.65],
  eastCut: [[20.4], [-20.4, -14.4], 0xe4f4d7, 2.65],
  phoneLink: [[-30], [-15.6, -10.2], 0xdde6d3, 2.4],
  courtLink: [[25.2], [-15.6, -10.2], 0xdde6d3, 2.4],
  alley: [[-24, -18, -12, -6, 0, 4.8], [-21.6], 0xc7e7dc, 2.5],
  stockRun: [[-25.2, -18, -10.8, -3.6, 3.6, 10.8, 18], [-38.4], 0xb5d6d8, 2.31],
}

export function* fixtures(g: Joinery, rooms: readonly Room[]) {
  for(const roof of roofs){
    lantern(g,roof)
    yield
  }
  const rand = random(731601)
  g.detail(4, () => {
    g.group('lights-windows')
    for (const { index, x, z, base, yaw, span } of windows) {
      if (![0, 3, 6, 7, 9, 10, 11, 15, 16, 19, 20, 24].includes(index)) continue
      g.place(x, base, z, yaw, () => {
        const colour = index % 3 === 1 ? 0xffe2bc : 0xffc685
        // Tiny recessed lamps mounted to the display hood, between its
        // opaque backing and the shutter, raking across the old stock.
        for (const side of [-1,1]) {
          const x = side * span * .263
          g.rod([x,2.869,-.402],[x,2.938,-.402],.092,trim,k.steel,9,.096,true)
          g.rod([x,2.865,-.402],[x,2.868,-.402],.059,colour,k.bulb,9,.059,true)
          g.lamp(x,2.853,-.402,colour,index===9||index===10?2.37:1.09,.063,2)
        }
      })
    }
  })
  yield
  for (const room of rooms) {
    const bank = banks[room.id]
    if (!bank) continue
    g.detail(4, () => {
      g.group('lights-' + room.id)
      const [xs, zs, color, flux] = bank
      const strip = /Link|Cut|alley|stockRun/.test(room.id)
      let i = 0
      for (const x of xs) for (const z of zs) {
        const dim = ++i % 7 === 2
        const out = rand() < .076 && !dim && xs.length > 2 && x > -35
        const warm = rand() > .86 && !dim
        pan(g, x, 4.8, z, warm ? 0xffd8a3 : color,
          out ? 0 : flux * (.77 + .36 * rand()), strip, dim)
      }
    })
    yield
  }
  g.detail(4, () => {
    // The rows of two-metre CRTs completely occlude the perimeter pans
    // at foot level. Separate service tubes light only the rear aisle.
    g.group('lights-arcade-service')
    for(const x of [-24,-19.2,-14.4])pan(g,x,4.8,-32.4,0xdde5d3,x===-19.2?.71:1.56,true)
    g.group('lights-foam')
    const foam = byId.foam
    for (const side of [-1, 1]) {
      for (const x of [-12.3, -6, 0, 6, 12.3]) {
        can(g, foam.x + x, 5.05, foam.z + side * 12.18, x === side * 12.3)
        can(g, foam.x + x, 9.7, foam.z + side * 12.18, x === -side * 6)
      }
      for (const z of [-8.75, -4, 0, 4, 8.75]) {
        if (side < 0) can(g, foam.x - 16.07, 5.05, foam.z + z, z === 0)
        can(g, foam.x + side * 15.78, 9.7, foam.z + z, z === 0)
      }
    }
  })
  yield
  g.detail(4, () => {
    g.group('lights-east')
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      for (const x of [2.88, 6.84])
        can(g, byId.east.x + x * s, 4.8, byId.east.z + t * 11.74, x > 5)
    }
    g.group('lights-passages')
    for (const x of [-54, -50, -46, -42.9]) pan(g, x, 2.96, 5.95, 0xdbebca, 1.56, true, x === -46)
    for (const [x, z] of [[-29.3, 1.3], [-24.68, 4]]) pan(g, x, -.77, z, 0xe3edd5, 1.86, true, true)
    for (const [x, y, z] of [[31.85, 3.92, -10.55], [34.45, 8.84, -17],
      [34.45, 8.84, -23], [30, 8.84, -25.6], [25, 8.84, -25.6]]) {
      pan(g, x, y, z, 0xf2edd4, 2.45, true, z === -17 || x === 25)
    }
  })
  yield
}
