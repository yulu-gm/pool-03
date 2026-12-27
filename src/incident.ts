// The two tapes share a sound and a camera position, never a player clock.
// The intake ledger uses calendar dates. A photo's stamp is elapsed DV time.
export const layDown = 3.879
export const cutToB1 = 4.63
export const cutToDesk = cutToB1 + 5.684
export const ringAt = cutToDesk + 3.05
export const cutToPool = cutToDesk + 9.11
export const end17 = cutToPool + 5.1
export const lockerRun = 7.41
export const rollOver = lockerRun + 0.62
export const catchAt = 6.04
// Elapsed time on both source recordings between the contact and the water.
export const fallDelay = 1.867
export const end07 = rollOver + 12.36
export const deskPhone = [23.494, 1.113, 33.904] as const
export const rail = [25.433, 0.285, -52.67] as const
export const book = [23.48, 1.18, 36.503] as const
export const sense = [32.59, 1.35, -45.36] as const
// A single wet brass plate catches twice, hangs for a fraction, then slides.
export function pulse(t: number) {
  if (t < 0 || t > 1.92) return 0
  const beat = (n: number) => (t >= n ? Math.exp(-(t - n) * 24) : 0)
  return Math.min(
    1,
    beat(0.046) + beat(0.215) + 0.54 * beat(0.9) + (t > 0.91 && t < 1.71 ? 0.21 + 0.16 * Math.sin(32 * t) : 0)
  )
}
export function tape17(at: number) {
  const first = at < cutToB1
  const garage = at >= cutToB1 && at < cutToDesk
  if (garage)
    return {
      kind: 'garage',
      date: '1998. 7.17',
      clock: '22:48:' + String(12 + Math.floor(at - cutToB1)),
      label: 'B1   02',
    }
  const middle = at < cutToPool
  const second = first
    ? 31 + Math.floor(at)
    : middle
      ? 9 + Math.floor(at - cutToDesk)
      : Math.min(32, 28 + Math.floor(at - cutToPool))
  return {
    kind: first ? 'phone' : middle ? 'desk' : 'clock',
    date: first ? '1998. 7.16' : '1998. 7.17',
    clock: (first || !middle ? '23:10:' : '22:54:') + String(second).padStart(2, '0'),
    label: first ? '05   TEL' : middle ? '05   SP' : '00   SP',
  }
}
export function tape04(at: number) {
  const before = at < rollOver
  const age = at - rollOver
  return {
    kind: before ? 'locker' : 'landing',
    label: before ? 'CH 17' : 'CAM 04',
    clock: before
      ? '23:10:' + String(Math.min(32, 25 + Math.floor(at)))
      : '23:10:' + String(Math.min(38, 26 + Math.floor(age))),
    age,
  }
}
// These short phrases stay on their own recordings. The written translations
// are available only after the corresponding reel has actually been viewed.
export const tapes = {
  hail: { at: cutToB1 + 3.719, words: 'Hello?', zh: '有人吗？' },
  request: { at: ringAt + 2.084, words: 'Can I hear last night’s call?', zh: '能让我听听昨晚那通电话吗？' },
  reach: { at: rollOver + 1.086, words: 'Hey, can you hear me?', zh: '喂，能听见我吗？' },
  rescue: { at: rollOver + 3.461, words: 'Hold on. I’m coming in.', zh: '坚持住，我这就下去。' },
} as const
const translated = (line: keyof typeof tapes) => tapes[line].words + '　「' + tapes[line].zh + '」'
export const lineOne = '7 月 16 日夜，封了四年的 00 号池呼救线响了。录音里没人说话。'
export const lineTwo = '17 日，市政安全调查员丹尼尔·默瑟（Daniel Mercer）进馆核查，至今未归。'
export const initial =
  '18 日早上六点四十，搜救组在查海堤。市里的录像组派我进馆找 04 机原带，交回 05 总台。门卫给了我 04 更衣室 17 号柜的备用钥匙。'
export const watchman = '门卫说，05 总台九四年就撤了夜班。搜救组用无线电。核实后断开 00 线，收讫章自己盖。'
export const cupboard = '锁眼里还插着另一把 17 号钥匙。柜门没关严。'
export const copy =
  '7 月 18 日零时，B1 资料室自动转存。门卫在 06:15 把副本放进了 17 号柜，签收人那栏还空着。调查员领走了一块缠着红绳的铜牌，编号 041。'
export const footage =
  '16 日夜，总机录到两下急敲，一声刮响。再往后是 17 日的停车层。默瑟戴着红袖带，六分钟后，他按了 05 总台的铜铃。'
export const call =
  '没人说话。两下，停顿，金属往下刮。最后那声像掉进了水里。电话旁的纸条写着「默瑟留言在第 142 页」。'
export const register =
  '「00 池。带 04 机去北岸台阶。岸上看不清钟，我下水看看。」落款是 Dan。簿子上写着 D. Mercer，独自一人。签出那格空着。'
export const clockNote =
  '门上的钟停在 11 点 10 分 32 秒，跟带尾一样。北岸的 04 机正对着我。十七号带的最后几秒，是谁站在水里拍的？'
export const field =
  '04 机，17 日 23 时 10 分 32 秒。默瑟手里的铜牌在扶栏上碰了两下。那根红绳挂住了。他沉下去以后，水面上只剩一块铜牌。'
export const recovered =
  '北岸靠海的扶手上，挂着默瑟的 041 号铜牌。正面有两道磕痕，一条一直刮到边。水深标尺才七十厘米。'
export const report = '总机早一天录下了铜牌碰栏的声音。默瑟以为池里有人求救。他听见的，是自己落水的声音。'
export const closed =
  '7 月 18 日　05 总台收讫 04 原带、17 转存带和 041 铜牌。已切断 00 呼救线，通知潜水搜救组。默瑟仍然下落不明。'
export const marks = [
  '',
  '04  /  KEY',
  '04  /  VHS DUB',
  '06  /  STILL',
  '05  /  FOLIO 142',
  '00  /  DIAL',
  '00  /  CAM 04',
  '00  /  041',
  '05  /  RECEIPT',
  '05  /  TEL',
  '04  /  CARBON',
  '00  /  CH 17',
  '00  /  23.10.32',
  '06  /  07.16',
  '06  /  07.17',
  'B1  /  CAM 02',
  '00  /  MASTER',
  '06  /  PBX',
]
export const evidenceLabels = [
  '交班存根',
  '锁上的钥匙',
  '磁带标签',
  '录像带末帧',
  '前台值班簿',
  '门上挂钟',
  '北侧扶手',
  '调查员铜牌',
  '移交回执',
  '总机便条',
  '柜内存根',
  '串入的画面',
  '落水前一秒',
  '总机来电',
  '隔夜来访',
  '停车层监控',
  '机内原带',
  '通话记录纸带',
]
export const sequence = [1, 2, 10, 13, 15, 14, 3, 17, 9, 4, 5, 11, 12, 6, 16, 7, 8]
export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type Capture = { stamp: string; jpg: string; site?: string; clarity?: number }
export type CaseFile = {
  stage: Stage
  stills: (Capture | null)[]
  open: boolean
  power: boolean
  arrived: boolean
  line: 0 | 1 | 2
  returned: boolean
  masterTaken: boolean
  // Optional corroboration, never required for the handover.
  steam: boolean
  seen: number
}
export function entries(s: CaseFile) {
  const notes = [
    ['地点', '美国俄勒冈州，奥尔德港市立游泳馆。馆外是海。'],
    ['来电摘记', lineOne],
    ['值班室', lineTwo],
    ['领用', initial],
    ['派工单附注', watchman],
  ]
  if (s.stage >= 1) notes.push(['04　柜门', cupboard])
  if (s.stage >= 2) notes.push(['转存记录', copy])
  if (s.seen & 1) notes.push(['黄墙走廊', '隔墙后面有拖响。我只拍到一个很瘦的背影，没看清脸。'])
  if (s.seen & 2) notes.push(['B1　柱后', '金属轻轻磕了一下。我朝柱子看过去，边上露出半张脸。'])
  if (s.stage >= 3) {
    notes.push(['17 号带', footage])
    notes.push(['B4　听写', translated('hail')], ['总台听写', translated('request')])
    if (s.seen & 2 && s.seen & 64) notes.push(['B4　复核', 'B4 柱后也响了一下。默瑟刚回头，又是那半张脸。'])
  }
  if (s.stills[17])
    notes.push([
      '06　交换机房',
      '值班室里还有台通话记录仪。上边一行印着 16 日，05 收到。下边一行是 17 日，00 发出。都在 23 时 10 分 32 秒。同一台总机记的时。两下窄峰，一段刮响，连停顿都对得上。',
    ])
  if (s.steam) notes.push(['02　闭阀', '蒸汽停了，隔开的旧管子里还有那两下敲击声。末尾拖得很长。'])
  if (s.seen & 128)
    notes.push([
      '检修牌',
      '17 日 22 时 51 分，默瑟在这里关过阀。表针归了零，那阵刮响还在。他去 05 总台找前一天的录音。',
    ])
  if (s.seen & 4)
    notes.push(['泵房', '蒸汽散了，一团东西从泵底下爬了过来。那些细碎的脚步声，是从它身上发出来的。'])
  if (s.line >= 1) notes.push(['05　前台', '我按了铜铃。右边那部电话跟着响了。'])
  if (s.line === 2) notes.push(['总机', call])
  if (s.seen & 8)
    notes.push([
      '值夜人',
      '铃一响，他就绕出木隔板，递来一把 00 号钥匙。和十七号带里一样，连手停下的位置都没变。',
    ])
  if (s.stage >= 4) notes.push(['第 142 页', register])
  if (s.stage >= 5) notes.push(['00　对时', clockNote])
  if (s.stage >= 6) {
    if (s.stills[11])
      notes.push([
        '串台',
        '日期是 17 日。那人拿带子时，在柜门前停了多久，连转身的角度都跟我一样。可我是今天才来的。',
      ])
    notes.push(['04　听写', translated('reach')], ['最后一句', translated('rescue')])
    notes.push(['北岸原带', field])
    if (s.masterTaken)
      notes.push([
        '退带',
        '原带背面写着「北岸台阶，7 月 17 日」。签名是 D. Mercer。取了带子，扶手上那根红绳还在。',
      ])
  }
  if (s.seen & 32 && s.stage >= 6)
    notes.push(['水下', '水面拱起来一道脊，朝同一段栏杆过去。我这次看清了，露出水面的不是人头。'])
  if (s.stage >= 7) notes.push(['打捞', recovered])
  if (s.stage >= 8) notes.push(['复核', report], ['交接', closed])
  return notes
}
export function note(s: CaseFile) {
  if (s.stage === 0) return lineOne + lineTwo
  if (s.stage === 1) return cupboard
  if (s.stage === 2) return copy + ' 带脊上写着「B1 BAY 06」。'
  if (s.stage === 3) return s.line === 1 ? '前台的铃刚停，右边的电话就响了。' : s.line === 2 ? call : footage
  if (s.stage === 4) return register
  if (s.stage === 5) return clockNote
  if (s.stage === 6) return field
  if (s.stage === 7) return recovered + ' 牌子上刻着「拾获请交 05 总台」。'
  return report
}
