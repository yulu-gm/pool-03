import { layDown, tapes, cutToPool, rollOver, catchAt } from './incident.ts'

// A blank string is an intentional gap within a shot. Null means the camera
// is free to read a sign. No wall clock, sound timer or delayed DOM callback
// can advance a translation while the tape is stopped.
type Cue = readonly [start: number, end: number, chinese: string, dialogue?: true]
const time = '23:10:32'
const contact = '同样的两下敲击。1.87 秒后传来落水声。'
const lines = [
  '16 日 ' + time + '　00 线，两下敲击，一声刮响。',
  '17 日 ' + time + '　默瑟的铜牌撞上扶栏。',
  contact,
  '已切断 00 线，通知潜水搜救组。',
  '收讫 04 原带、17 转存带、041 号铜牌。',
  '默瑟仍下落不明。',
]
const paired = (a: number) => lines[a] + '\n' + lines[a + 1]
const tracks = {
  dispatch: [
    [1.06, 4.065, '7 月 18 日  06:40　录像组接班\n04 更衣室，17 号柜备用钥匙。'],
    [4.065, 7.4, '04 机原带交 05 总台。\n核查后切断 00 线，搜救组用无线电。'],
  ],
  locker: [
    [0.79, 2.143, '04 更衣室　17 号柜'],
    [2.143, 6.84, '17 号转存带　7 月 18 日\nB1 录像资料室　06 号库位'],
  ],
  slip: [
    [1.09, 3.925, '17 日　安全调查员默瑟领用\n04 号机、红绳、041 号铜牌。'],
    [3.925, 6.92, 'B1 资料室 06 号机零时自动转存。\n18 日 06:15　门卫把副本放进 17 号柜。'],
  ],
  crt: [
    [1.03, 3.989, '7 月 16 日　05 总台来电录音'],
    [tapes.hail.at, 9.95, tapes.hail.zh, true],
    [tapes.request.at + 0.04, Math.min(cutToPool, 18.15), tapes.request.zh, true],
  ],
  phone: [
    [1.168, 4.737, '16 日 23:10:32　00 线，两下敲击。\n一声刮响。自动回拨三次，无人接听。'],
    [4.737, 7.43, '18 日 06:10　门卫补记\n默瑟的留言在第 142 页。'],
  ],
  book: [
    [0.951, 3.932, '17 日 22:54　默瑟，独自一人，未签出。\n00 号池。我带 04 号机去北岸台阶。'],
    [3.932, 7.55, '岸上看不清钟，我下水看看。\n—— 丹'],
  ],
  service: [
    [0.96, 3.523, '17 日 22:51　默瑟　阀门隔离测试\n两只阀都关了，压力归零。'],
    [3.523, 6.56, '还是敲两下，再刮一声。\n昨晚的录音在 05 总台。'],
  ],
  strip: [
    [1.103, 4.123, '00、05 由总机统一计时。\n00 分机于 1994 年 6 月封存。'],
    [4.123, 7.93, '7 月 16 日  23:10:32　05 收到\n7 月 17 日  23:10:32　00 发出'],
  ],
  lcd: [
    [1.35, 3.47, '17 频道'],
    [tapes.reach.at + 0.066, 11.663, tapes.reach.zh, true],
    [tapes.rescue.at + 0.262, rollOver + catchAt - 0.054, tapes.rescue.zh, true],
  ],
  cassette: [[1.812, 3.79, '7 月 17 日　北岸台阶\n默瑟　04 号机原带']],
  tag: [[1.279, 5.75, '041　丹尼尔·默瑟\n拾获请交回 05 总台。']],
  receipt: [
    [0.879, 2.477, '05 总台　00 号呼救线'],
    [layDown + 1.036, layDown + 4.623, paired(0)],
    [layDown + 4.623, layDown + 7.921, paired(2)],
    [layDown + 7.921, layDown + 11.59, paired(4)],
  ],
  reread: [
    [0.747, 3.808, paired(0)],
    [3.808, 6.567, paired(2)],
    [6.567, 9.17, paired(4)],
  ],
} as const satisfies Record<string, readonly Cue[]>
export type Track = keyof typeof tracks
export function subtitle(track: Track, seconds: number, voiceOnly = false) {
  const cues: readonly Cue[] = tracks[track]
  for (const [from, until, text, spoken] of cues)
    if (seconds >= from && seconds < until && (!voiceOnly || spoken)) return text
  return ''
}

// Picking up the tape freezes any visible label while it clears the
// frame. Never restart an expired translation above the carbon copy.
export function takenFromLocker(labelAge: number, elapsed: number) {
  if (elapsed < tracks.slip[0][0]) return subtitle('locker', labelAge)
  return subtitle('slip', elapsed)
}

// A still may be taken before a voice is heard. Only translate the actual
// photographed text here, never a later event or the results of the case.
export const fieldTranslations: readonly string[] = [
  '7 月 18 日  06:40　录像组　C. Hsu 接班\n16 日，00 号池呼救线来电。该池自 1994 年封闭。17 日，丹尼尔·默瑟未归。\n备用钥匙开 04 更衣室的 17 号柜。04 机原带交 05 总台。核查后切断 00 线，搜救组用无线电。',
  '04 更衣室　17 号柜',
  '17 号转存带　1998 年 7 月 18 日　B1 录像资料室 06 号库位',
  '7 月 17 日　00 号池　标准带速',
  '第 142 页　7 月 17 日 22:54　丹尼尔·默瑟，1 人。签出栏空白。\n“00 号池。带 04 机去北岸台阶。岸上看不清钟，我下水看看。”　—— 丹',
  '00 号池　挂钟指向 11 时 10 分 32 秒。',
  '00 号池　北岸扶手',
  '041　丹尼尔·默瑟　拾获请交回 05 总台。',
  paired(0) + '\n' + paired(2) + '\n' + paired(4) + '　经办人 C. Hsu',
  '7 月 16 日 23:10:32　00 线，两下敲击，一声刮响。自动回拨三次，无人接听。\n18 日 06:10　门卫补记　默瑟的留言在第 142 页。',
  '16 日 23:10:32　00 号池呼救线。\n17 日，安全调查员默瑟领走 04 机、红绳和 041 号铜牌。\nB1 资料室 06 号机零时自动转存。门卫于 18 日 06:15 放进 17 号柜，签收栏空白。',
  '17 频道',
  '7 月 17 日　04 号机　北岸台阶',
  '7 月 16 日　05 总台来电录音',
  '7 月 17 日　05 总台　标准带速',
  '7 月 17 日　B1 停车层　02 号机',
  '7 月 17 日　北岸台阶　丹尼尔·默瑟　04 号机原带',
  '总机记录　00、05 由总机统一计时。00 分机于 1994 年 6 月封存。\n7 月 16 日 23:10:32　05 收到\n7 月 17 日 23:10:32　00 发出',
]
