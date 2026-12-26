import * as T from 'three'
import type { Studio } from './workshop'
import { concierge } from './concierge'
import { tether, stoker, swimmer, crescent, guest } from './creatures'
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
export function makeCast(studio: Studio, parent: T.Group, contact: T.Vector4[]) {
  const figures: Figure[] = [
    tether(studio),
    crescent(studio),
    stoker(studio),
    concierge(studio),
    guest(studio),
    swimmer(studio),
  ]
  const masks = figures.map((o) => {
    parent.add(o.root)
    o.root.visible = false
    const veil = { value: 1 }
    const material = new T.ShaderMaterial({
      vertexShader: studio.mat.vertexShader,
      fragmentShader: studio.mat.fragmentShader,
      uniforms: { ...studio.mat.uniforms, veil },
    })
    o.root.traverse((obj) => {
      if (obj instanceof T.Mesh) obj.material = material
    })
    return veil
  })
  const radii = [0.478, 0.428, 0.599, 0.322, 0.438, 0.711]
  function clear() {
    for (const f of figures) f.root.visible = false
    for (const e of contact) e.set(0, -400, 0, 0)
  }
  function show(i: number, p: V, yaw: number, t: number, a = 0, b = 0, c = 0, d = 0, opacity = 1) {
    const f = figures[i],
      o = f.root
    masks[i].value = opacity
    o.visible = true
    o.position.set(...p)
    o.rotation.y = yaw
    if (i === 5) contact[i].set(p[0], -0.82, p[2], radii[i] * Math.sqrt(opacity))
    else if (p[1] > -0.08) contact[i].set(p[0], 0, p[2], radii[i] * Math.sqrt(opacity))
    f.animate(t, a, b, c, d)
    o.updateMatrixWorld()
  }
  return { figures, clear, show }
}
export type Cast = ReturnType<typeof makeCast>
