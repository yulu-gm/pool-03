// A shutter strip, a print shop circular, and two displays for the older
// mall. Everything is drawn into the existing sign sheet in a single pass.
const marquees = [
  ['HARBOR   CELLULAR', '#ded6be', '#813227'],
  ['S A N D A L W O O D', '#612825', '#d5b987'],
  ['LEE’S   WATCH   REPAIR', '#282f32', '#dbcc9e'],
  ['Harbor News & Tobacco', '#cbbf9d', '#283d37'],
  ['R E C O R D    M A R T', '#29323a', '#e2b971'],
  ['MORSE    CAMERA', '#602b23', '#f0deb0'],
  ['Seaport   Tailoring', '#bdac88', '#243646'],
  ['C A N D Y   •   N U T S', '#3a453c', '#eee4b2'],
  ['Sound   Service', '#51312a', '#cebf8c'],
  ['A   L   D   E   R     /     D R U G', '#ddcba3', '#613c30'],
  ['COFFEE   SHOP', '#664b31', '#eed99d'],
  ['Cut & Curl', '#333d40', '#d1ba99'],
  ['Pier   Cleaners', '#c6c2ae', '#773b34'],
  ['G O L D    W I N G', '#2e3a39', '#b89a5c'],
]

export function marketPrint(c: CanvasRenderingContext2D, key: string, w: number, h: number, r: () => number) {
  const dark = '#292b2b',
    wine = '#90281d',
    paper = '#ded7b7',
    green = '#203a37'
  const box = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, a, b)
  }
  const oval = (x: number, y: number, a: number, b: number, color: string | CanvasGradient, rot = 0) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, a, b, rot, 0, Math.PI * 2)
    c.fill()
  }
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    color = dark,
    width = 386,
    font = 'bold',
    face = 'Arial',
  ) => {
    c.font = font + ' ' + size + 'px ' + face
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(s, x, y, width)
  }
  if (key.startsWith('pop')) {
    // Cylindrical artwork. The seam sits behind the upright in the rack.
    const i = Number(key.slice(3))
    const [name, flavor, bg, fg] = [
      ['High Tide', 'COLA', '#8e2019', '#efd7b0'],
      ['Diet Tide', 'SUGAR FREE', '#bbada1', '#892221'],
      ['BON VOYAGE', 'CLUB SODA', '#233953', '#d9d7cb'],
      ['SUN DROP', 'ORANGE', '#c48128', '#eee4c0'],
      ['Fleet', 'LEMON LIME', '#236142', '#e3d481'],
      ['Dry Bay', 'GINGER ALE', '#aa9655', '#254733'],
      ['Sarsaparilla', 'ROOT BEER', '#4c3424', '#e0c393'],
      ['Seawall', 'SPRING WATER', '#b0bbaf', '#344a5b'],
    ][i]
    box(0, 0, w, h, bg)
    for (let j = 0; j < 48; j++) oval(w * r(), h * r(), 0.5 + 2 * r(), 0.6 + r(), 'rgba(239,234,205,.26)')
    c.save()
    c.translate(w * 0.53, h * 0.482)
    c.rotate(i % 2 ? -0.094 : -0.167)
    box(-w * 0.94, h * 0.054, w * 1.83, h * 0.112, fg)
    box(-w * 0.94, h * 0.195, w * 1.83, h * 0.021, fg)
    text(name, 0, -h * 0.115, h * 0.29, fg, w * 0.805, 'bold italic', 'Georgia,serif')
    text(flavor, 0, h * 0.116, h * 0.072, bg, w * 0.592)
    c.restore()
    for (const s of [0.021, 0.968]) box(0, h * s, w, h * 0.019, fg)
    text('12 FL OZ / 355 mL', w * 0.48, h * 0.901, h * 0.063, fg, 0.69 * w)
    return
  }
  if (key === 'sixDimes' || key === 'emptySlot') {
    const sold = key === 'emptySlot'
    box(0, 0, w, h, sold ? '#7a2820' : '#e2d8b9')
    text(sold ? 'SOLD OUT' : '60¢', w * 0.5, h * 0.553, 0.82 * h, sold ? paper : dark, w * 0.89)
    return
  }
  if (key === 'deckDecal') {
    // Pressed caution transfer on the centre divider.
    box(0, 0, w, h, '#958d7c')
    box(2, 2, w - 4, h - 4, '#b4ad94')
    const x = w * 0.5,
      y = h * 0.218,
      radius = w * 0.419
    c.strokeStyle = '#66261f'
    c.lineWidth = w * 0.068
    c.beginPath()
    c.arc(x, y, radius, 0, 2 * Math.PI)
    c.stroke()
    c.beginPath()
    c.moveTo(x - radius * 0.706, y - radius * 0.706)
    c.lineTo(x + radius * 0.706, y + radius * 0.706)
    c.stroke()
    box(w * 0.446, y - w * 0.135, w * 0.124, w * 0.302, dark)
    oval(w * 0.507, y - w * 0.223, w * 0.073, w * 0.069, dark)
    box(w * 0.241, y + w * 0.042, w * 0.502, w * 0.054, dark)
    box(w * 0.339, y + w * 0.054, w * 0.077, w * 0.179, dark)
    box(w * 0.587, y + w * 0.054, w * 0.075, w * 0.179, dark)
    for (const [j, s] of ['KEEP', 'OFF', 'DIVIDER'].entries())
      text(s, x, (0.537 + j * 0.135) * h, 0.124 * h, '#5b2620', w * 0.837, '900')
    for (let i = 0; i < 77; i++) box(r() * w, r() * h, r() * 7 + 0.2, 0.9, 'rgba(133,126,111,.58)')
    return
  }
  if (key === 'shopGhost') {
    box(0, 0, w, h, '#89836e')
    text(
      'SEAPORT    ELECTRIC',
      w * 0.524,
      h * 0.578,
      h * 0.575,
      '#373835',
      w * 0.893,
      'bold italic',
      'Georgia,serif',
    )
    for (let j = 0; j < 170; j++) {
      const x = r() * w
      box(x, 0, 1 + r() * 8, h * (0.3 + 0.71 * r()), 'rgba(112,103,90,.39)')
    }
    for (let j = 0; j < 11; j++) {
      const x = w * (0.064 + 0.085 * j)
      for (const y of [h * 0.292, h * 0.756]) {
        oval(x, y, 2, 1.8, '#392b22')
        box(x - 1, y, 0.8 + r(), h * r() * 0.47, 'rgba(91,47,22,.73)')
      }
    }
    return
  }
  if (key.startsWith('kiosk')) {
    const i = Number(key.slice(5))
    const [s, bg, col] = marquees[i]
    box(0, 0, w, h, bg)
    if (i % 4) for (const y of [4, h - 6]) box(4, y, w - 8, 1.4, col)
    const face = i % 3 === 1 ? 'Georgia,serif' : 'Arial'
    text(s, w * 0.5, h * 0.547, h * 0.58, col, w * 0.89, i === 6 || i === 11 ? 'bold italic' : 'bold', face)
    return
  }
  if (key === 'closedMarket') {
    box(0, 0, w, h, paper)
    box(5, 5, w - 10, h * 0.346, wine)
    text('NOTICE', w / 2, 30, 34, paper)
    text('LEASE  TERMINATED', w / 2, 63, 16)
    text('JUL  18  1994', w / 2, 91, 22, dark, w * 0.87, 'bold', 'Courier')
    text('TIDELINE   •   MANAGEMENT', w / 2, 115, 9)
    return
  }
  if (key === 'fireBreak') {
    box(0, 0, w, h, paper)
    box(3, 3, w - 6, 32, wine)
    text('CAUTION', w / 2, 20, 21, paper)
    oval(w / 2, 62, 17, 17, wine)
    oval(w / 2, 62, 14, 14, paper)
    c.save()
    c.translate(w / 2, 62)
    c.rotate(-0.881)
    box(-17, -2, 34, 4, wine)
    c.restore()
    text('NO CARTS', w / 2, 94, 17, wine)
    text('HOLD HANDRAIL', w / 2, 116, 12)
    return
  }
  if (key === 'fizz') {
    box(0, 0, w, h, wine)
    text('Ice Cold', w * 0.286, h * 0.57, h * 0.778, '#efdbac', w * 0.476, 'bold italic', 'Georgia,serif')
    text('DRINKS', w * 0.752, h * 0.589, h * 0.674, paper, w * 0.397, '900')
    return
  }
  if (key === 'exactChange') {
    box(0, 0, w, h, paper)
    box(3, 3, w - 6, h * 0.37, wine)
    text('60¢', w * 0.5, h * 0.228, 36, paper, w * 0.89)
    for (const [i, s] of ['USE', 'EXACT', 'CHANGE'].entries())
      text(s, w * 0.5, h * 0.522 + 21 * i, 17, dark, w * 0.832)
    return
  }
  if (key === 'cans') {
    box(0, 0, w, h, '#86231a')
    c.save()
    c.translate(22, 86)
    c.rotate(-0.141)
    for (let i = 0; i < 97; i++)
      oval(240 * r(), r() * 132 - 61, 1 + r() * 4, 1 + r() * 3, 'rgba(241,192,128,.297)')
    box(-52, 11, 329, 17, paper)
    box(-52, 31, 329, 2, paper)
    text('High Tide', 112, -16, 61, '#ecd4a4', 232, 'bold italic', 'Georgia,serif')
    text('T R A D I T I O N A L     C O L A', 112, 21, 11, wine, 218, '900')
    c.restore()
    text('S E R V E    I C E    C O L D', w * 0.5, h * 0.893, 14, paper, w * 0.7)
    return
  }
  if (key === 'whitecapCard') {
    box(0, 0, w, h, '#314f66')
    for (let i = 0; i < 5; i++) box(0.055 * w, 0.04 * h + i * 4, 0.89 * w, i === 0 ? 2 : 0.8, '#98adac')
    text('SUMMER', w * 0.5, h * 0.242, h * 0.097, paper, w * 0.791, 'normal', 'Georgia,serif')
    text('up to', w * 0.5, h * 0.332, h * 0.058, paper, w * 0.84, 'italic', 'Georgia,serif')
    text('40%', w * 0.5, h * 0.511, h * 0.26, '#f0e1be', w * 0.932, 'bold', 'Georgia,serif')
    text('O F F', w * 0.5, h * 0.69, h * 0.087, paper, w * 0.8, 'bold')
    box(w * 0.056, h * 0.78, 0.888 * w, 0.9, '#afab8c')
    text('WHITECAP  &  CO.', w * 0.5, h * 0.841, h * 0.062, paper, w * 0.8, 'bold', 'Georgia,serif')
    text('SELECT STYLES ONLY', w * 0.5, h * 0.929, h * 0.035, paper, w * 0.82, 'bold')
    return
  }
  if (key === 'whitecap' || key === 'rise' || key === 'anchor') {
    box(0, 0, w, h, key === 'whitecap' ? '#303f42' : '#141a1a')
    const s =
      key === 'rise'
        ? '←    W H I T E C A P    &   CO.'
        : key === 'anchor'
          ? 'L E V E L     1     /     D E P A R T M E N T    S T O R E'
          : 'W H I T E C A P    &    C O.'
    text(
      s,
      w * 0.5,
      h * 0.544,
      h * 0.595,
      key === 'anchor' ? '#e3d3a1' : '#eee1bb',
      w * 0.872,
      'bold',
      key === 'whitecap' ? 'Georgia,serif' : 'Arial',
    )
    return
  }
  c.save()
  c.scale(w / 412, h / 322)
  box(0, 0, 412, 322, paper)
  if (key === 'marketMobile') {
    // The first retail campaign for a brick telephone. Handset shell,
    // angled key surfaces, LCD recess, antenna and cabling are vector ink.
    text('TAKE  THE  CALL.', 206, 39, 43, wine, 372, '900')
    text('WHENEVER.  WHEREVER.', 256, 75, 16, dark, 263, 'bold')
    text('THE NEW', 311, 114, 12, green)
    text('PC 800', 307, 140, 33, green, 174, 'bold italic')
    text('PERSONAL CELLULAR', 308, 164, 12, dark, 166)
    text('From', 266, 202, 13, wine)
    text('$39', 314, 219, 52, wine, 149)
    text('A  MONTH', 317, 254, 12, wine)
    const shadow = c.createRadialGradient(147, 255, 1, 147, 255, 116)
    shadow.addColorStop(0, 'rgba(0,0,0,.7)')
    shadow.addColorStop(1, 'rgba(0,0,0,0)')
    oval(147, 254, 131, 27, shadow)
    for (const [x, y, scale, angle] of [
      [154, 117, 0.726, 0.27],
      [69, 123, 0.91, -0.165],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.scale(scale, scale)
      box(12, -63, 6, 81, '#191a19')
      box(13, -63, 1, 78, '#77736a')
      box(9, -13, 12, 24, '#333533')
      c.fillStyle = '#383936'
      c.fill(new Path2D('M-4 -9 L43 -9 L68 1 L68 165 L41 174 L-8 165 Z'))
      c.fillStyle = '#585654'
      c.fill(new Path2D('M43 -9 L68 1 L68 165 L43 162 Z'))
      const lacquer = c.createLinearGradient(0, 0, 62, 0)
      lacquer.addColorStop(0, '#0e1112')
      lacquer.addColorStop(0.55, '#303134')
      lacquer.addColorStop(0.91, '#161819')
      lacquer.addColorStop(1, '#484842')
      c.fillStyle = lacquer
      c.beginPath()
      c.roundRect(-8, -8, 62, 177, 6)
      c.fill()
      for (let i = 0; i < 5; i++) box(5, 2 + i * 4, 34, 2, '#080808')
      box(1, 29, 44, 17, '#090e0a')
      box(2, 30, 42, 14, '#7b8b74')
      text('05  22', 22, 38, 10, dark, 40, 'bold', 'Courier')
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) {
          const a = 11 + j * 13,
            b = 58 + 14 * i
          oval(a, b + 1, 5, 4, '#080909')
          oval(a, b, 5, 3, i === 0 ? (j === 0 ? '#789751' : '#a44331') : '#cec6ad')
          box(a - 2, b + 1, 4, 1, dark)
        }
      for (let j = 0; j < 4; j++) box(5, 139 + j * 4, 35, 2, '#090909')
      c.restore()
    }
    box(0, 277, 412, 45, wine)
    text('HARBOR   CELLULAR', 152, 302, 24, paper, 272)
    text('SUITE  04', 346, 297, 15, paper)
    text('TIDELINE   MALL', 347, 311, 9, paper)
  } else if (key === 'marketShoes') {
    text('The Alderman', 206, 44, 46, wine, 364, 'bold italic', 'Georgia,serif')
    text('H A N D S E W N    •    S I N C E   1 9 4 1', 205, 83, 14)
    for (const [x, y, angle] of [
      [98, 158, -0.175],
      [54, 217, 0.06],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      oval(134, 18, 141, 19, 'rgba(32,22,12,.3)')
      const body = new Path2D(
        'M3 8 Q-4 -3 8 -61 Q44 -44 74 -57 L103 -67 Q157 -15 229 -20 Q279 -19 283 4 Q269 21 152 18 L97 5 L6 15 Z',
      )
      const g = c.createLinearGradient(0, -67, 0, 18)
      for (const [i, c] of ['#463529', '#100f11', '#3a302c', '#171618', '#111111'].entries())
        g.addColorStop(i / 4, c)
      c.fillStyle = g
      c.fill(body)
      c.strokeStyle = '#716054'
      c.lineWidth = 2
      c.stroke(body)
      oval(44, -53, 36, 8, '#241809')
      c.strokeStyle = '#95816a'
      for (let i = 0; i < 5; i++) {
        c.beginPath()
        c.moveTo(90 + i * 9, -47 + i * 6)
        c.lineTo(116 + i * 9, -51 + i * 6)
        c.stroke()
      }
      c.restore()
    }
    text('SANDALWOOD   /   THE LOWER CONCOURSE', 206, 279, 16, green)
    text('LEATHER  SOLES     •     REPAIRS  ON  THE  PREMISES', 206, 301, 9, green)
  } else {
    box(0, 0, 412, 322, '#d49c32')
    box(0, 204, 412, 118, '#833021')
    text('36', 89, 96, 127, wine, 164, '900')
    text('EXPOSURES', 289, 69, 30, dark, 201)
    text('ONE  HOUR', 283, 113, 26, dark)
    c.save()
    c.translate(138, 180)
    c.rotate(-0.224)
    box(8, -22, 194, 62, '#5a3927')
    for (let i = 0; i < 5; i++) box(28 + i * 38, -13, 32, 44, '#312a26')
    for (let i = 0; i < 20; i++) for (const y of [-21, 33]) box(12 + i * 9, y, 6, 5, paper)
    box(-50, -58, 96, 101, dark)
    box(-49, -48, 94, 80, paper)
    oval(-2, -58, 48, 12, '#41423c')
    oval(-2, -62, 17, 6, dark)
    text('400', 0, -10, 36, wine)
    c.restore()
    text('MORSE    /    PHOTO', 206, 267, 32, paper)
    text('SAME   DAY   PRINTS      •      NORTH  COURT', 206, 300, 14, paper)
  }
  // Foxing accumulates behind the aluminium trim and along the bottom.
  for (let i = 0; i < 864; i++) box(r() * 412, 322 - 322 * r() ** 4, r() * 3, r() * 7, 'rgba(102,57,14,.182)')
  const age = c.createLinearGradient(0, 0, 0, 322)
  age.addColorStop(0, 'rgba(78,49,14,.25)')
  age.addColorStop(0.2, 'rgba(100,77,34,0)')
  age.addColorStop(0.86, 'rgba(81,53,19,.064)')
  age.addColorStop(1, 'rgba(56,32,14,.4)')
  c.fillStyle = age
  c.fillRect(0, 0, 412, 322)
  c.restore()
}
