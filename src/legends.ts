import { Vector3, Ray, Box3, type PerspectiveCamera } from 'three'
import { GATE, READER, TRANSFER } from './archive'
import { directions, parkingSide, roomPlate } from './directory'
import { STOREY } from './towers'
import { sense } from './incident'
import type { Plan } from './plan'

// Installed signs, in metres, with the normal on the printed side. An
// observer has to frame and hold a sign, not just cross an invisible radius.
type Sign = { at: Vector3; normal: Vector3; floor: number; width: number; text: string; panorama: boolean }
function posted(plan: Plan) {
  const signs: Sign[] = []
  const front = 0,
    back = Math.PI,
    east = back / 2,
    west = -east
  function plate(
    level: number,
    p: readonly number[],
    angle: number,
    w: number,
    text: string,
    flat = false,
    panorama = false
  ) {
    const normal = flat ? new Vector3(0, 1, 0) : new Vector3(Math.sin(angle), 0, Math.cos(angle))
    signs.push({ at: new Vector3(p[0], p[1], p[2]), normal, floor: level, width: w, text, panorama })
  }
  for (const { kind, p, r, tag } of plan.prop)
    if (kind === 'wayplate') {
      const label =
        tag === 'change' ? '04 更衣室' : tag === 'bank' ? '11–18 号柜　钥匙由 05 总台保管' : 'B1 地下停车层'
      plate(0, p, r, 0.901, label)
    }
  for (const { kind, p, r } of plan.sets)
    if (kind === 'stepRail') {
      for (const s of [-1, 1]) {
        const v = new Vector3(s * 1.695, 0.0056, 0.182).applyAxisAngle(new Vector3(0, 1, 0), r)
        plate(0, [p[0] + v.x, p[1] + v.y, p[2] + v.z], 0, 0.392, '浅水区　水深 0.7 米', true)
      }
    }
  // Small labels appear only when examined. The valve and hanging tags
  // are recessed behind their own hand wheels and door handles.
  for (const item of plan.sets) {
    const { kind, p, r, tag } = item
    if (kind === 'key-board') {
      plate(
        0,
        [p[0] - 0.111, 1.647, p[2] - 0.621],
        r,
        0.334,
        '访客铜牌领用簿　7 月 17 日　041　丹尼尔·默瑟　归还栏空白'
      )
      plate(0, [p[0] - 0.111, 1.965, p[2] + 0.188], r, 0.684, '访客铜牌　离馆前请交还 05 总台')
    } else if (kind === 'moonSeal') {
      plate(0, [p[0], p[1] + 0.06, p[2] + Math.cos(r) * 0.071], r, 1.509, '00 号游泳馆')
    } else if (kind === 'guestDoor' && Number(tag) % 7 === 3) {
      const s = Math.cos(r)
      plate(0, [p[0] + 0.462 * s, 0.934, p[2] + 0.062 * s], r, 0.183, '请勿打扰')
    } else if (kind === 'archive-door') {
      plate(0, [p[0], 2.304, p[2] + 1.117], front, 1.592, '录像资料室')
    } else if (kind === 'the-end') {
      plate(0, [p[0], 2.743, p[2] + 0.081], front, 4.622, '墙上写着「剧终」', false, true)
    } else if (kind === 'vhs-counter') {
      plate(0, [p[0], 0.573, p[2] + 0.735], front, 1.512, '录像带归还处')
    } else if (kind === 'reception') {
      plate(0, [p[0] + 0.494, 0.659, p[2]], east, 1.476, '总台')
      plate(0, [p[0] - 0.192, 1.603, p[2] - 1.774], east, 0.529, '收银处')
    } else if (kind === 'linen-cart' || kind === 'tea-505' || kind === 'room-tray') {
      const cart = kind === 'linen-cart',
        tea = kind === 'tea-505'
      const offset = cart
        ? new Vector3(0.114, 0.9718, 0.108)
        : tea
          ? new Vector3(0.158, 0.0216, -0.094)
          : new Vector3(0.141, 0.03673, -0.077)
      offset.applyAxisAngle(new Vector3(0, 1, 0), r).add(new Vector3(...p))
      plate(
        0,
        offset.toArray(),
        0,
        cart ? 0.171 : 0.119,
        cart
          ? '格兰酒店　五层西翼客房清扫表\n505 室　已入住'
          : tea
            ? '格兰酒店　505 室送餐单'
            : '格兰酒店　520 室送餐单',
        true
      )
    } else if (kind === 'passDoor' && tag === 'STAIR') {
      plate(0, [p[0], 2.659, p[2] - 0.018], r, 0.829, 'B 楼梯间')
    } else if (kind === 'way') {
      for (const d of [-1, 1])
        plate(0, [p[0], p[1], p[2] + 0.026 * d], d === 1 ? front : back, 2.1, parkingSide(tag, d === 1)[2])
    } else if (kind === 'plaque') {
      const { width, zh } = roomPlate(item)
      plate(0, [p[0] + 0.019 * Math.sin(r), p[1], p[2] + 0.019 * Math.cos(r)], r, width, zh)
    }
  }
  plate(1, [52.665, STOREY + 0.788, 0.479], west, 0.151, 'PB04 已停用　7 月 14 日\n二极管断路，请勿启动。')
  plate(0, [39.484, 1.67, 17.73], east, 0.426, 'V–02 蒸汽截止阀')
  plate(
    0,
    [sense[0] - 0.117, sense[1] + 0.142, sense[2]],
    west,
    0.35,
    '00 紧急呼救　自动拾音，直通 05 总台。'
  )
  plate(0, [40.368, 1.106, 19.904], east, 0.453, 'P-02 回流泵　绿键启动，红键停止')
  plate(0, [GATE, 2.781, -29.668], front, 1.476, '06 号库位　录像资料室')
  plate(0, [TRANSFER[0], 1.42, TRANSFER[2] + 0.432], front, 0.399, '06 号库位　照明配电箱')
  for (const { level, pos, heading, width, zh } of directions)
    plate(
      level,
      [pos[0] + 0.027 * Math.sin(heading), pos[1], pos[2] + 0.027 * Math.cos(heading)],
      heading,
      width,
      zh
    )
  return signs
}

// A collision footprint is too tall for a counter and too low for a
// lintel. Clip a sightline against the built faces instead. Index the
// handful of nearby walls per inscription only when the building loads.
function sightLines(plan: Plan) {
  const panels = plan.faces
    .filter((f) => !f.bakeOnly && !f.bend)
    .map(({ p, u, v, hole }) => {
      const a = new Vector3(...p)
      const b = a
        .clone()
        .add(new Vector3(...u))
        .add(new Vector3(...v))
      const bounds = new Box3().expandByPoint(a).expandByPoint(b)
      return { bounds, hole }
    })
  // The CRT stands on the return counter, with its top above eye height.
  const tv = new Box3().setFromCenterAndSize(
    new Vector3(...READER).add(new Vector3(0, 0, -0.072)),
    new Vector3(1.012, 0.763, 0.694)
  )
  panels.push({ bounds: tv, hole: 0 })
  const ray = new Ray(),
    point = new Vector3()
  return posted(plan).map((sign) => {
    const near = panels.filter(({ bounds }) => bounds.distanceToPoint(sign.at) < 10.25)
    // The title has a wide gap at its centre. Test both words at
    // letter height so a set standing in front of END really hides it.
    const points = sign.panorama
      ? [-1.363, 1.363].map((x) => sign.at.clone().add(new Vector3(x, 0, 0)))
      : [sign.at]
    function hidden(eye: Vector3) {
      for (const target of points) {
        ray.origin.copy(eye)
        ray.direction.subVectors(target, eye)
        const distance = ray.direction.length()
        ray.direction.multiplyScalar(1 / distance)
        for (const { bounds, hole } of near) {
          if (!ray.intersectBox(bounds, point) || point.distanceToSquared(eye) > (distance - 0.028) ** 2)
            continue
          if (hole) {
            const { min, max } = bounds
            const dx =
              max.x > min.x ? (point.x - min.x) / (max.x - min.x) : (point.z - min.z) / (max.z - min.z)
            if ((2 * dx - 1) ** 2 + ((point.y - min.y) / hole) ** 2 < 1) continue
          }
          return true
        }
      }
      return false
    }
    return { ...sign, hidden }
  })
}

export function signsInView(plan: Plan) {
  const signs = sightLines(plan),
    v = new Vector3()
  type Board = (typeof signs)[number]
  let hit: Board | undefined,
    elapsed = 0,
    showing = 0,
    u = 0,
    w = 0,
    du = 0,
    dw = 0
  function clear() {
    hit = undefined
    elapsed = showing = du = dw = 0
  }
  function read(camera: PerspectiveCamera, floor: number, dt: number) {
    let next: Board | undefined,
      best = Infinity,
      x = 0,
      y = 0
    for (const sign of signs) {
      if (floor !== sign.floor) continue
      v.subVectors(camera.position, sign.at)
      const distance = v.length()
      if (distance > 10.2 || distance < 0.13 || Math.abs(v.y) > 3.35 || sign.normal.dot(v) < 0.31 * distance)
        continue
      v.copy(sign.at).applyMatrix4(camera.matrixWorldInverse)
      const span = (-sign.width * camera.projectionMatrix.elements[0]) / v.z
      const holding = hit === sign && showing > 0 && showing < (sign.text.length > 12 ? 1.53 : 0.973)
      if (v.z >= -0.1 || span < (holding ? 0.123 : 0.178)) continue
      v.applyMatrix4(camera.projectionMatrix)
      const r = v.x * v.x + v.y * v.y
      if (r >= (holding ? 0.742 : sign === hit ? 0.179 : 0.106) || r > best) continue
      // Both words have to be in frame, even if the letters are large.
      if (sign.panorama && Math.abs(v.x) + span * 0.47 > 1) continue
      if (sign.hidden(camera.position)) continue
      best = holding ? -1 : r
      next = sign
      x = v.x
      y = v.y
    }
    if (next !== hit) {
      clear()
      hit = next
      u = x
      w = y
    }
    if (!hit) return ''
    // Estimate screen velocity over a few handheld frames. Walking past
    // a plaque briefly centres it but should not flash a line of dialogue.
    if (dt > 0) {
      const k = 1 - Math.exp(-dt / 0.132)
      du += k * ((x - u) / dt - du)
      dw += k * ((y - w) / dt - dw)
    }
    u = x
    w = y
    elapsed += dt
    if (!showing) {
      const leaving = x * du + y * dw > 0.026
      if (elapsed < 0.574 || best > 0.105 || leaving || du * du + dw * dw > 0.223) return ''
    }
    showing += dt
    return showing < 3.91 ? hit.text : ''
  }
  return { clear, read }
}
