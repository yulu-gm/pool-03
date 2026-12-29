import { bridgeDoors, serviceLining, plantDoorDatum, plantDoors } from './levels'
import { STOREY } from './towers'
import type { Plan, V } from './plan'

// Measured mounting planes. The renderer and the viewfinder read these
// same positions and headings, including the reverse face of a passage.
export type Arrow = 'L' | 'R' | 'U' | 'D' | ''
export type Panel = {
  stage: number
  level: number
  pos: V
  heading: number
  width: number
  title: string
  legend: string
  zh: string
  arrow: Arrow
  red: boolean
  hung: boolean
}
const h = STOREY,
  t = h * 2,
  pi = Math.PI
function directory() {
  const list: Panel[] = []
  function add(
    stage: number,
    level: number,
    pos: V,
    heading: number,
    width: number,
    title: string,
    legend: string,
    zh: string,
    arrow: Arrow = '',
    red = false,
    hung = false
  ) {
    list.push({ stage, level, pos, heading, width, title, legend, zh, arrow, red, hung })
  }
  add(
    0,
    0,
    [56, 2.523, -23.25],
    pi,
    1.88,
    'LEVEL 06',
    'TELEPHONE EXCHANGE',
    '06 层　电话交换机房',
    'U',
    false,
    true
  )
  add(0, 1, [56, h + 2.463, -7.125], 0, 1.88, 'B1', 'LOADING RAMP', 'B1 装卸坡道', 'D', false, true)
  add(0, 1, [54.93, h + 1.73, -4.26], pi, 1.314, 'LEVEL 06', 'PLANT ACCESS', '06 层　设备区通道', 'R')
  add(
    0,
    1,
    [50.5, h + 2.783, 2.02],
    pi,
    1.38,
    '06   PBX',
    'AUTHORIZED PERSONNEL ONLY',
    '06 层电话交换机房　仅限工作人员'
  )
  add(0, 1, [50.5, h + 2.783, 2.24], 0, 1.38, 'TO B1', 'PARKING RAMP', 'B1 停车层　装卸坡道')
  add(
    0,
    1,
    [61.13, h + 1.789, -14.76],
    -pi / 2,
    1.09,
    'FREIGHT',
    'B1   –   LEVEL 06',
    '货运　B1 至 06 层',
    '',
    true
  )
  add(2, 1, [44.176, h + 2.824, 16.1], pi, 1.271, 'PBX', 'LINE 00 MONITOR', '总机　00 线路监听', '', true)
  add(2, 1, [37.55, h + 2.847, 16.1], pi, 1.347, 'HOTEL   05', 'STAIR B', '05 旅馆　B 楼梯', 'D')
  add(
    2,
    1,
    [40.32, h + 1.62, 20.276],
    -pi / 2,
    0.937,
    'PBX',
    'LINE 00 MONITOR',
    '06 总机　00 线路监听',
    'L',
    true
  )
  add(2, 1, [37.53, h + 2.851, 16.32], 0, 1.307, 'TO PBX', 'B1 PARKING RAMP', '06 交换机房　B1 停车层', 'U')
  for (const level of [1, 2]) {
    add(
      2,
      level,
      [37.461, level * h + 2.762, 29.94],
      pi,
      1.151,
      'STAIR B',
      '05   •   06   •   07',
      'B 楼梯　05、06、07 层'
    )
    add(
      2,
      level,
      [37.462, level * h + 2.762, 29.94],
      0,
      1.127,
      level === 1 ? '06  EXCHANGE' : '07  WALKWAY',
      level === 1 ? 'PBX    /    B1' : '188    /    PLANT',
      level === 1 ? '06 交换机房　总机、B1' : '07 连桥　188 中庭、设备间'
    )
  }
  add(
    2,
    1,
    [32.84, h + 2.862, 17.88],
    pi / 2,
    1.39,
    'UP TO 07',
    '188   /   DAY ROOM',
    '07 层　188 中庭、休息室',
    'U'
  )
  add(2, 2, [39.116, t + 1.532, serviceLining], pi, 1.024, '06', 'PBX    /    B1', '06 层　总机、B1', 'D')
  for (const x of bridgeDoors)
    add(3, 2, [x, t + 2.569, serviceLining], pi, 1.117, '188', 'SERVICE WALK', '188 中庭　检修走道', '', true)
  for (const [i, x] of plantDoors.entries()) {
    const n = String(701 + i)
    add(4, 2, [x, t + 1.607, plantDoorDatum - 0.046], pi, 0.435, n, 'MECHANICAL', n + ' 设备间')
  }
  add(4, 2, [31.939, t + 1.63, 26.28], 0, 1.38, '188', 'WEST CATWALK', '188 中庭　西侧检修走道', 'L')
  return list
}
export const directions = directory()

export function roomPlate({ size: s, tag }: Plan['sets'][number]) {
  const [title, legend, zh] =
    tag === 'FUN'
      ? ['PARTY', 'BANQUET ROOM', '宴会厅']
      : tag === '!'
        ? ['EXIT', 'EGRESS CORRIDOR', '通往疏散走廊']
        : tag === 'B1'
          ? ['B1', 'PARKING', 'B1 地下停车层']
          : tag === '02'
            ? ['02', 'MECHANICAL', '02 管道间']
            : tag === '04'
              ? ['04', 'LOCKERS', '04 更衣室']
              : tag === '05'
                ? ['05', 'HOTEL', '05 旅馆']
                : ['03', 'OFFICES', '03 办公区']
  return { title, legend, zh, width: (tag === '!' ? 0.493 : 0.615) * s }
}
export function parkingSide(tag: string, front: boolean): [string, string, string, Arrow] {
  if (tag.includes('03')) return ['03', 'OFFICES', '03 办公区', front ? 'L' : 'R']
  if (tag.includes('02')) return ['02', 'MECHANICAL', '02 管道间', front ? 'D' : 'U']
  return ['B1', 'PARKING', 'B1 地下停车层', '']
}
