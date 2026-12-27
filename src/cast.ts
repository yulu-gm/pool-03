import * as T from 'three'
import type { Studio } from './workshop'
import { concierge } from './concierge'
import { tether, stoker, crescent } from './creatures'
import { swimmer } from './shoal'
import { guest } from './guest'
import type { V } from './plan'

export const reel = [
  ['牵线者', '办公区 · 长廊', '走廊里响起拖曳声。试着用镜头盯住它。'],
  ['弧齿', '地下停车层', '查看 B 区柱后。强光会让它缩回去。'],
  ['炉螯', '管道间', '关掉 V–02，留意脚下的动静。'],
  ['值夜人', '旅馆大堂', '按响前台铃，等一等。'],
  ['第八位', '宴会厅', '吹熄七根蜡烛，再把镜头移向舞台。'],
  ['潜游者', '02 号池', '留意天井下逆流而来的涟漪。'],
] as const

export type Figure = {
  root: T.Group
  animate: (time: number, a: number, b: number, c: number, d: number) => void
}
export function makeCast(studio: Studio, parent: T.Group, contact: T.Vector4[], slipstream: T.Vector4) {
  const figures: Figure[] = [
    tether(studio),
    crescent(studio),
    stoker(studio),
    concierge(studio),
    guest(studio),
    swimmer(studio),
  ]
  for (const f of figures) {
    parent.add(f.root)
    f.root.visible = false
  }
  const radii = [0.433, 0.382, 0.534, 0.306, 0.384, 0.558]
  function clear() {
    for (const f of figures) f.root.visible = false
    slipstream.set(0, 0, 0, 0)
    for (const e of contact) e.set(0, -400, 0, 0)
  }
  function show(i: number, p: V, yaw: number, t: number, a = 0, b = 0, c = 0, d = 0) {
    const f = figures[i],
      o = f.root
    if (i === 5) slipstream.set(Math.sin(yaw), Math.cos(yaw), b, d)
    o.visible = true
    o.position.set(...p)
    o.rotation.y = yaw
    const ground = i === 5 ? (p[2] < -30 ? -0.83 : p[2] < -10 ? -0.65 : -0.85) : 0
    if (p[1] > -0.08 || i === 5) contact[0].set(p[0], ground, p[2], radii[i])
    f.animate(t, a, b, c, d)
    const prints = o.userData.prints as { point: T.Vector3; radius: number; height: number }[] | undefined
    if (prints) {
      const s = Math.sin(yaw),
        c = Math.cos(yaw)
      prints.forEach(({ point: { x, y, z }, radius, height }, j) => {
        const r = radius * Math.max(0, 1 - (y - height) * 5.3)
        contact[2 + j].set(p[0] + c * x + s * z, ground, p[2] - x * s + c * z, r)
      })
    }
    o.updateMatrixWorld()
  }
  return { figures, clear, show }
}
export type Cast = ReturnType<typeof makeCast>
