import { marketPrint } from './marketPrint'
import { PAPER, type Plate, random, TAU } from './kit.ts'
import { lithograph } from './posters'
import { fronts } from './fronts.ts'

// A single, mipmapped sign shop. All photographs, ads and names on the
// walls belong to this building, with no dependency on downloaded fonts.
export function lettering(plates: Iterable<Plate>, height: number, scale = 1) {
  const sheet = document.createElement('canvas')
  sheet.width = PAPER * scale
  sheet.height = height * scale
  const c = sheet.getContext('2d')!
  c.scale(scale, scale)
  const cream = '#f3e5bf',
    navy = '#143639',
    red = '#9d4030',
    ochre = '#e0ab5c',
    black = '#1a181a'
  const mono = 'Courier New, monospace',
    serif = 'Georgia, Times, serif'
  for (const item of plates) {
    const { key, x, y, w, h } = item
    const r = random(3121 + key.split('').reduce((a, b) => (a * 16 + b.charCodeAt(0)) | 0, 19))
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    const fill = (color: string) => {
      c.fillStyle = color
      c.fillRect(0, 0, w, h)
    }
    const rect = (x: number, y: number, a: number, b: number, color: string) => {
      c.fillStyle = color
      c.fillRect(w * x, h * y, w * a, h * b)
    }
    const disk = (x: number, y: number, rad: number, color: string) => {
      c.beginPath()
      c.arc(x * w, y * h, rad * Math.min(w, h), 0, TAU)
      c.fillStyle = color
      c.fill()
    }
    const write = (
      str: string,
      u: number,
      v: number,
      size: number,
      color = cream,
      font = 'Arial, sans-serif',
      weight = 'bold',
      width = 0.93
    ) => {
      c.fillStyle = color
      c.font = weight + ' ' + Math.round(size * h) + 'px ' + font
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(str, u * w, v * h, width * w)
    }
    const border = (a: number, col: string, weight: number) => {
      const off = a * Math.min(w, h)
      c.lineWidth = weight
      c.strokeStyle = col
      c.strokeRect(off, off, w - off * 2, h - off * 2)
    }
    const coast = (f: number) => {
      const colors = [cream, ochre, '#ec8754', red, '#673341', navy, '#9bb3a3', '#f3d79e']
      fill(colors[(f + 6) % 8])
      disk(0.33, 0.386, 0.288, colors[(f + 2) % 8])
      for (let i = 0; i < 9; i++) {
        c.beginPath()
        c.moveTo(0, h)
        for (let j = 0; j <= 60; j++) {
          const v = j / 60
          const t =
            0.334 +
            0.055 * i +
            0.11 * Math.sin(v * 6 + i * 0.718 + f) +
            0.026 * Math.sin(v * 11 - i * 0.855) +
            0.007 * r()
          c.lineTo(w * v, h * t)
        }
        c.lineTo(w, h)
        c.fillStyle = colors[(i + f) % 8]
        c.fill()
      }
      for (let i = 0; i < 22; i++) rect(r(), 0.61 + r() * 0.28, 0.18 * r(), 0.004, cream)
    }
    const t = Number(key.replace(/[^0-9]/g, '')) || 0
    if (key === 'hoist') {
      fill('#e8debd')
      rect(0.008, 0.022, 0.984, 0.354, '#852722')
      write('FREIGHT  ONLY', 0.502, 0.208, 0.264, cream)
      write('NO  PASSENGERS', 0.497, 0.562, 0.17, black)
      write('MAX  4,500  LBS', 0.513, 0.81, 0.152, black, mono)
      border(0.007, black, 3)
    } else if (key === 'upperLanding' || key === 'lowerLanding') {
      fill('#212423')
      write(key === 'upperLanding' ? '2' : '1', 0.5, 0.515, 0.853, cream)
    } else if (key.startsWith('shut')) {
      fill(t === 18 ? '#652820' : '#15423f')
      border(0.083, ochre, 1.8)
      write(
        t === 18 ? 'S T E R E O   •   H I  F I' : 'T I C K E T S   •   T O U R S',
        0.5,
        0.545,
        0.445,
        cream,
        serif
      )
    } else if (key === 'proofAd') {
      fill('#e4e0c8')
      rect(0, 0, 1, 0.122, '#984c2e')
      write('ONE    HOUR    PHOTO', 0.5, 0.064, 0.042, cream, mono)
      write('WHILE', 0.49, 0.236, 0.114, '#302f2b', serif)
      write('YOU', 0.5, 0.342, 0.108, '#302f2b', serif)
      write('SHOP.', 0.5, 0.442, 0.122, '#302f2b', serif)
      c.save()
      c.translate(w * 0.5, h * 0.613)
      c.rotate(-0.19)
      rect(-0.62, -0.086, 1.21, 0.172, '#383432')
      for (let j = -6; j < 6; j++) {
        rect(j * 0.102, -0.081, 0.051, 0.014, cream)
        rect(j * 0.102, 0.067, 0.051, 0.014, cream)
      }
      for (let j = -1; j <= 1; j++) {
        rect(-0.167 + j * 0.36, -0.059, 0.33, 0.118, ['#947956', '#945045', '#7e7648'][j + 1])
        disk(0.02 + j * 0.36, 0.006, 0.052, ['#73503d', '#b0835e', '#4e5735'][j + 1])
      }
      c.restore()
      write('2 SETS OF PRINTS', 0.5, 0.826, 0.059, '#984c2e', mono)
      write('FOR THE PRICE OF ONE', 0.5, 0.883, 0.036, '#3d3731')
      write('NORTH COURT   /   LOWER LEVEL', 0.5, 0.961, 0.022, navy)
    } else if (key === 'reelAd') {
      fill('#243b42')
      disk(0.5, 0.301, 0.327, '#d7905f')
      for (let j = 0; j < 13; j++) rect(0, 0.24 + j * 0.026, 1, 0.004 + 0.00138 * j, '#243b42')
      write('THE LAST', 0.502, 0.602, 0.1, cream, serif)
      write('PARADE', 0.502, 0.699, 0.103, cream, serif)
      write('A  MATINEE  IN  16 MM', 0.502, 0.808, 0.041, '#e2a172', mono)
      write('JULY 18  •  HOUSE 1', 0.502, 0.877, 0.035, cream)
      write('TIDELINE   CINEMA', 0.502, 0.973, 0.022, cream, mono)
    } else if (key === 'lease') {
      fill('#d2cdbf')
      rect(0.022, 0.035, 0.956, 0.359, '#7d2926')
      write('FOR   LEASE', 0.5, 0.213, 0.23, cream, 'Arial')
      write('RETAIL   SPACE', 0.5, 0.524, 0.113, navy, mono)
      write('555-0142', 0.5, 0.734, 0.204, black, 'Arial')
      write('TIDELINE    MANAGEMENT', 0.5, 0.921, 0.053, black, mono)
    } else if (key === 'phones') {
      fill('#1d435d')
      border(0.048, '#adbbba', 2)
      write('T E L E P H O N E S', 0.473, 0.555, 0.586, cream, 'Arial')
      write('25¢', 0.906, 0.545, 0.463, cream, mono)
    } else if (key === 'unplugged') {
      fill('#dbbd84')
      rect(0.027, 0.065, 0.946, 0.375, '#903427')
      write('DISCONNECTED', 0.5, 0.276, 0.252)
      write('WEST 02    JUL 18 1994', 0.5, 0.707, 0.177, black, mono)
    } else if (key === 'tariff') {
      fill(cream)
      write('LOCAL CALL     25¢', 0.5, 0.337, 0.217, black, mono)
      write('OPERATOR    DIAL 0', 0.5, 0.696, 0.178, navy, mono)
    } else if (key.startsWith('dial')) {
      fill('#bbb8a7')
      write('123456789*0#'[t], 0.5, 0.538, 0.712, black, 'Arial')
    } else if (key === 'directory') {
      fill('#e3d8bc')
      rect(0, 0, 1, 0.174, navy)
      write('T I D E L I N E', 0.224, 0.085, 0.061, cream, serif)
      write('MALL   DIRECTORY', 0.756, 0.083, 0.043, cream, 'Arial')
      for (let i = 0; i < 2; i++) {
        const yy = 0.372 + 0.397 * i
        rect(0.049, yy - 0.141, 0.529, 0.286, '#c6b691')
        rect(0.075, yy - 0.085, 0.437, 0.17, cream)
        rect(0.498, yy - 0.1, 0.08, 0.201, red)
        rect(0.154, yy - 0.059, 0.277, 0.12, i ? navy : '#abbea7')
        if (!i) {
          rect(0, yy + 0.01, 0.079, 0.033, red)
          disk(0.287, yy, 0.035, navy)
          write('P', 0.028, yy + 0.024, 0.027, cream)
        }
        for (const s of [-1, 1]) {
          rect(0.253 + s * 0.067, yy + 0.038 * s, 0.093, 0.021, ochre)
          for (let j = 0; j < 5; j++)
            rect(0.071 + 0.084 * j, yy + s * 0.116 - 0.017, 0.078, 0.037, j === 2 ? navy : '#7c7759')
        }
        const lines = i
          ? ['UPPER   /   2', 'TIDELINE CINEMA', '   HOUSE   1', 'FOOD PAVILION', '   GRILL   •   PIZZA']
          : ['GROUND  /  1', 'FOUNTAIN COURT', 'WHITECAP & CO.', 'ONE HOUR PHOTO', 'SIDE B    /    PLAYLAND']
        lines.forEach((str, j) =>
          write(
            str,
            0.786,
            yy + (j - 2) * 0.049,
            j ? 0.029 : 0.035,
            j ? navy : red,
            j ? mono : 'Arial',
            'bold',
            0.358
          )
        )
      }
      border(0.016, '#684832', 4)
    } else if (key === 'closingCue') {
      fill('#cbbd9f')
      border(0.038, navy, 3)
      write('P O R T    A L D E R', 0.5, 0.112, 0.058, navy, mono)
      write('CLOSING CUE', 0.497, 0.235, 0.127, red, serif)
      rect(0.089, 0.318, 0.822, 0.009, navy)
      disk(0.5, 0.505, 0.169, '#282122')
      disk(0.5, 0.505, 0.148, black)
      disk(0.5, 0.505, 0.081, red)
      write('B', 0.5, 0.516, 0.102, cream, serif)
      write('33⅓', 0.205, 0.487, 0.065, navy, mono)
      write('TEST', 0.786, 0.489, 0.062, navy, mono)
      write('THREE BELLS   •   18 JUL 1994', 0.5, 0.744, 0.05, black, mono)
      write('Return to projection booth', 0.5, 0.871, 0.067, red, serif, 'italic')
    } else if (key === 'callSheet') {
      fill('#decba8')
      border(0.035, navy, 2)
      write('PARADE    /    WEST DOOR', 0.5, 0.113, 0.065, navy, serif)
      rect(0.06, 0.173, 0.88, 0.004, red)
      write('CLEARANCE    7 FT  2 IN', 0.5, 0.235, 0.047, black, mono)
      write('DISMANTLE', 0.5, 0.364, 0.116, red)
      write('BEFORE RETURN', 0.5, 0.46, 0.07, red)
      write('03   /   SWIM  CENTER', 0.5, 0.571, 0.046, navy, mono)
      rect(0.06, 0.632, 0.88, 0.004, navy)
      c.save()
      c.translate(0.48 * w, 0.762 * h)
      c.rotate(-0.083)
      write('The frame is one piece.', 0, 0, 0.071, '#343c49', serif, 'italic', 0.84)
      write('How did it get in?    D.M.', 0, 0.102, 0.062, '#343c49', serif, 'italic', 0.84)
      c.restore()
    } else if (key === 'workshop') {
      fill('#efe9dd')
      border(0.046, '#aba28d', 1.15)
      for (let i = 0; i < 5; i++) rect(0.066, 0.329 + i * 0.026, 0.066, 0.013, '#574634')
      write('STUDIO OREGON', 0.551, 0.413, 0.458, '#241f1b', 'Arial, sans-serif', 'bold', 0.817)
      rect(0.091, 0.641, 0.818, 0.013, '#514436')
      write('PORT ALDER   /   PARADE UNIT', 0.5, 0.767, 0.125, '#433c2f', mono)
    } else if (key === 'leader' || key === 'endLeader') {
      fill('#181e1d')
      border(0.045, '#aab09e', 2)
      const end = key === 'endLeader'
      write('P O R T    A L D E R     /     1 6  M M', 0.5, 0.182, 0.058)
      write(end ? 'WEST EXIT' : 'THE ROLLING GIANT', 0.5, 0.427, 0.157, cream, serif)
      write(end ? 'ON THE THIRD BELL' : 'PARADE    •    RETURN TEST', 0.5, 0.64, 0.08, cream, mono)
      write(end ? 'RETURN FLOAT TO POOL 03' : 'JUL 18 1994    /    REEL   3', 0.5, 0.821, 0.093, cream, mono)
    } else if (key === 'sleeve' || key === 'hand') {
      fill('#d9c9a2')
      if (key === 'sleeve') {
        rect(0, 0, 1, 0.368, red)
        write('ONE HOUR PHOTO     /    35 MM   CONTACT  PROOF', 0.5, 0.189, 0.278, cream, mono)
        write('041   •   D. MERCER    /    17 JUL 98', 0.5, 0.689, 0.322, black, mono)
      } else {
        c.save()
        c.rotate(-0.014)
        write(
          'Tripod locked. Nobody pushing.   House reel, third bell.   D.M.',
          0.5,
          0.565,
          0.42,
          '#243443',
          serif,
          'italic'
        )
        c.restore()
      }
    } else if (key === 'trial' || key === 'admit' || key === 'auditorium' || key === 'order') {
      fill(key === 'auditorium' ? navy : '#e2d7bf')
      const header =
        key === 'trial'
          ? 'TEST SCREENING'
          : key === 'admit'
            ? 'BOX OFFICE'
            : key === 'order'
              ? 'PHOTO   /   041'
              : 'T H E A T R E   1'
      const words =
        key === 'trial'
          ? ['REEL   3   /   THE ROLLING GIANT', 'PUSH   RED   SWITCH', 'STARTS ON ENTRY']
          : key === 'admit'
            ? ['ALL SHOWS   $ 3.25', 'FINAL   SCREENING', 'SOLD  OUT']
            : key === 'order'
              ? ['D. MERCER    /    35 MM', 'EXPOSED    17 JUL 98', 'PRINTED    16 JUL 98']
              : ['BOTH  AISLES  OPEN', '←    HOUSE     1    →', 'T I D E L I N E']
      const color = key === 'auditorium' ? cream : red
      border(0.036, color, 2)
      write(header, 0.5, 0.226, 0.129, color, serif)
      rect(0.083, 0.347, 0.834, 0.007, color)
      words.forEach((a, i) =>
        write(
          a,
          0.5,
          0.466 + i * 0.163,
          i === 1 ? 0.111 : 0.087,
          key === 'auditorium' ? cream : navy,
          mono,
          'bold',
          0.852
        )
      )
    } else if (key === 'stub' || key === 'carton') {
      fill(key === 'stub' ? ochre : '#b99a70')
      border(0.049, black, 2)
      if (key === 'stub') {
        write('ADMIT   ONE', 0.506, 0.314, 0.298, black, serif)
        write('JUL 18    1994     •     4013', 0.5, 0.774, 0.192, black, mono)
      } else {
        write('WHITECAP   &   CO.', 0.5, 0.237, 0.184, black, serif)
        write('CLEARANCE    /    OR   972', 0.5, 0.538, 0.122, black, mono)
        write('↑     THIS   SIDE   UP     ↑', 0.5, 0.789, 0.139, black)
      }
    } else if (key === 'register') {
      fill('#cac29f')
      write('NORTHWEST ELECTRIC', 0.5, 0.186, 0.196, black, mono)
      write('MODEL   DCR  230', 0.5, 0.453, 0.162, black, mono)
      for (let j = 0; j < 27; j++) rect(0.137 + j * 0.028, 0.61, 0.007 + r() * 0.017, 0.25, black)
    } else if (key.startsWith('till')) {
      const l = t % 8
      fill(l === 7 ? '#92372c' : l < 3 ? '#a8a292' : '#363231')
      border(0.024, black, 1.7)
      write(
        [
          'C',
          '00',
          '.',
          '0',
          '00',
          '•',
          '+',
          'CA',
          'ST',
          'PL',
          'R',
          '1',
          '2',
          '3',
          '−',
          'TX',
          'X',
          'RF',
          'N',
          '4',
          '5',
          '6',
          '/',
          'CK',
          'C',
          '−',
          '%',
          '7',
          '8',
          '9',
          '+',
          'CR',
        ][t],
        0.5,
        0.521,
        0.467,
        l < 3 ? black : cream,
        mono
      )
    } else if (key.startsWith('index')) {
      fill('#deceb0')
      rect(0.022, 0, 0.039, 1, t % 2 ? navy : red)
      write(
        ['BLUES', 'METAL', 'FOLK', 'SOUL', 'FUNK', 'ROCK', 'POP', 'JAZZ', 'LOCAL', 'IMPORT'][t],
        0.5,
        0.55,
        0.54,
        black,
        mono
      )
    } else if (key === 'zero' || key === 'turntable') {
      fill('#12191a')
      if (key === 'zero') write('0.00', 0.638, 0.56, 0.813, '#94d192', mono)
      else {
        write('WESTBANK', 0.5, 0.354, 0.468, cream, serif)
        write('BELT DRIVE  •  PDT 24', 0.5, 0.748, 0.223, cream, mono)
      }
    } else if (key === 'ticketPrice') {
      fill('#dfd3ae')
      rect(0.018, 0.04, 0.964, 0.2, red)
      write('CLEARANCE', 0.5, 0.14, 0.11, cream)
      write('$ 8.97', 0.5, 0.45, 0.18, black, mono)
      for (let j = 0; j < 22; j++) rect(0.115 + j * 0.036, 0.61, 0.009 + r() * 0.016, 0.189, black)
      write('318  00  024', 0.5, 0.863, 0.078, black, mono)
      disk(0.5, 0.034, 0.023, black)
    } else if (key.startsWith('bin')) {
      fill(cream)
      write(['A–F', 'G–L', 'M–P', 'Q–U', 'V–Z'][t], 0.5, 0.545, 0.507, black, mono)
    } else if (key.startsWith('record')) {
      lithograph(c, w, h, key, r)
    } else if (key.startsWith('window')) {
      fill('#492428')
      border(0.037, cream, 2)
      write('WINDOW', 0.5, 0.233, 0.22, cream, mono)
      write('0' + t, 0.5, 0.653, 0.559, cream, serif)
    } else if (key === 'safety') {
      fill('#e1c38c')
      rect(0.011, 0.023, 0.99, 0.318, red)
      write('STOP', 0.5, 0.191, 0.239, cream)
      write('EMERGENCY', 0.5, 0.521, 0.163, black, mono)
      write('USE ONLY', 0.5, 0.764, 0.174, black, mono)
    } else if (key === 'warning') {
      fill('#29252a')
      border(0.02, '#aba28f', 1.5)
      write('25¢  •  ONE PLAY', 0.5, 0.329, 0.29, cream, mono)
      write('DEPOSIT COIN BELOW', 0.5, 0.697, 0.197, '#e19259', mono)
    } else if (key === 'quarter') {
      fill('#c94a25')
      border(0.052, cream, 1.5)
      write('25¢', 0.5, 0.38, 0.421, cream, mono)
      write('PUSH', 0.5, 0.729, 0.213, cream)
    } else if (key.startsWith('controls')) {
      const mark = ['#c57c37', '#688cb3', '#76a19a'][t]
      fill('#262627')
      for (let i = 0; i < 8; i++) rect(0.021, 0.749 + i * 0.031, 0.951, 0.013, i === 1 ? cream : mark)
      for (const player of [0, 1]) {
        const x = player === 0 ? 0.199 : 0.674
        disk(x, 0.452, 0.374, mark)
        disk(x, 0.452, 0.316, black)
        disk(x + 0.135, 0.452, 0.172, cream)
        disk(x + 0.218, 0.452, 0.172, cream)
        write('P' + (player + 1), x, 0.12, 0.101, cream, mono)
        write('FIRE', x + 0.137, 0.211, 0.094, cream, mono)
      }
      write('START', 0.5, 0.199, 0.123, cream, mono)
      for (let n = 0; n < 1300; n++) rect(r(), r(), r() * 0.011, 0.005, r() < 0.42 ? '#473c32' : '#625045')
    } else if (key.startsWith('posterCab')) {
      const col = ['#f19c5d', '#a59dc5', '#62a794'][t]
      fill(['#652826', '#243348', '#561620'][t])
      for (let j = 0; j < 9; j++) disk(0.5, 0.5, 0.459 - 0.034 * j, j % 2 ? black : col)
      for (let j = 0; j < 36; j++) rect(0, 0.367 + 0.019 * j, 1, 0.011, black)
      c.save()
      c.translate(w * 0.5, h * 0.485)
      c.rotate(-0.193)
      rect(-0.5, -0.087, 1, 0.172, black)
      write(['R I P T I D E', 'E C L I P S E', 'D R I F T'][t], 0, 0, 0.122, cream, 'Arial', 'italic bold')
      c.restore()
      write('PACIFIC   AMUSEMENTS', 0.5, 0.923, 0.036, cream, mono)
    } else if (key.startsWith('score')) {
      fill('#21191b')
      border(0.032, '#9a6039', 2.1)
      write(t ? '000000' : '085610', 0.5, 0.47, 0.674, t ? '#6f3e34' : '#f17635', mono)
      write('1 UP        BALL IN PLAY     2 UP', 0.5, 0.876, 0.133, cream, mono)
    } else if (key.startsWith('backGlass') || key.startsWith('pitch')) {
      const tone = t ? '#223048' : '#723424',
        primary = t ? '#e6a850' : '#ee9252',
        bright = t ? '#9bc7be' : '#f5c26e'
      const title = t ? 'RE-ENTRY' : 'BREAKWATER'
      const segment = (x: number, y: number, a: number, b: number, weight: number, color: string) => {
        c.beginPath()
        c.moveTo(x * w, y * h)
        c.lineTo(a * w, b * h)
        c.lineWidth = weight
        c.strokeStyle = color
        c.stroke()
      }
      fill(tone)
      for (let j = 0; j < 26; j++) {
        const a = (j * Math.PI) / 13
        segment(0.5, 0.442, 0.5 + Math.cos(a), 0.442 + Math.sin(a), 8, j % 2 ? '#231f27' : primary)
      }
      for (let j = 0; j < 4; j++) disk(0.5, 0.441, 0.42 - j * 0.02, [black, bright, red, tone][j])
      if (key.startsWith('back')) {
        if (t) {
          disk(0.5, 0.439, 0.312, '#9b704f')
          for (let j = 0; j < 148; j++) disk(r(), r(), r() * 0.006, cream)
          c.save()
          c.translate(w * 0.49, h * 0.445)
          c.rotate(-0.361)
          for (let i = 0; i < 10; i++) {
            c.beginPath()
            c.ellipse(0, 0, w * (0.411 - i * 0.004), h * (0.081 - 0.003 * i), 0, 0, Math.PI)
            c.lineWidth = 1.92
            c.strokeStyle = i % 2 ? cream : primary
            c.stroke()
          }
          c.restore()
        } else {
          disk(0.5, 0.431, 0.308, '#c96836')
          rect(0.445, 0.228, 0.11, 0.394, cream)
          rect(0.448, 0.331, 0.104, 0.082, red)
          rect(0.45, 0.513, 0.1, 0.077, red)
          rect(0.428, 0.2, 0.145, 0.048, black)
          rect(0.462, 0.142, 0.076, 0.058, bright)
          for (let j = 0; j < 5; j++) {
            for (let x = 0; x < 16; x++)
              disk(
                x * 0.066,
                0.644 + j * 0.063 + Math.sin(x + j) * 0.044,
                0.076,
                j % 2 ? '#1b393b' : '#508484'
              )
          }
        }
        rect(0.02, 0.592, 0.962, 0.286, black)
        write(title, 0.502, 0.748, 0.189, red, 'Georgia', 'bold')
        write(title, 0.497, 0.732, 0.189, cream, 'Georgia', 'bold')
        write('PACIFIC   COIN-OP   •   1989', 0.5, 0.922, 0.043, cream, mono)
      } else {
        for (let j = 0; j < 12; j++) {
          const x = 0.148 + j * 0.062
          disk(x, 0.363 + 0.039 * Math.sin(j * 0.572), 0.027, black)
          disk(x, 0.363 + 0.039 * Math.sin(j * 0.572), 0.016, bright)
        }
        for (const s of [-1, 1]) {
          const x = 0.486 + s * 0.249
          segment(x, 0.325, x, 0.67, 23, black)
          segment(x, 0.325, x, 0.67, 10, bright)
          for (let j = 0; j < 5; j++) {
            disk(x, 0.383 + j * 0.054, 0.032, black)
            disk(x, 0.383 + j * 0.054, 0.022, primary)
          }
          segment(x, 0.69, 0.48 + s * 0.113, 0.819, 31, black)
          segment(x, 0.69, 0.48 + s * 0.113, 0.819, 20, bright)
          segment(x, 0.69, 0.48 + s * 0.113, 0.819, 8, red)
        }
        for (const [x, y] of [
          [0.344, 0.214],
          [0.655, 0.2],
          [0.509, 0.36],
          [0.282, 0.511],
          [0.679, 0.521],
        ]) {
          disk(x, y, 0.116, cream)
          disk(x, y, 0.105, black)
          disk(x, y, 0.089, red)
        }
        write(title, 0.468, 0.621, 0.042, cream, serif)
        write('5X   3X   2X', 0.476, 0.681, 0.028, cream, mono)
        rect(0.015, 0.845, 0.975, 0.14, black)
        for (const x of [0.18, 0.698]) {
          rect(x - 0.136, 0.868, 0.281, 0.098, cream)
          write('SPECIAL   BONUS', x, 0.886, 0.014, black, mono)
          for (let i = 0; i < 6; i++) rect(x - 0.104, 0.904 + 0.009 * i, 0.214 - 0.058 * r(), 0.003, black)
        }
        write('25¢', 0.436, 0.91, 0.048, bright, serif)
      }
      border(0.019, black, 5)
      border(0.035, cream, 3)
    } else if (key.startsWith('video')) {
      fill('#0c1012')
      const col = ['#43bddd', '#d2a75c', '#6bbc9a'][t]
      for (let j = 0; j < 90; j++) rect(r(), r(), 0.004, 0.006, '#929589')
      for (let j = 0; j < 6; j++) {
        c.beginPath()
        c.moveTo(w * 0.5, h * 0.52)
        c.lineTo(w * (j * 0.276 - 0.18), h)
        c.strokeStyle = col
        c.lineWidth = 1
        c.stroke()
        rect(0, 0.53 + j * j * 0.016, 1, 0.004, col)
      }
      disk(0.5, 0.431, 0.151, '#bb4934')
      for (let j = 0; j < 6; j++) rect(0.334, 0.42 + 0.022 * j, 0.336, 0.008, black)
      write(['RIPTIDE', 'ECLIPSE', 'DRIFT'][t], 0.5, 0.211, 0.127, cream, mono, 'italic bold')
      write('INSERT   COIN', 0.5, 0.772, 0.068, col, mono)
      for (let i = 0; i < h; i += 3) {
        c.globalAlpha = 0.44
        c.fillStyle = black
        c.fillRect(0, i, w, 1)
      }
      c.globalAlpha = 1
    } else if (key.startsWith('game')) {
      fill([navy, '#4c1420', '#251e46'][t])
      for (let j = 0; j < 5; j++) rect(0.024, 0.21 + j * 0.138, 0.068 - j * 0.01, 0.081, ochre)
      write(
        ['R I P T I D E', 'E C L I P S E', 'D R I F T'][t],
        0.56,
        0.549,
        0.51,
        cream,
        'Arial',
        'italic bold',
        0.765
      )
    } else if (
      [
        'sale',
        'vinyl0',
        'vinyl1',
        'vinyl2',
        'process',
        'push',
        'exit',
        'tickets',
        'times',
        'fare',
        'play',
      ].includes(key)
    ) {
      const words: Record<string, string> = {
        sale: '70% OFF',
        vinyl0: 'NEW  ARRIVALS',
        vinyl1: '12″  SINGLES',
        vinyl2: 'USED   LPs   $2',
        process: 'P R O C E S S I N G   •   3 5 m m   •   P R I N T S',
        push: 'RUN',
        exit: 'E X I T',
        tickets: '★      B O X     O F F I C E      ★',
        times: 'MATINEE    1:00      4:00      7:15     /     LAST  SHOW',
        fare: '$ 3.25',
        play: '★   P L A Y L A N D    /    4    T O K E N S    $ 1   ★',
      }
      fill(key === 'sale' || key === 'exit' || key === 'tickets' ? red : key === 'process' ? navy : black)
      if (key !== 'fare') border(0.042, cream, 2)
      write(
        words[key],
        0.5,
        0.552,
        key === 'sale' ? 0.393 : 0.632,
        key === 'fare' ? '#b3df97' : cream,
        key === 'tickets' ? serif : mono
      )
    } else if (key.startsWith('menu')) {
      const menu = [
        ['GRILLED CLUB', 'CHICKEN SALAD', 'FISH & CHIPS'],
        ['CRAB MELT', 'ONION RINGS', 'CLAM CHOWDER'],
        ['ICED TEA', 'BLACK COFFEE', 'SMALL FRIES'],
        ['HOUSE PIZZA', 'PEPPERONI', 'MUSHROOM'],
        ['PIZZA SLICE', 'CALZONE', 'GARLIC KNOTS'],
        ['LARGE COLA', 'COLD BEER', 'LEMON ICE'],
      ][t]
      fill(cream)
      border(0.052, red, 3)
      for (let j = 0; j < 3; j++) {
        write(menu[j], 0.351, 0.262 + j * 0.246, 0.171, black, mono, 'bold', 0.58)
        write(
          '$ ' + (1 + ((t + j) % 4)) + '.' + (j ? '25' : '95'),
          0.823,
          0.262 + j * 0.246,
          0.171,
          red,
          mono,
          'bold',
          0.222
        )
      }
    } else if (key === 'cola') {
      fill(red)
      write('Harbor  Cola', 0.5, 0.543, 0.626, cream, serif, 'italic bold')
    } else if (key.startsWith('logo')) {
      const code = parseInt(key.slice(4)),
        style = code % 5
      fill([navy, '#471b18', '#c4aa8e', '#121922', '#224146'][style])
      const color = style === 2 ? black : cream
      if (style !== 3) border(0.041, style === 2 ? red : ochre, 2)
      if (style === 1)
        for (let j = 0; j < 6; j++)
          rect(
            0.021,
            0.165 + j * 0.115,
            0.117 - j * 0.012,
            0.073,
            ['#f09835', '#d76929', red, '#729b6b', '#4a8382', '#9fabca'][j]
          )
      if (style === 3) {
        rect(0.016, 0.056, 0.966, 0.049, code === 8 ? '#e65f39' : '#e29a42')
        rect(0.016, 0.88, 0.966, 0.048, '#5a989f')
      }
      write(
        fronts[code],
        style === 1 ? 0.558 : 0.5,
        0.555,
        style === 2 ? 0.803 : 0.639,
        color,
        style === 2 || style === 0 ? serif : 'Arial, sans-serif',
        style === 3 ? 'italic bold' : 'bold',
        style === 1 ? 0.81 : 0.893
      )
    } else if (key.startsWith('poster') || key.startsWith('film') || key === 'lastday') {
      if (key === 'lastday' || t === 10) {
        fill(red)
        rect(0.02, 0.02, 0.96, 0.943, cream)
        write('T I D E L I N E', 0.5, 0.094, 0.069, navy, serif)
        write('G A L L E R I A', 0.5, 0.161, 0.04, navy)
        rect(0.081, 0.229, 0.838, 0.003, red)
        write('LAST DAY', 0.5, 0.337, 0.132, red, serif)
        write('July 18, 1994', 0.5, 0.44, 0.061, red)
        write('Final screening upstairs', 0.5, 0.58, 0.04, navy)
        write('THE TIDE PARADE   •   1 & 4', 0.5, 0.64, 0.045, navy)
        write('Thank you, Port Alder.', 0.5, 0.841, 0.053, navy, serif, 'italic')
      } else {
        lithograph(c, w, h, key, r)
      }
      const fade = c.createLinearGradient(0, h * 0.04, w * 0.46, h)
      fade.addColorStop(0, '#ffeecc33')
      fade.addColorStop(0.63, '#decdaf02')
      fade.addColorStop(1, '#5e3c2b36')
      c.fillStyle = fade
      c.fillRect(0, 0, w, h)
      border(0.018, cream, 3)
    } else if (key === 'mural') {
      coast(0)
      write('T I D E L I N E', 0.501, 0.435, 0.38, navy, serif)
      write('T I D E L I N E', 0.5, 0.42, 0.38, cream, serif)
      write('G    A    L    L    E    R    I    A', 0.5, 0.697, 0.102, cream)
    } else if (
      /^(market(Mobile|Film|Shoes)|kiosk[0-9]+|closedMarket|whitecap|whitecapCard|exactChange|fizz|cans|anchor|rise|fireBreak|pop[0-7]|sixDimes|emptySlot|deckDecal|shopGhost)$/.test(
        key,
      )
    ) {
      marketPrint(c, key, w, h, r)
    } else if (key === 'mallway' || key === 'parkway') {
      // Painted acrylic. Two fluorescent tubes fall off toward the mask
      // and leave an aged lower corner. The arrow is cut from the same vinyl.
      const out = key === 'parkway'
      fill(out ? '#20453e' : '#194241')
      border(0.079, '#d8d7b8', 2)
      const ink = '#ece8cf'
      const u = out ? 0.097 : 0.142
      rect(u - 0.003, 0.312, 0.006, 0.432, ink)
      c.beginPath()
      c.moveTo((u - 0.019) * w, 0.469 * h)
      c.lineTo(u * w, 0.284 * h)
      c.lineTo((u + 0.019) * w, 0.469 * h)
      c.strokeStyle = ink
      c.lineWidth = 5
      c.stroke()
      write(
        out ? 'P    B1    •    SWIM  CENTER' : 'TIDELINE   GALLERIA',
        out ? 0.546 : 0.554,
        0.535,
        out ? 0.422 : 0.485,
        ink,
        'Arial, sans-serif',
        'bold',
        out ? 0.762 : 0.677,
      )
      const shade = c.createLinearGradient(0, 0, 0, h)
      for (const [v, a] of [
        [0, 0.52],
        [0.12, 0.18],
        [0.34, 0.01],
        [0.55, 0.081],
        [0.69, 0.014],
        [0.9, 0.198],
        [1, 0.557],
      ])
        shade.addColorStop(v, 'rgba(16,28,22,' + a + ')')
      c.fillStyle = shade
      c.fillRect(0, 0, w, h)
      const sockets = c.createLinearGradient(0, 0, w, 0)
      for (const [v, a] of [
        [0, 0.464],
        [0.043, 0.079],
        [0.256, 0.01],
        [0.5, 0.129],
        [0.574, 0.014],
        [0.91, 0.062],
        [1, 0.505],
      ])
        sockets.addColorStop(v, 'rgba(12,19,17,' + a + ')')
      c.fillStyle = sockets
      c.fillRect(0, 0, w, h)
    } else if (key === 'pushBar') {
      fill('#333c37')
      write('P U S H', 0.5, 0.559, 0.683, '#dbd2ac')
    } else if (key === 'cinema' || key === 'goods') {
      fill(key === 'cinema' ? '#571b1a' : '#2b302c')
      border(0.063, ochre, 3)
      write(
        key === 'cinema'
          ? '★   T I D E L I N E    C I N E M A   ★'
          : 'W  H  I  T  E  C  A  P     &     C  O.',
        0.5,
        0.554,
        0.63,
        cream,
        serif
      )
    } else {
      fill(key === 'closed' ? cream : navy)
      border(0.049, cream, 2)
      const t: Record<string, string> = {
        staff: 'STAFF  ONLY',
        turn: '←   GALLERIA        /        MARKET   ↑',
        lot: '←   B1         /        GALLERIA   →',
        garage: '↑     GALLERIA     /     PARKING',
        marketway: '↓     LOWER  CONCOURSE     ↓',
        subway: 'MARKET     ←',
        entry: 'TIDELINE     →',
        closed: 'CLOSED',
      }
      write(t[key] || key, 0.5, 0.546, key === 'closed' ? 0.246 : 0.486, key === 'closed' ? red : cream)
    }
    for (let j = 0; j < (w * h) / 940; j++) {
      c.globalAlpha = r() * 0.191
      c.fillStyle = r() < 0.6 ? black : cream
      c.fillRect(w * r(), h * r(), r() * 3 + 0.3, r() * 8 + 0.6)
    }
    c.restore()
  }
  return sheet
}
