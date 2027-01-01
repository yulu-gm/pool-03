import { random, TAU } from '../../../galleria/kit.ts'
import { lithograph } from '../../../galleria/posters.ts'

const ink = '#1d2022',
  cream = '#ece1c7',
  bone = '#cfc3ab',
  gold = '#dbab57',
  garnet = '#922d2a',
  sea = '#184847',
  lake = '#5e9995'
const mono = 'Courier New, monospace',
  book = 'Georgia, serif',
  impact = 'Impact, Arial Black, sans-serif',
  sans = 'Arial, sans-serif'
type Brush = string | CanvasGradient
type Drawing = ReturnType<typeof press>

// Stock and ink are composited once in the shared atlas, with every measurement in plate pixels.
function press(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const rand = random(3725 + seed * 163)
  function box(x: number, y: number, width: number, height: number, col: Brush) {
    c.fillStyle = col
    c.fillRect(x, y, width, height)
  }
  function paper(a: string, b?: string) {
    if (!b) return box(0, 0, w, h, a)
    const grad = c.createLinearGradient(w * 0.44, 0, w * 0.61, h)
    grad.addColorStop(0, a)
    grad.addColorStop(1, b)
    box(0, 0, w, h, grad)
  }
  function ring(x: number, y: number, r: number, col: Brush, b = r) {
    c.beginPath()
    c.ellipse(x, y, r, b, 0, 0, TAU)
    c.fillStyle = col
    c.fill()
  }
  function poly(col: string, ...xy: number[]) {
    c.beginPath()
    c.moveTo(xy[0], xy[1])
    for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
    c.closePath()
    c.fillStyle = col
    c.fill()
  }
  function text(
    content: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    limit = w * 0.92,
    family = sans,
    style = 'bold'
  ) {
    c.font = style + ' ' + size + 'px ' + family
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(content, x, y, limit)
  }
  function frame(col: string, d = 3, t = 1) {
    c.strokeStyle = col
    c.lineWidth = t
    c.strokeRect(d, d, w - d * 2, h - d * 2)
  }
  function bars(x: number, y: number, width: number, height: number, col = ink) {
    for (let q = x; q < x + width - 2; q += 1 + Math.round(rand())) box(q, y, rand() > 0.68 ? 2 : 1, height, col)
  }
  function grain(density: number) {
    const n = w * h * density
    for (let j = 0; j < n; j++) {
      box(rand() * w, rand() * h, 1.4, 0.9, j % 2 ? '#fff4ce21' : '#21101228')
    }
  }
  function model(maker: string, serial: string) {
    paper(ink, '#34393a')
    frame(bone, 2)
    text(maker, w * 0.36, h * 0.51, h * 0.56, cream, w * 0.61, sans, 'bold italic')
    text(serial, w * 0.82, h * 0.52, h * 0.36, gold, w * 0.25, mono)
  }
  return { c, w, h, rand, box, paper, poly, ring, text, frame, bars, grain, model }
}

// Three silver-gelatin frames show the freight gate moving, followed by the detail
// of the two wheels holding the pressure plate down (the original v7h "prints" clue).
function contact(d: Drawing, strip: boolean) {
  const { c, box, paper, poly, ring, text, bars, grain } = d
  paper('#efe6d0', '#cabca8')
  if (strip) {
    box(16, 66, 672, 210, '#211f1b')
    for (let j = 0; j < 32; j++) for (const y of [71, 257]) box(23 + j * 21, y, 11, 13, cream)
    text('ONE HOUR PHOTO', 149, 31, 29, sea, 254, impact)
    text('B & W    /    CONTACT   135-24', 429, 32, 19, ink, 282, mono)
    bars(594, 13, 82, 32)
    box(15, 51, 672, 2, ink)
    text('041   D. MERCER     17 JUL 98', 216, 320, 24, ink, 395, mono)
    c.save()
    c.translate(553, 318)
    c.rotate(-0.077)
    c.strokeStyle = garnet
    c.lineWidth = 3
    c.strokeRect(-106, -27, 215, 54)
    text('PRINTED  16 JUL 98', 0, 1, 21, garnet, 198, mono)
    c.restore()
  }
  for (let i = strip ? 0 : 2; i < 3; i++) {
    c.save()
    if (strip) {
      const x = 29 + i * 219
      text(16 + i + ' A     •     P  400      ▶', x + 101, 246, 11, gold, 188, mono)
      c.translate(x, 91)
    } else {
      c.translate(5, 6)
      c.scale(0.9, 0.912)
    }
    c.beginPath()
    c.rect(0, 0, 205, 145)
    c.clip()
    box(0, 0, 205, 145, '#373636')
    if (i < 2) {
      poly('#dad6c9', 0, 0, 205, 0, 175, 18, 25, 18)
      poly('#8e8b81', 0, 145, 205, 145, 171, 106, 32, 106)
      for (let q = 0; q < 6; q++) box(43 + q * 22, 33, 3, 79, '#141516')
      box(32, 20, 142, 87, '#171a1b')
      for (const y of [31, 42, 48]) box(86, y, 34, 2, '#bcbcb7')
      for (let j = 0; j < 6; j++) {
        const x = 28 + j * 31
        poly('#4a4a46', x, 106, x + 1, 106, 2 * x - 101, 145, 2 * x - 104, 145)
      }
      for (const y of [108, 112, 120, 134]) box(0, y, 205, 1, '#59574e')
      for (const x of [24, 168]) {
        box(x, 19, 12, 91, '#151617')
        box(x, 19, 4, 91, '#d3cfc0')
        box(x - 4, 94, 18, 15, '#454440')
      }
      box(22, 10, 161, 16, '#434441')
      box(23, 10, 159, 2, '#f4f0e5')
      for (let j = 0; j < (i ? 5 : 15); j++) {
        box(36, 26 + j * 5, 132, 5, '#817f79')
        box(36, 26 + j * 5, 132, 1.3, '#c5c5bd')
        box(36, 30 + j * 5, 132, 1.2, '#28292a')
      }
      box(36, i ? 50 : 99, 132, 5, '#191a1a')
      poly('#c7bda3', 74, 114, 135, 114, 154, 128, 54, 128)
      poly('#45433c', 54, 128, 154, 128, 152, 131, 56, 131)
      if (i) {
        box(69, 65, 68, 32, '#76756f')
        box(69, 65, 32, 32, '#aaa699')
        box(65, 97, 74, 6, '#4e4d47')
        for (const x of [77, 127]) {
          box(x - 3, 103, 6, 7, '#aba9a2')
          ring(x, 111, 7, '#151718')
          ring(x, 111, 2, '#c2c1ba')
        }
      }
    } else {
      poly('#b4b1a9', 0, 55, 205, 70, 205, 145, 0, 145)
      poly('#595851', 0, 95, 91, 63, 200, 71, 205, 140, 0, 114)
      poly('#d0c8b4', 0, 91, 86, 59, 196, 67, 205, 130, 0, 108)
      poly('#8a8779', 0, 93, 87, 62, 193, 69, 203, 126, 0, 106)
      poly('#22221e', 0, 0, 205, 0, 205, 24, 0, 9)
      for (const [x, y] of [
        [43, 68],
        [144, 81],
      ]) {
        ring(x + 3, y + 18, 38, '#262723bb', 6)
        box(x - 12, 4, 25, 29, '#57564e')
        box(x - 18, y - 42, 36, 9, '#161614')
        ring(x + 6, y, 22, '#2b2b2a', 25)
        ring(x - 4, y, 21, '#161717', 24)
        ring(x - 4, y, 13, '#737169', 15)
        poly('#c6c4be', x - 19, y - 34, x + 7, y - 34, x + 4, y + 3, x - 9, y + 6)
        ring(x - 3, y, 5, '#3b3a37')
      }
      for (const [x, y] of [
        [9, 98],
        [186, 115],
        [179, 75],
      ])
        ring(x, y, 4, '#333432', 2)
    }
    const lens = c.createRadialGradient(102, 72, 32, 102, 72, 133)
    lens.addColorStop(0, '#e0e1d707')
    lens.addColorStop(1, '#0d0f10ae')
    box(0, 0, 205, 145, lens)
    c.restore()
  }
  grain(0.053)
}

function photo(d: Drawing, key: string, i: number) {
  const { paper, box, text, ring, model, frame } = d
  switch (key) {
    case 'contact':
    case 'proof':
      return contact(d, key === 'contact')
    case 'processor':
      return model('QUICKLAB', 'C-41')
    case 'enlarger':
      return model('WESTON OPTICAL', 'F-35')
    case 'darkroom':
      paper('#eddfc7', '#ccbf9e')
      frame(garnet, 4, 4)
      box(9, 9, 366, 74, garnet)
      text('DARKROOM', 192, 49, 62, cream, 338, impact)
      text('DO  NOT  ENTER  WHEN  LIT', 192, 108, 25, ink, 334)
      return
    case 'photo':
      paper(sea, '#173231')
      frame(gold, 5, 2)
      ring(68, 64, 45, cream)
      ring(68, 64, 38, garnet)
      ring(68, 64, 32, cream)
      ring(68, 64, 24, ink)
      ring(76, 53, 6, '#eee')
      text('ONE HOUR PHOTO', 308, 53, 47, cream, 348, impact)
      text('FILM   •   PROCESSING   •   REPRINTS', 307, 95, 18, gold, 344)
      return
    case 'pickup':
      if (i < 0) {
        paper('#f4e5c3', '#cebda5')
        text('P H O T O      P I C K – U P', 256, 36, 38, sea)
        box(0, 59, 512, 7, garnet)
      } else {
        paper(cream)
        text(String(125 - i * 5) + ' – ' + String(129 - i * 5), 52, 13, 18, ink, 92, mono)
      }
      return
  }
}

const games = [
  ['FIRE CIRCUIT', '#4c1e25', '#ec522b', '#ffc650'],
  ['REEF RIDER', '#102e4b', '#18999e', '#87ffde'],
  ['NIGHT ORBIT', '#251b45', '#9e4fce', '#ffac75'],
]
function arcade(d: Drawing, key: string, i: number) {
  const { c, w, h, rand, paper, box, ring, text, poly, frame } = d
  const [name, blue, tint, glow] = games[i]
  paper(blue, tint)
  if (key === 'deck') {
    box(0, 13, 224, 46, blue)
    for (const x of [31, 141]) {
      ring(x, 38, 18, tint)
      ring(x, 38, 16, ink)
      text(x === 31 ? '1P' : '2P', x, 10, 12, cream, 20, impact)
      for (let j = 0; j < 3; j++) {
        ring(x + 26 + j * 21, 38, 11, tint)
        text('ABC'[j], x + 26 + j * 21, 54, 10, cream, 15)
      }
    }
    return
  }
  const side = key === 'cab',
    game = key === 'game'
  if (game || side) {
    c.save()
    c.scale(w / 256, h / 192)
    ring(191, 74, 38, glow)
    for (let j = 0; j < 8; j++) box(150, 78 + j * 5, 82, 1 + j * 0.39, tint)
    for (let j = 0; j < 68; j++) box(Math.floor(rand() * 256), Math.floor(rand() * 108), 2, 1, cream)
    if (i === 0) {
      for (let j = 0; j < 42; j++) {
        const x = j * 7 - 9,
          y = 106 - Math.floor(rand() * 38)
        box(x, y, 8, 109 - y, blue)
        for (let u = y + 5; u < 102; u += 4) if (rand() > 0.46) box(x + 1, u, 3, 2, glow)
      }
      box(0, 104, 256, 88, blue)
      poly(ink, 110, 104, 145, 104, 269, 192, -17, 192)
      for (const x of [0, 254])
        poly(cream, x, 192, x + 5, 192, 134 + (x - 127) * 0.14, 104, 132 + (x - 127) * 0.14, 104)
      for (const y of [109, 116, 129, 151]) box(126, y, 5, (y - 102) * 0.42, glow)
      poly(tint, 72, 168, 72, 146, 87, 140, 102, 126, 158, 126, 171, 140, 185, 146, 185, 168)
      poly('#573738', 92, 140, 105, 129, 154, 129, 165, 140)
      for (const x of [78, 151]) {
        box(x, 148, 28, 8, glow)
        box(x + 4, 168, 19, 7, ink)
      }
      box(118, 155, 21, 9, cream)
    } else if (i === 1) {
      box(0, 95, 256, 97, blue)
      for (let j = 0; j < 105; j++)
        box(rand() * 256, 98 + rand() * 94, 4 + rand() * 23, 2, rand() > 0.77 ? glow : tint)
      for (let j = 0; j < 9; j++) ring(33 + j * 11, 95 + j * 4, 36 - j * 3, tint)
      ring(28, 124, 53, glow)
      ring(54, 137, 54, blue)
      poly('#ef8959', 82, 130, 180, 133, 207, 122, 180, 140, 122, 142)
      poly(cream, 122, 130, 144, 90, 174, 108, 154, 110, 144, 131)
      poly(tint, 140, 99, 119, 96, 110, 114, 94, 117, 108, 91, 147, 85)
      ring(153, 82, 9, glow)
    } else {
      ring(188, 74, 26, blue)
      for (let j = 0; j < 50; j++) box(rand() * 254, 105 + rand() * 85, 1 + rand() * 2, 2, cream)
      for (const x of [42, 103, 164, 225]) {
        poly(tint, x - 15, 102, x, 84, x + 15, 102, x + 7, 110, x, 99, x - 8, 110)
        box(x - 4, 101, 8, 6, glow)
      }
      poly(cream, 90, 169, 129, 124, 166, 169, 140, 159, 129, 168, 117, 159)
      poly(tint, 129, 132, 138, 157, 121, 157)
      box(126, 168, 6, 13, glow)
      box(124, 87, 4, 17, cream)
    }
    c.restore()
  } else {
    for (let j = 0; j < 8; j++)
      poly(j % 2 ? glow : tint, -31 + j * 14, 92, 31 + j * 14, 0, 38 + j * 14, 0, -24 + j * 14, 92)
    for (let j = 0; j < 6; j++) box(0, 25 + j * 7, w, 3, blue)
  }
  const y = game ? 49 : side ? 42 : 46,
    size = game ? 31 : side ? 36 : 54
  c.save()
  c.translate(w / 2, y)
  c.transform(1, -0.04, -0.19, 1, 0, 0)
  for (const [off, col] of [blue, ink, tint, cream].entries())
    text(name, 3 - off, (3 - off) * 2, size, col, w * 0.85, impact)
  c.restore()
  if (game) {
    text('1UP 000000       HI  057590', 128, 11, 12, cream, 236, mono)
    text('INSERT COIN', 128, 115, 14, cream, 184, mono)
    text('CREDIT  00', 210, 182, 10, cream, 82, mono)
    for (let j = 0; j < 192; j += 3) box(0, j, 256, 1, '#13121a60')
  } else frame(ink, 2, 4)
}

function television(d: Drawing, id: number) {
  const { paper, box, ring, text, rand } = d
  paper('#102326', '#303435')
  if (id === 1) {
    const bars = ['#d8dcda', '#c3bb54', '#72d8cf', '#74b374', '#b6579a', '#cb4844', '#344386']
    for (const [j, col] of bars.entries()) {
      box(j * 37, 0, 37, 129, col)
      box(j * 37, 129, 37, 16, j % 2 ? '#1a1a1c' : bars[6 - j])
    }
    for (const [j, col] of ['#183248', '#eee', '#452748', '#141415', '#454545'].entries())
      box(j * 47, 145, 47, 47, col)
  } else if (id === 0) {
    for (let j = 0; j < 15; j++) box(1 + j * 18, 0, 1, 192, lake)
    for (let j = 0; j < 11; j++) box(0, 6 + j * 18, 256, 1, lake)
    ring(127, 96, 82, cream)
    ring(127, 96, 79, ink)
    for (let j = 0; j < 7; j++) {
      const l = 255 - 34 * j
      box(61 + 19 * j, 84, 19, 25, 'rgb(' + l + ',' + l + ',' + l + ')')
    }
    box(126, 19, 2, 62, cream)
    box(126, 112, 2, 61, cream)
    text('NORTHSTAR', 127, 57, 18, cream, 144, mono)
    text('CH  03', 127, 132, 18, cream, 108, mono)
  } else {
    paper('#213669', '#2e4d88')
    text('VIDEO 2', 56, 32, 18, '#acef90', 92, mono)
    for (let j = 0; j < 550; j++)
      box(rand() * 254, 117 + rand() * 18, rand() * 29, 1, rand() > 0.5 ? '#081e3657' : '#aeccc243')
  }
  for (let j = 0; j < 192; j += 3) box(0, j, 256, 1, '#140b143d')
}

const titles = [
  'WESTERN LANDS',
  'SHIPPING NEWS',
  'RIVERS OF OREGON',
  'SALT & SEA',
  'THE BOATYARD',
  'RED TIDE',
  'NORTH WALL',
  'PORT LIGHT',
  'THE OLD ROAD',
  'HIGH WATER',
  'WINTER STORMS',
  'WILD PEARS',
  'COVERED BRIDGES',
  'TIDAL POOLS',
  'PAINTING AT NIGHT',
  'SOUTH FORK',
  'VOLUME III',
  'BIRDS OF PREY',
]
const bindings = ['#75392b', '#966039', '#41655e', '#c7b797', '#625b55', '#893b29', '#666041', '#375775']

function books(d: Drawing, key: string, i: number) {
  const { c, paper, box, ring, text, poly, frame, grain, rand } = d
  const tint = bindings[i % 8]
  if (key === 'section') {
    paper(sea)
    frame(gold, 3)
    text(
      ['FICTION', 'TRAVEL', 'HISTORY', 'REFERENCE', 'BESTSELLERS', 'ART & DESIGN'][i],
      96,
      27,
      23,
      cream,
      164,
      book
    )
  } else if (key === 'spine') {
    const bright = i % 8 === 3 && i % 3 !== 0 ? ink : cream
    paper(tint)
    box(0, 0, 3, 176, '#0a0a0a44')
    box(27, 0, 1, 176, '#ffffee45')
    const trim = i % 8 === 3 ? garnet : gold
    for (const y of [4, 8, 146, 168]) box(4, y, 24, 1, trim)
    if (i % 3 === 0) box(4, 11, 24, 133, ink)
    text('S', 16, 158, 16, trim, 19, book)
    c.save()
    c.translate(16, 78)
    c.rotate(Math.PI / 2)
    text(titles[i], 0, 0, 15, bright, 124, i % 3 === 0 ? sans : book)
    c.restore()
  } else {
    const sky = ['#7e8b98', '#d1b174', '#bbd7c7', '#c6af8e', '#889498', '#e4ae7a', '#a0aca5', '#d7ccad'][i]
    const type = i % 2 === 0 ? cream : ink
    paper(sky, tint)
    ring(i % 2 ? 43 : 103, 78, 19, cream)
    const ridge = (height: number, color: string) => {
      const pts = [0, 192]
      for (let j = 0; j <= 19; j++) pts.push(j * 8, height - rand() * 18 - 18 * Math.sin(j * 0.37 + i))
      poly(color, ...pts, 146, 194)
    }
    ridge(117, sea)
    ridge(126, tint)
    box(0, 119, 144, 80, i % 2 ? lake : sea)
    for (let j = 0; j < 40; j++) box(rand() * 142, 120 + rand() * 39, rand() * 32, 1, '#efe2c279')
    if (i % 2) {
      poly(cream, 46, 133, 76, 91, 76, 131, 79, 131, 79, 100, 99, 131)
      poly(ink, 41, 138, 103, 136, 91, 144, 48, 145)
    } else {
      for (let j = 0; j < 9; j++) {
        const x = 142 - j * 9,
          b = 106 + rand() * 59
        poly(ink, x - 11, b, x, b - 49 + rand() * 13, x + 11, b)
        box(x - 2, b, 4, 11, ink)
      }
    }
    box(0, 0, 144, 54, i % 2 ? cream : tint)
    box(0, 158, 144, 38, ink)
    for (const [n, line] of titles[i].split(' ').entries()) {
      const lines = titles[i].split(' ').length
      text(line, 72, 6 + ((n + 0.5) * 44) / lines, Math.min(22, 49 / lines), type, 122, i % 2 ? sans : book)
    }
    text(
      ['A. KELLOGG', 'N. SHORT', 'L. MILLER', 'JACOB WEST', 'ANN GROVE', 'LOIS MARSH', 'J. LAND', 'CLAIRE LEE'][
        i
      ],
      72,
      177,
      14,
      cream,
      126,
      book
    )
    frame(gold, 4)
    grain(0.026)
  }
}

function docket(d: Drawing, i: number) {
  const { c, w, h, paper, box, ring, text, bars, rand } = d
  paper('#f1eadb', '#d0c4ac')
  const main = i >= 0
  c.save()
  c.scale(w / 224, h / 368)
  text('TIDELINE   GALLERIA', 112, 24, 18, ink, 158, book)
  box(11, 40, 202, 30, sea)
  text(main ? ['DELIVERY  LOG', 'NIGHT  DISPATCH', 'STOCK  TRANSFER'][i] : 'INVENTORY', 112, 56, 19, cream, 185)
  text('FORM  3' + String(i + 4) + ' •  JUL 18 1994', 111, 83, 12, ink, 187, mono)
  for (const x of [11, 53, 163, 213]) box(x, 100, 1, 187, ink)
  const stops = [
    'WEST',
    'FREIGHT',
    'STORES',
    'RECORDS',
    'CLOCKS',
    'MARKET',
    'PHOTO',
    'COURIER',
    'OFFICE',
    'WHITE',
  ]
  for (let j = 0; j <= 11; j++) {
    const y = 100 + j * 17
    box(11, y, 202, 1, ink)
    if (j === 11) break
    const n = stops[(j + i + 10) % 10]
    text(j ? String(7 + j + 3 * i) : 'LOT', 32, y + 9, 11, ink, 38, mono)
    text(j ? n : 'DESTINATION', 108, y + 9, 12, ink, 99, mono)
    text(j ? (j > 9 ? '' : String(Math.ceil(rand() * 9))) : 'QTY', 188, y + 9, 11, ink, 46, mono)
  }
  c.save()
  c.translate(139, 273)
  c.rotate(-0.18)
  c.strokeStyle = garnet
  c.lineWidth = 2
  c.strokeRect(-55, -15, 110, 30)
  text(i === 1 ? 'RETURN' : 'RECEIVED', 0, 1, 21, garnet, 104, mono)
  c.restore()
  bars(18, 312, 92, 26)
  text('AP – 0' + (i + 2) + ' / OR', 161, 326, 14, ink, 98, mono)
  text('WAREHOUSE COPY   •   RETAIN FOR 30 DAYS', 111, 351, 9, ink, 194, mono)
  if (main) for (const x of [18, 206]) ring(x, 23, 4, ink)
  c.restore()
}

function timepiece(d: Drawing, id: number) {
  const { c, ring, box, text } = d
  ring(116, 116, 115.7, cream)
  ring(116, 116, 114, ink)
  ring(116, 116, 112, id ? '#ece0c4' : '#e7e8da')
  for (let j = 0; j < 60; j++) {
    const a = (TAU * j) / 60
    c.save()
    c.translate(116, 116)
    c.rotate(a)
    if (j % 5 === 0) box(-2, -110, 4, 11, id ? garnet : ink)
    else box(-0.6, -110, 1.2, 5, ink)
    c.restore()
    if (j % 5 === 0) {
      const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
      text(
        id ? roman[j / 5] : String(j / 5 || 12),
        116 + Math.sin(a) * 82,
        118 - Math.cos(a) * 82,
        id ? 24 : 28,
        ink,
        38,
        id ? book : sans
      )
    }
  }
  text('A L D E R', 116, 75, 11, ink, 76, book)
  text('QUARTZ', 116, 154, 10, sea)
}

// Folded hydrographic chart on the bookshop's back wall. The same shoals
// carry the sounding lines, stipple and depth figures. All geography is fictional.
function harbour(d: Drawing) {
  const { c, w, h, rand, paper, box, ring, poly, text, frame, grain } = d
  paper('#e6d8ae', '#ccbd94')
  c.save()
  c.beginPath()
  c.rect(9, 9, w - 18, h - 18)
  c.clip()
  box(9, 9, w - 18, h - 18, '#94b7b6')
  const shore = (x: number) =>
    81 + 31 * Math.sin(x * .033 - 4) + 21 * Math.sin(x * .067) + 8 * Math.sin(x * .13) + 4 * Math.cos(x * .29)
  const coast = Array.from({ length: 260 }, (_, i) => [i * 2, shore(2 * i) + 5 * (rand() - .5)])
  for (const [i, colour] of ['#629497','#a7c5bc','#759f9d','#ccdbc9','#6b7360','#d1bb85','#e3d3a8'].entries()) {
    const edge = coast.flatMap(([x,y])=> [x, y + [34,33,17,16,1,0,-4][i]])
    poly(colour, 0, 0, ...edge, w+5, 0)
  }
  for (let x = 8; x < w; x += 17) {
    for (let y = 13; y < h; y += 16) {
      const u = x + rand()*6, v = y + rand()*8, depth = v-shore(u)
      if (depth < -7) {
        for (let j=0; j<5; j++) ring(u + rand()*9, v+rand()*5, .68, '#766b50aa')
      } else if (depth > 4) text(String(Math.round(depth/3.5)), u, v, 6, '#263832ae', 12, book, 'italic')
    }
  }
  for (let u=29;u<w;u+=63) box(u,0,.7,h,'#21383360')
  for (let v=25;v<h;v+=55) box(0,v,w,.7,'#21383360')
  // Piers project from the town into the inlet.
  for (let i=0;i<6;i++) {
    const x=277+i*5, y=shore(x)
    box(x,y-5,2,11+i*1.6,ink)
    box(x-1,y+5+i*1.6,4,1,ink)
  }
  box(280,59,77,16,'#e4d6ad')
  text('ALDER PORT',319,67,11,ink,73,book)
  box(17,15,155,47,cream)
  box(20,18,149,41,sea)
  box(21,19,147,39,cream)
  text('THE  NARROWS',94,32,17,sea,142,book)
  text('CHANNELS    AND    ANCHORAGES',94,46,7,garnet,128,book)
  c.translate(436,157)
  ring(0,0,30,'#ede2c6d9')
  for (let i=0;i<32;i++) {
    c.rotate(TAU/32)
    box(-.5,-29,1,i%4?2:4,ink)
    if (i%4) continue
    const r = i%8 ? 24 : 14
    poly(ink,-4,0,0,-r,0,0)
    poly(garnet,4,0,0,-r,0,0)
  }
  ring(0,0,2.7,gold)
  c.restore()
  for (const x of [128,256,384]) {
    box(x,0,1,h,'#533d2b55')
    box(x+1,0,1,h,'#fff2cc87')
  }
  frame('#5e5c4e',8)
  frame('#5e5c4e',6)
  grain(.057)
}

function eyeSection(d: Drawing) {
  const { c, paper, box, ring, text, frame, poly, grain }=d
  paper('#f1eddc','#d0cbb6')
  text('THE HUMAN EYE',120,24,20,sea,207,book)
  box(16,42,208,2,sea)
  poly('#8a473b',158,141,215,161,215,178,152,160)
  poly('#dbaf71',157,144,215,164,215,174,151,156)
  ring(119,125,67,'#8a473b')
  ring(119,125,63,'#ca7f52')
  ring(119,125,59,'#5a4136')
  ring(119,125,55,'#bcd0cb')
  ring(64,125,27,'#367781',39)
  ring(63,125,21,'#b5dad8',37)
  for (const t of [-1,1]) {
    poly('#753b31',59,125+t*34,76,125+t*32,79,125+t*39,111,125+t*55,63,125+t*43)
    poly('#12615e',61,125+t*10,67,125+t*11,72,125+t*34,59,125+t*34)
    poly('#a54e35',42,125+t*45,132,125+t*61,164,125+t*49,140,125+t*64,99,125+t*69)
  }
  ring(80,125,12,sea,32)
  ring(80,125,10,'#f7edcd',29)
  c.strokeStyle = garnet
  c.lineWidth = 1.1
  for (const t of [-1,1]) {
    c.beginPath()
    c.moveTo(13,125+t*8)
    c.lineTo(83,125+t*8)
    c.lineTo(175,125)
    c.stroke()
  }
  text('RETINA',200,72,9,ink,42)
  box(182,78,1,19,ink)
  box(176,97,7,1,ink)
  text('LENS',35,187,9,ink,35)
  box(34,174,1,7,ink)
  box(34,174,49,1,ink)
  box(82,151,1,23,ink)
  box(16,209,208,1,ink)
  for (let j=0;j<3;j++){
    const x=48+j*72
    ring(x,242,22,sea)
    ring(x,242,20,'#c3d1c9')
    for(const t of [-1,1]){
      c.beginPath()
      c.moveTo(x-31,242+t*6)
      c.lineTo(x-12,242+t*6)
      c.lineTo(x+20+(j-1)*8,242)
      c.stroke()
    }
    text(['MYOPIA','NORMAL','HYPEROPIA'][j],x,276,9,sea,60)
  }
  frame('#b4a98c',5)
  grain(.04)
}

export function printShop(c: CanvasRenderingContext2D, value: string, w: number, h: number) {
  const [, key, index] = /^shops:([a-z]+)(\d*)$/.exec(value) ?? []
  const i = index ? Number(index) : -1
  const d = press(c, w, h, i)
  const { paper, box, ring, text, bars, frame, model, poly, grain } = d
  switch (key) {
    case 'harbour':
      return harbour(d)
    case 'shell': {
      // Three companion engravings. The same plates are used for postcards.
      paper('#f3e5ca','#d1c19e')
      const colour=[sea,garnet,'#695750'][i]
      frame(colour,6)
      frame('#af8d58',10)
      text('A L D E R   P O R T',80,29,12,colour,131,book)
      c.save()
      c.translate(80,103)
      c.rotate((i-1)*.32)
      if (i===0) {
        const points=[]
        for(let j=0;j<100;j++) {
          const t=j*TAU/100, r=43+14*Math.cos(5*t)
          points.push(r*Math.sin(t),-r*Math.cos(t))
        }
        poly(colour,...points)
        for(let j=0;j<5;j++){
          c.rotate(TAU/5)
          for(let y=12;y<47;y+=4){
            ring(0,-y,1.4,cream)
            for (const s of [-1,1])ring(s*(14-y*.245),-y,.9,'#baa687')
          }
        }
      } else if (i===1) {
        for(let j=0;j<54;j++) {
          const a=j*.124,r=52-j*.768
          ring(Math.cos(a)*r*.58,Math.sin(a)*r*.58,r*.52,j%3===2?cream:colour)
        }
      } else {
        poly(colour,-33,41,0,11,33,41)
        for(let j=0;j<19;j++){
          const a=(j-9)*.109,r=83-j%3*2
          c.save()
          c.translate(0,36)
          c.rotate(a)
          poly(colour,-4,-r,4,-r,0,0)
          ring(0,-r,4,colour)
          box(-.5,-r,1,r*.8,'#c2ab84')
          c.restore()
        }
      }
      c.restore()
      text(['Sea Star','Nautilus','Sea Scallop'][i],80,176,18,colour,124,book,'italic')
      text('THE   COAST    /    PL.  0'+(i+1),80,196,8,ink,118,book)
      grain(.064)
      return
    }
    case 'eye':
      return eyeSection(d)
    case 'dioptres':
      paper('#e9e1cd','#d8caac')
      for (let j=0;j<35;j++) {
        const power=(j-17)/4
        const value=power===0?'PLANO':(power>0?'+':'')+power.toFixed(2)
        text(value,j%7*34+17,Math.floor(j/7)*11+6,9,ink,28,mono)
      }
      return
    case 'score':
      paper('#221e27','#322a35')
      for(let y=45;y<h-4;y+=5)box(2,y,w-4,1,'#675965')
      box(0,0,w,41,'#9b3f33')
      text('PIER  9     /     HIGH  SCORES',124,21,21,cream,225,impact)
      for (const [j,entry] of ['NIGHT ORBIT     LEE    057590','FIRE CIRCUIT    TOM    054160',
        'REEF RIDER      EMS    041810','NIGHT ORBIT     BOB    034040','FIRE CIRCUIT    AMY    021510'].entries()){
        text(entry,124,60+j*25,13,j===0?gold:cream,220,mono)
      }
      frame('#b4a98c',4)
      grain(.04)
      return
    case 'linen':
      paper('#314b59')
      text('W H I T E C A P   &   C O.',156,21,24,cream,292,book)
      return
    case 'stereo':
      paper('#352f2c')
      frame(gold,3)
      text('H I – F I      S T E R E O',160,26,25,cream,292,sans,'bold italic')
      return
    case 'band':
      paper('#273738','#1b2e2b')
      for(let j=0;j<=50;j++)box(11+3.4*j,23,1,j%5?6:10,cream)
      for(let j=0;j<=10;j++)text(String(88+j*2),11+17*j,15,9,cream,15,mono)
      text('FM   •   S T E R E O',93,47,10,'#8bc7a9',138,sans)
      box(114,4,2,35,'#fc7742')
      return
    case 'wrap':
      paper('#48706c','#224847')
      for(let j=0;j<3;j++)for(let a=-1;a<9;a++){
        const x=a*32+(j%2)*16, y=10+j*27
        poly(cream,x-7,y+1,x,y-8,x,y,x+2,y,x+2,y-5,x+7,y+1)
        poly(gold,x-9,y+3,x+9,y+3,x+5,y+6,x-5,y+6)
        box(x-6,y+8,15,1,'#a0cebb')
      }
      grain(.04)
      return
    case 'sleeve':
    case 'poster':
      return lithograph(c, w, h, key === 'sleeve' ? 'record' + i : 'poster' + [4, 2, 5, 9][i], d.rand)
    case 'contact':
    case 'proof':
    case 'enlarger':
    case 'processor':
    case 'darkroom':
    case 'photo':
    case 'pickup':
      return photo(d, key, i)
    case 'section':
    case 'cover':
    case 'spine':
      return books(d, key, i)
    case 'cab':
    case 'arcade':
    case 'deck':
    case 'game':
      return arcade(d, key, i)
    case 'raster':
      return television(d, i)
    case 'clock':
      return timepiece(d, i)
    case 'notice':
    case 'docket':
      return docket(d, i)
    case 'service':
      paper(i === 0 ? '#183949' : i === 1 ? '#693c2c' : sea)
      frame(bone, 3)
      text(
        ['WEST    •    DISTRIBUTION', 'EAST    /    RECEIVING', 'RETURNS   •   EMPTY'][i],
        w / 2,
        h / 2,
        h * 0.55,
        cream
      )
      grain(0.015)
      return
    case 'cutover':
      paper('#f0d8a3', '#c5af80')
      frame(garnet, 5, 2)
      box(8, 10, 176, 29, garnet)
      text('DISCONNECTED', 96, 25, 20, cream, 166, impact)
      text('PAIR 16    /    041', 96, 55, 15, ink, 164, mono)
      text('18 JUL 94    E. DYER', 96, 75, 13, ink, 164, mono)
      grain(0.018)
      return
    case 'terminal':
      paper('#a5a192', '#d7cba8')
      for (let j = 0; j < 16; j++) {
        const y = j * 16
        const pair = i * 16 + j + 1
        if (pair === 16) box(0, y, 64, 16, garnet)
        text(String(pair).padStart(2, '0'), 32, y + 8, 12, pair === 16 ? cream : ink, 30, mono)
        for (const x of [2, 12, 44, 54]) {
          box(x, y + 2, 8, 11, ink)
          box(x + 1, y + 4, 5, 8, '#978764')
          box(x + 1, y + 5, 4, 3, cream)
        }
      }
      return
    case 'meter':
      paper('#ead9b1', '#c0b493')
      frame('#a19986', 3)
      for (let tick = 0; tick <= 30; tick++) {
        const angle = (tick - 15) * 0.056
        c.save()
        c.translate(84, 100)
        c.rotate(angle)
        box(-0.9, -91, 1.8, tick % 5 ? 5 : 11, tick > 25 ? garnet : ink)
        c.restore()
        if (tick % 5 === 0)
          text(String(2 * tick), 84 + 70 * Math.sin(angle), 100 - 70 * Math.cos(angle), 11, ink, 14, mono)
      }
      text('V DC', 84, 65, 17, ink, 58, mono)
      text('LINE  /  3', 84, 84, 10, garnet, 79, mono)
      ring(84, 100, 6, ink)
      grain(0.015)
      return
    case 'gauge':
      paper('#302f2b')
      ring(64, 64, 63, '#e4dabe')
      for (let j = 0; j <= 30; j++) {
        c.save()
        c.translate(64, 64)
        c.rotate((j - 15) * 0.15)
        box(-1, -57, 2, j % 5 ? 5 : 11, j >= 25 ? garnet : ink)
        c.restore()
        if (j % 5 === 0) {
          const a = (j - 15) * 0.15
          text(String(j * 4), 64 + 37 * Math.sin(a), 64 - 37 * Math.cos(a), 10, ink, 17, mono)
        }
      }
      text('PSI', 64, 92, 13, ink, 50, mono)
      poly(ink, 60, 67, 82, 19, 69, 65, 61, 77)
      ring(64, 64, 5, ink)
      return
    case 'weight':
      paper('#22312b')
      text('0.00  LB', 72, 19, 24, '#acd0a6', 134, mono)
      return
    case 'display':
      paper('#162724')
      text('TOTAL   0.00', 72, 19, 20, '#6cd4ae', 134, mono)
      return
    case 'receipt':
      paper('#dfd7c2')
      for (const [j, line] of [
        'TIDELINE',
        'RECEIPT 0056',
        '07/18/94',
        '-----------',
        'SALE   9.95',
        'QTY       1',
        '-----------',
        'CASH  10.00',
        'DUE    0.05',
        'THANK YOU',
      ].entries())
        text(line, 48, j * 11 + 11, 11, ink, 83, mono)
      return
    case 'register':
      return model('CASHMATE', 'DX-3')
    case 'ticket':
      paper(cream)
      ring(32, 7, 3, garnet)
      text('WHITECAP', 32, 21, 12, sea, 60, book)
      text('M     •     36', 32, 34, 10, garnet)
      bars(9, 43, 45, 19)
      text('$29.95', 32, 76, 17, ink, 52, mono)
      return
    case 'groove':
      ring(64, 64, 63, garnet)
      ring(64, 64, 60, gold)
      ring(64, 64, 58, garnet)
      text('B • SIDE', 64, 31, 18, cream, 80, book)
      text('33 ⅓', 30, 65, 11, cream, 36, mono)
      text('B', 96, 65, 22, cream, 32, book)
      text('STEREO', 64, 94, 12, cream)
      text('BS–412', 64, 106, 9, cream)
      return
    case 'ear':
      paper(ink)
      text('PRO', 30, 18, 22, cream, 53)
      return
    case 'turntable':
      return model('SOUNDFLOW', 'TT 33')
    case 'audition':
      paper(cream, '#d6ae75')
      box(0, 0, 118, 96, sea)
      ring(58, 48, 40, ink)
      ring(58, 48, 34, '#534e4f')
      ring(58, 48, 30, ink)
      ring(58, 48, 16, garnet)
      ring(58, 48, 4, cream)
      text('LISTEN HERE', 308, 38, 49, ink, 321, impact)
      text('B • SIDE   RECORDS     /     STEREO', 307, 76, 17, garnet, 320)
      return
    case 'spinning':
      paper('#274644')
      text('NOW  SPINNING',120,28,30,cream,223,impact)
      return
    case 'selection':
      paper(cream, '#c2ad84')
      text('SOUNDINGS   /   VOL. 4',136,19,17,ink,241,mono)
      text('BS–412      •      STEREO      /      33 ⅓',136,39,12,ink,244,mono)
      text('ASK FOR A COPY AT THE COUNTER',136,57,11,garnet,254)
      return
    case 'division':
      paper(['#d7c7a7','#c6b996','#c8b789','#dfcfab'][i%4])
      text('B–SIDE    /   BIN '+String(i+11),73,11,10,ink,134,mono)
      box(6,19,135,1,'#8e7a60')
      text(['IMPORTS','HOLD  12/4','RESTOCK','12  IN.','PROMO','CUT OUT','MONO','LP  33'][i],
        70,31,15,i%3? '#575556' : garnet,126,book,'italic')
      return
    case 'index':
      paper(cream)
      text(['A – D', 'E – H', 'I – L', 'M – P', 'Q – T', 'U – Z'][i], 54, 17, 22, ink, 92, mono)
      return
    case 'vinyl':
      paper([garnet, sea, ink, '#563b50'][i])
      frame(gold)
      text(['NEW RELEASES', 'ROCK  /  POP', 'JAZZ & SOUL', 'CLASSICAL'][i], 128, 25, 26, cream, 229)
      return
    case 'amount':
      paper(cream)
      text(['$46.50', '$59.95', '$85.00'][i], 36, 17, 18, ink, 64, mono)
      return
    case 'care':
      paper(cream, '#d1e8db')
      text('PACIFIC', 36, 15, 13, sea, 65, book)
      text('LENS', 36, 34, 16, ink)
      text('CARE', 36, 51, 16, ink)
      for (let j = 0; j < 4; j++) box(0, 68 + j * 3, 72, 2, lake)
      text('4 FL OZ', 36, 87, 9, ink)
      return
    case 'vision':
      paper('#f6f0dc', '#c5cabb')
      for (const [j, [letters, y, size]] of (
        [
          ['E', 68, 112],
          ['F  P', 159, 77],
          ['T O Z', 222, 55],
          ['L P E D', 270, 39],
          ['P E C F D', 313, 30],
          ['E D F C Z P', 342, 25],
          ['F E L O P Z D', 376, 20],
          ['D E F P O T E C', 400, 15],
        ] as const
      ).entries()) {
        text(letters, 144, y, size, ink, 214, 'Verdana, sans-serif', '900')
        text('20/' + [200, 100, 70, 50, 40, 30, 25, 20][j], 267, y, 10, ink, 32, mono)
      }
      box(28, 292, 226, 4, sea)
      box(28, 358, 226, 4, garnet)
      text('PACIFIC OPTICAL    •    TEST AT 20 FEET', 144, 419, 9, sea, 246)
      return
    case 'gift':
      paper('#ebdbb9')
      frame(gold, 4, 2)
      text('From the', 64, 25, 16, garnet, 104, book, 'italic')
      text('Coast', 64, 47, 28, sea, 104, book, 'italic bold')
      return
    case 'token':
      paper(garnet)
      frame(cream, 3)
      text('25¢', 36, 26, 28, cream)
      text('TOKEN', 36, 48, 12, cream)
      return
    case 'change':
      paper('#edbc58', '#d57a31')
      frame(ink, 4, 3)
      text('TOKEN EXCHANGE', 172, 34, 40, ink, 312, impact)
      text('PIER  9    •    4  TOKENS  FOR  $1', 172, 69, 18, garnet, 294)
      return
    case 'receiver':
      return model('NORTHSTAR', 'CRT 46')
    case 'caution':
      paper(gold)
      frame(ink, 2, 2)
      poly(ink, 8, 52, 25, 11, 42, 52)
      text('!', 25, 39, 22, gold)
      text('DANGER', 82, 22, 16, ink, 70)
      text('HIGH VOLTAGE', 82, 43, 11, ink, 71)
      return
    case 'tvprice':
      paper(cream)
      box(0, 0, 92, 54, garnet)
      text('SALE', 46, 28, 34, cream, 72, impact)
      text(['$589.00', '$719.00', '$625.00'][i], 153, 28, 29, ink, 113, mono)
      return
    case 'cooler':
      return model('GLACIER', '21.0')
    case 'energy':
      paper('#ecce53')
      frame(ink, 2, 2)
      text('ENERGY', 44, 16, 15, ink, 77)
      text('GUIDE', 44, 31, 15, ink, 72)
      box(6, 43, 76, 20, ink)
      text('120 V   /  60 Hz', 44, 53, 9, cream, 73)
      text('$87', 44, 81, 24, ink)
      text('PER YEAR', 44, 98, 10, ink)
      return
    case 'parcel':
      paper('#ede2cb', '#cdc2aa')
      frame(ink, 3, 1)
      text('ALDER PORT  /  OR', 82, 13, 13, ink, 145, mono)
      box(3, 23, 158, 2, ink)
      text(['STORE 01', 'PHOTO 12', 'MARKET B'][i], 82, 43, 26, ink, 146, impact)
      bars(15, 62, 131, 23)
      text('J-041   /   ' + (14193 + i * 37), 82, 96, 11, ink, 132, mono)
      grain(0.019)
      return
    case 'arrows':
      paper('#b58c5d')
      frame(ink, 2, 2)
      for (const x of [38, 90]) {
        poly(ink, x - 21, 33, x, 10, x + 21, 33)
        box(x - 7, 32, 14, 28, ink)
        box(x - 23, 60, 46, 5, ink)
      }
      return
    case 'route':
      paper(cream, '#ccbca1')
      box(0, 0, 224, 33, [sea, garnet, ink][i])
      text('TIDELINE   •   FREIGHT', 112, 17, 17, cream, 206)
      text(['WEST  01', 'MARKET  B', 'SORT  03'][i], 112, 65, 44, ink, 190, impact)
      box(0, 94, 224, 2, ink)
      grain(0.024)
      return
    case 'hazard':
      paper(gold)
      for (let j = -1; j < 6; j++) poly(ink, 22 * j, 0, 22 * j + 11, 0, 22 * j - 7, 32, 22 * j - 18, 32)
      return
    default:
      throw new Error('Unknown shop plate ' + value)
  }
}
