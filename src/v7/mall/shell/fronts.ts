import { type Joinery, k } from '../../../galleria/kit.ts'
import type { Survey } from '../../shared/space.ts'
import type { Room } from '../plan.ts'
import { brass, bronze, dark, ivory, rubber, sides, solid, steel } from './fabric.ts'
import { fascias, windows, shopPane } from './marquees.ts'
import { dressWindow, shutterDrop } from './showcases.ts'
import { threshold, upperFinish } from './walls.ts'

// Laminated panes sit in a rebated channel. Only the centre surface needs
// the two-sided Fresnel pass. The 12 mm edges and seals are opaque.
function glass(g: Joinery, x: number, y: number, z: number, w: number, h: number, tint: number) {
  g.front(x, y, z, w, h, tint, k.glass)
  for (const t of sides)
    g.box(x + t * (w / 2 - 0.002), y, z, 0.004, h, 0.012, 0x56766d, k.enamel, 15)
}

function mullion(g: Joinery, x: number, base: number, height: number, front: number, finish: number) {
  g.box(x, base + height / 2, front - 0.054, 0.054, height, 0.108, finish, k.stainless, 15)
  g.box(x, base + height / 2, front + 0.006, 0.038, height, 0.012, bronze, k.steel, 13)
  for (const t of sides) g.box(x + 0.031 * t, base + height / 2, front - 0.047, 0.008, height, 0.031,
    rubber, k.rubber, 15)
}

// Small notices fixed to the inside face of the glass. The paper back,
// curled tape ends and four yellowing corners also read from the till.
function notice(g:Joinery,id:string,u:number){
  const hours=id==='optics'||id==='books', card=hours?'hours':id
  const w=hours?.254:.183, h=hours?.327:.089
  const y=id==='books'?1.495:hours?1.569:id==='lab'?1.232:1.26
  const z=shopPane-.003
  g.place(u,y,z,0,()=>{
    g.box(0,0,-.002,w,h,.002,0xb4ac8d,k.laminate)
    g.sign('pane:'+card,0,0,0,w,h,hours?192:152,hours?248:76,k.print)
    if(hours)for(const t of sides) for(const b of sides){
      g.box((w/2-.027)*t,b*h/2,-.004,.023,.056,.0015,0xb9a776,k.enamel)
      g.front((w/2-.027)*t,b*(h/2+.014),.001,.023,.028,0xcdba8c,k.enamel)
    }
  })
}

function cassette(g: Joinery, w: number, h: number, color: number, depth: number, trim: number) {
  g.box(0, 0, -depth * 0.5 - 0.005, w, h, depth, color, k.enamel, 15)
  for (const t of sides) {
    g.box(0, t * (h / 2 - 0.025), -0.006, w - 0.01, 0.05, 0.042, trim, k.steel, 13)
    g.box(t * (w / 2 - 0.022), 0, -0.006, 0.048, h - 0.1, 0.042, trim, k.steel, 61)
    g.box(0, t * (h / 2 + 0.008), -depth / 2 - 0.025, w, 0.016, depth + 0.102, dark, k.steel, 61)
  }
}

export function storefront(g: Joinery, s: Survey, r: Room) {
  const color = fascias[r.id]
  if (color === undefined) return
  const gate = r.doors.find(d => d.s === 'S')!
  const half = gate.width / 2, end = r.w / 2, span = end - half
  const finish = r.id === 'watch' || r.id === 'books' ? 0x9d8258 : 0x686961
  g.place(r.x, 0, r.b, 0, () => {
    // Tenant boundary and glazing run continuously across the two walls.
    // The backing is visible from inside the shop above the closed box.
    solid(g, s, 'shop:lintel:' + r.id, 0, 0, r.w, 0.2, 2.29, r.h)
    g.place(0, 0, 0.1, 0, () => upperFinish(g, gate.o, r.w, r.h, 2.43))
    g.place(0, 0, -0.1, Math.PI, () => upperFinish(g, r.id, r.w, r.h, 2.43))
    g.flat(-end, end, -0.1, 0.1, 2.43, ivory, k.enamel, true)
    g.box(0, 2.36, 0.018, gate.width, 0.14, 0.274, finish, k.steel, 35)
    g.box(0, 2.321, 0.16, gate.width, 0.021, 0.016, brass, k.brass, 61)
    g.place(0, 2.86, 0.286, 0, () => cassette(g, r.w - 0.26, 0.692, color, 0.192, finish))
    g.box(0, 2.466, 0.118, r.w - 0.24, 0.069, 0.391, ivory, k.enamel, 35)
    g.box(0, 2.451, 0.321, r.w - 0.24, 0.023, 0.017, bronze, k.brass, 61)
    g.box(0, 3.256, 0.109, r.w - 0.24, 0.064, 0.406, 0xb5b399, k.enamel, 19)
    g.box(0, 2.39, -0.144, gate.width + 0.43, 0.31, 0.218, ivory, k.enamel)
    g.box(0, 2.245, -0.144, gate.width - 0.036, 0.051, 0.122, dark, k.steel, 47)
    g.box(0, 2.227, -0.144, gate.width - 0.14, 0.039, 0.052, steel, k.stainless, 47)
    threshold(g, gate.width - 0.32, 0.175)
    const count = Math.max(2, Math.round(span / 1.45)), bay = (span - 0.262) / count
    for (const t of sides) {
      const mid = (half + span / 2) * t, jamb = (half - 0.08) * t
      solid(g, s, 'shop:frame:' + r.id, jamb, 0.041, 0.16, 0.377, 0, 2.29)
      solid(g, s, 'shop:plinth:' + r.id, mid, 0.05, span, 0.312, 0, 0.496)
      solid(g, s, 'shop:glass:' + r.id, mid, 0.113, span, 0.148, 0.496, 2.43, true)
      g.box(jamb, 1.145, 0.028, 0.16, 2.29, 0.314, finish, k.stainless, 15)
      g.box(jamb, 1.15, 0.201, 0.126, 2.3, 0.034, color, k.enamel, 13)
      g.box(jamb, 0.143, 0.221, 0.134, 0.286, 0.011, 0x847f73, k.steel, 29)
      g.box((half - 0.138) * t, 1.147, -0.131, 0.027, 2.294, 0.058, rubber, k.rubber, 15)
      g.box(t * (end - 0.087), 1.215, 0.062, 0.17, 2.43, 0.333, finish, k.steel, 15)
      g.box(t * (end - 0.043), 3.615, 0.141, 0.082, 2.37, 0.082, finish, k.steel, 13)
      g.box(t * (half + 0.024), 1.449, 0.094, 0.058, 1.962, 0.108, finish, k.steel, 3)
      g.box(mid - t * 0.083, 0.213, 0.039, span - 0.166, 0.426, 0.274, 0x838172, k.stone, 15)
      g.box(mid, 0.065, 0.183, span - 0.25, 0.13, 0.022, dark, k.rubber, 29)
      g.box(mid - t * 0.083, 0.448, 0.048, span - 0.166, 0.044, 0.311, ivory, k.stone, 31)
      g.box(mid, 0.489, 0.11, span - 0.094, 0.038, 0.164, finish, k.steel, 31)
      for (let j = 0; j <= count; j++) {
        const x = (half + 0.071 + j * bay) * t
        mullion(g, x, 0.508, 1.922, 0.184, finish)
        solid(g, s, 'shop:mullion:' + r.id, x, 0.13, 0.054, 0.108, 0.508, 2.43)
        if (j === count) continue
        const u = x + t * bay / 2
        glass(g, u, 1.29, shopPane, bay - 0.060, 1.57, 0xbbd8d4)
        glass(g, u, 2.269, shopPane, bay - 0.060, 0.31, 0xacc3bf)
        if (j===0 && (t===1 ? ['optics','disc'].includes(r.id) : ['lab','books'].includes(r.id)))
          notice(g,r.id,x+t*.274)
        g.box(u, 2.094, 0.127, bay - 0.054, 0.043, 0.102, finish, k.steel, 51)
        g.box(u, 0.518, 0.138, bay - 0.062, 0.021, 0.034, rubber, k.rubber, 51)
        // Baked ceramic frit at hip level, interrupted at the joints.
        for (const y of [0.964, 1.003])
          g.box(u, y, 0.14, bay - 0.071, y < 1 ? 0.019 : 0.009, 0.008, 0xbcb9a5, k.enamel, 3)
      }
    }
  })
}

// Shallow, closed display windows facing the court. The cabinet front,
// security grille and dark backing occupy different planes. All stock
// and its mounting hardware stay on the shop side of the shutter track.
export function courtWindows(g: Joinery, s: Survey, i: number) {
  const { x, z, base, yaw, span, tint, index } = windows[i]
  const closed = [2, 4, 8, 12, 13, 17, 21, 23].includes(index)
  const w = span - 0.038, style = index % 3
  const finish = style === 0 ? 0x686b62 : style === 1 ? 0x8a7c5e : 0x4e5754
  g.place(x, base, z, yaw, () => {
    solid(g, s, 'foam:display', 0, -0.331, w, 0.582, 0, 3.58)
    g.box(0, 1.781, -0.608, w - 0.036, 3.562, 0.081, style ? 0x393c38 : 0x50493c, k.paint, 61)
    g.box(0, 0.103, -0.34, w - 0.022, 0.206, 0.55, 0x5d594e, k.stone, 29)
    g.box(0, 0.228, -0.34, w - 0.011, 0.044, 0.566, 0x969087, k.stainless, 29)
    g.box(0, 2.971, -0.34, w, 0.066, 0.56, 0x716e62, k.steel, 45)
    g.place(0, 3.293, 0, 0, () => cassette(g, span - 0.076, 0.559, tint, 0.597, finish))
    const count = Math.max(2, Math.round(w / 1.62)), bay = (w - 0.134) / count
    for (const t of sides) {
      g.box(t * (w / 2 - 0.038), 1.594, -0.334, 0.079, 2.688, 0.549, finish, k.steel, 15)
      g.box(t * (w / 2 - 0.023), 1.594, -0.055, 0.036, 2.688, 0.025, bronze, k.brass, 13)
    }
    const drop = closed ? 2.653 : shutterDrop(index)
    g.box(0, 2.924 - drop / 2, -0.213, w - 0.137, drop, 0.04, closed ? 0x65635b : 0x857f6d, k.shutter, 33)
    g.box(0, 2.92 - drop, -0.213, w - 0.14, 0.056, 0.074, 0x47463e, k.steel, 33)
    if (closed) {
      g.box(0.33, 0.326, -0.162, 0.109, 0.132, 0.052, bronze, k.steel)
      g.front(0.33, 0.326, -0.134, 0.024, 0.028, dark, k.rubber)
    }
    for (let j = 0; j <= count; j++) {
      const u = (j - count / 2) * bay
      mullion(g, u, 0.246, 2.694, -0.056, finish)
      if (j === count) continue
      const m = u + bay / 2
      const access = !closed && j === 1 && !!(index % 2)
      if(access){
        // A hinged service light opens out over the sill. Its fixed
        // transom stays in place when stock is changed after hours.
        glass(g,m,2.737,-.103,bay-.06,.382,0x9bbcb9)
        glass(g,m,1.369,-.103,bay-.11,2.177,0x9bbcb9)
      }else glass(g, m, 1.594, -0.103, bay - 0.060, 2.688, 0x9bbcb9)
      g.box(m, 2.517, -0.101, bay - 0.054, 0.058, 0.092, finish, k.steel, 51)
      if (closed) continue
      if (access) {
        for (const t of sides) {
          const v=m+t*(bay/2-.047)
          g.box(v,1.369,-.096,.023,2.232,.057,finish,k.stainless,15)
          g.box(v+t*.014,1.369,-.112,.006,2.234,.053,rubber,k.rubber,15)
          g.box(m,1.369+t*1.1,-.098,bay-.117,.032,.058,steel,k.steel,51)
        }
        for (const y of [.461,1.37,2.257]) {
          const v=m+bay/2-.032
          g.box(v,y,-.069,.089,.086,.018,bronze,k.brass)
          g.rod([v,y-.055,-.058],[v,y+.055,-.058],.012,brass,k.brass,8,.012,true,true)
        }
        const handle=m-bay/2+.128
        g.box(handle-.023,1.148,-.079,.178,.205,.052,finish,k.steel,31)
        g.rod([handle-.069,1.143,-.054],[handle-.069,1.143,-.036],.026,brass,k.brass,12,.024,true)
        g.front(handle-.069,1.143,-.034,.005,.024,dark,k.rubber)
        for (const y of [.989,1.38]) {
          g.rod([handle,y,-.123],[handle,y,-.084],.032,bronze,k.brass,12,.032,true,true)
          g.rod([handle,y,-.084],[handle,y,-.017],.013,brass,k.brass,10)
        }
        g.rod([handle,.958,-.017],[handle,1.411,-.017],.018,brass,k.brass,12,.018,true,true)
      } else g.place(m, 0.25, -0.404, 0, () => dressWindow(g, index, j, bay))
    }
  })
}
