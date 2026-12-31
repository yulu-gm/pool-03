// Lithographs printed in situ. The shapes are normalized to the trim
// rectangle so window, lobby and record-sleeve editions can share plates.
export function lithograph(c: CanvasRenderingContext2D, w: number, h: number, id: string, r: () => number) {
  const cream = '#eadbb9',
    ink = '#16191b',
    sea = '#224648',
    lake = '#6ba7a9',
    red = '#a3342c',
    gold = '#df9f50'
  c.save()
  c.scale(w, h)
  function box(x: number, y: number, b: number, a: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, b, a)
  }
  function fill(col: string) {
    box(0, 0, 1, 1, col)
  }
  function wash(a: string, b: string) {
    const g = c.createLinearGradient(0.38, 0, 0.6, 1)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    c.fillStyle = g
    c.fillRect(0, 0, 1, 1)
  }
  function ellipse(x: number, y: number, rad: number, color: string, ys = (rad * w) / h) {
    c.beginPath()
    c.ellipse(x, y, rad, ys, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function path(d: string, col: string) {
    c.fillStyle = col
    c.fill(new Path2D(d))
  }
  function type(
    text: string,
    x: number,
    y: number,
    size: number,
    width: number,
    col: string,
    font = 'bold 100px Arial'
  ) {
    c.save()
    c.translate(x, y)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = font
    c.scale((size * h) / w / 100, size / 100)
    c.fillStyle = col
    c.fillText(text, 0, 0, (((width * w) / h) * 100) / size)
    c.restore()
  }
  function water(y: number, body: string, light: string, x = 0.54) {
    box(0, y, 1, 1 - y, body)
    for (let i = 0; i < 134; i++) {
      c.globalAlpha = 0.1 + r() * 0.64
      const a = r() * 0.165
      box(x + (r() - 0.5) * (r() + 0.12) - a * 0.5, y + r() * (1 - y), a, r() * 0.006, light)
    }
    c.globalAlpha = 1
  }
  function sky(n: number = 250) {
    for (let i = 0; i < n; i++) ellipse(r(), r(), 0.0006 + 0.003 * r() ** 4, r() < 0.7 ? cream : lake)
  }
  function lighthouse(x: number, y: number, s: number, light: string, dark: string) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    path('M-.1 0 L-.053 -.32 H.053 L.1 0Z', light)
    path('M.03 -.32 L.05 -.32 .1 0 H.039Z M-.079 -.19 H.076 L.083 -.128 H-.081Z', dark)
    for (let i = 0; i < 3; i++) box(-0.012, -0.26 + i * 0.11, 0.018, 0.026, dark)
    box(-0.093, -0.338, 0.186, 0.018, dark)
    box(-0.055, -0.395, 0.11, 0.059, dark)
    box(-0.046, -0.382, 0.087, 0.035, gold)
    path('M-.074 -.395 L0 -.452 .074 -.395Z', dark)
    c.restore()
  }
  function beacon() {
    wash('#d98d62', cream)
    ellipse(0.34, 0.285, 0.198, cream)
    path('M0 .589 Q.24 .54 .53 .567 L.67 .492 .74 .468 .91 .456 1 .412 V.711 H0Z', sea)
    lighthouse(0.779, 0.51, 0.81, cream, red)
    water(0.592, sea, gold, 0.33)
    for (const [x, y] of [
      [0.12, 0.308],
      [0.28, 0.338],
      [0.4, 0.273],
    ]) {
      c.save()
      c.translate(x, y)
      path('M0 0 Q.053 -.005 .069 .022 Q.113 -.009 .14 .003 Q.11 0 .067 .041 Q.057 .017 0 0', ink)
      c.restore()
    }
  }
  function peaks() {
    wash('#132736', '#6899b2')
    sky(142)
    ellipse(0.657, 0.282, 0.213, '#ebeee1')
    for (let j = 0; j < 5; j++) {
      let d = 'M-.01 1',
        x = -0.01
      while (x < 1.16) {
        d += ' L' + x + ' ' + (0.25 + j * 0.083 + r() * 0.131)
        x += 0.071 + r() * 0.137
      }
      path(d + ' V1Z', ['#74939b', '#4b717e', '#345068', '#203648', '#132534'][j])
    }
    path(
      'M.044 .545 L.43 .211 .815 .564 .74 .487 .667 .521 .58 .39 .54 .428 .421 .257 .387 .405 .352 .339Z',
      '#bccfd0'
    )
    path('M.015 .562 L.43 .211 .339 .386 .289 .38 .216 .472 .211 .448Z', '#ecede9')
    for (let i = 0; i < 72; i++) {
      c.save()
      c.translate(r(), 0.735 + r() * 0.13)
      let a = 0.22 + r() * 0.83
      c.scale(a, a)
      path(
        'M-.13 0 L-.068 -.057 -.108 -.051 -.044 -.14 -.073 -.124 -.024 -.199 -.048 -.18 0 -.308 .05 -.18 .024 -.196 .071 -.115 .05 -.126 .12 -.04 .076 -.058 .136 0Z',
        ink
      )
      c.restore()
    }
    box(0, 0.797, 1, 0.22, ink)
  }
  function orbital() {
    wash('#090e1b', '#372332')
    sky()
    for (let i = 20; i; --i) {
      c.globalAlpha = 0.046
      ellipse(0.447, 0.402, 0.295 + i * 0.011, '#bb5839')
    }
    c.globalAlpha = 1
    ellipse(0.447, 0.402, 0.301, gold)
    ellipse(0.452, 0.391, 0.295, '#110f16')
    c.save()
    c.translate(0.447, 0.402)
    c.rotate(-0.308)
    for (let i = 0; i < 15; i++) {
      c.strokeStyle = i % 3 ? cream : gold
      c.lineWidth = 0.0009 + r() * 0.0034
      c.beginPath()
      c.ellipse(0, 0, 0.51 - 0.008 * i, 0.052 - i * 0.001, 0, 0, Math.PI)
      c.stroke()
    }
    c.restore()
    ellipse(0.88, 0.27, 0.047, cream)
  }
  function iris() {
    fill('#d64c32')
    for (let j = 0; j < 9; j++) box(0, 0.184 + j * 0.039, 1, 0.014, red)
    c.save()
    c.translate(0.62, 0.54)
    c.rotate(0.102)
    for (const [i, col] of [ink, '#766354', ink, '#443e38', cream, ink, sea, '#143133', ink].entries())
      ellipse(0, 0, 0.468 - 0.033 * i, col)
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      path('M0 -.258 L.057 -.248 .133 -.061 .02 -.126Z', '#274442')
    }
    ellipse(0, 0, 0.145, ink)
    ellipse(-0.08, -0.073, 0.062, '#76978e')
    ellipse(-0.102, -0.089, 0.018, cream)
    c.restore()
    type('1 : 1.7    •    50 mm', 0.25, 0.813, 0.031, 0.414, cream, 'bold 100px monospace')
  }
  const i = Number(id.replace(/\D/g, '')) || 0
  if (id.startsWith('record')) {
    const labels = [
      'G U L F',
      'VISTAS',
      'WATERLINE',
      'LIGHTHOUSE',
      'O R E',
      'MILE  12',
      'LAMPLIGHT',
      'S L O W',
    ]
    if (i === 0) beacon()
    if (i === 1) peaks()
    if (i === 2) {
      fill('#32465b')
      for (let j = 0; j < 36; j++) {
        c.beginPath()
        for (let l = 0; l < 100; l++) {
          const x = l / 99
          c.lineTo(x, 0.29 + j * 0.02 - 0.16 * Math.sin(3.1 * x) * Math.cos(x * 11 + j * 0.167))
        }
        c.lineWidth = 0.006
        c.strokeStyle = j % 8 ? cream : '#f17350'
        c.stroke()
      }
    }
    if (i === 3) {
      fill(sea)
      ellipse(0.5, 0.48, 0.422, gold)
      lighthouse(0.494, 0.91, 1.51, cream, ink)
      water(0.85, ink, cream)
    }
    if (i === 4) orbital()
    if (i === 5) {
      wash('#a75446', '#e8af7a')
      ellipse(0.587, 0.519, 0.272, gold)
      box(0, 0.542, 1, 0.5, '#612c2b')
      path('M.54 .539 L.15 1 H.74 L.58 .539Z M0 .532 L.64 .482 .72 .405 1 .37 V.55 H0Z', ink)
      path('M.552 .548 L.44 1 H.478Z', cream)
    }
    if (i === 6) {
      fill('#e6d3a9')
      for (let j = 0; j < 38; j++)
        ellipse(
          ((j % 7) + 0.5) / 7,
          0.3 + Math.floor(j / 7) * 0.139,
          r() * 0.061 + 0.007,
          [red, ink, gold, sea][j % 4]
        )
    }
    if (i === 7) iris()
    if (i >= 8) {
      const slate = '#334357',
        fade = '#d7bd89',
        mauve = '#8b4961'
      const titles = [
        'P I E R S',
        'BEDROCK',
        'WEATHER STATION',
        'DRY  COUNTY',
        'MOTEL',
        'NOTATIONS',
        'GREY  ROOM',
        'BACK  BEAT',
        'O R B I T A L',
        'PACIFIC  NORTH',
        'TAXI  FARE',
        'Tonight at the Copa',
        'COAST TO COAST',
        'PORT OF CALL',
        'K I L N',
        'S E A M S',
      ]
      switch (i) {
        case 8:
          wash('#bfc8b9', '#4e6d75')
          water(0.48, '#4f737e', cream)
          for (let j = 0; j < 10; j++) {
            const k = j * 0.097
            box(0.04 + k, 0.61 - 0.029 * j, 0.027, 0.39 - j * 0.052, ink)
            box(0.03 + k, 0.604 - 0.029 * j, 0.047, 0.009, cream)
          }
          path('M0 .194 L1 .292 V.327 L0 .347Z M0 .32 L1 .3 V.357 L0 .385Z', ink)
          break
        case 9:
          fill('#bb5137')
          for (let n = 0; n < 7; n++) {
            let d = 'M0 1'
            for (let j = 0; j <= 36; j++)
              d +=
                'L' + j / 36 + ' ' + (0.23 + 0.084 * n + Math.sin(j * 0.25 + n * 0.54) * 0.094 + 0.053 * r())
            path(d + 'V1Z', [fade, '#cc8958', '#ce5c33', red, '#723e34', '#583439', ink][n])
          }
          break
        case 10:
          fill('#c5c9bc')
          for (let l = 0; l < 17; l++) box(0.06, l * 0.051 + 0.082, 0.87, 0.0025, ink)
          ellipse(0.345, 0.576, 0.26, red)
          for (let l = 0; l < 19; l++) {
            const x = 0.086 + l * 0.044,
              y = 0.385 + 0.262 * r()
            box(x, y, 0.016, 0.898 - y, ink)
            ellipse(x + 0.008, y, 0.017, cream)
          }
          break
        case 11:
          wash('#1b3f4c', '#af895f')
          ellipse(0.392, 0.284, 0.085, cream)
          path('M0 .653 L.392 .592 L.675 .65 L1 .555 V1 H0Z', ink)
          for (const x of [0.2, 0.626, 0.87]) {
            box(x, 0.354, 0.018, 0.41, ink)
            box(x - 0.044, 0.38, 0.11, 0.019, ink)
            box(x - 0.035, 0.407, 0.087, 0.011, ink)
          }
          c.beginPath()
          c.moveTo(-0.18, 0.38)
          c.quadraticCurveTo(0, 0.676, 0.2, 0.378)
          c.quadraticCurveTo(0.42, 0.576, 0.64, 0.378)
          c.quadraticCurveTo(0.77, 0.55, 0.881, 0.378)
          c.quadraticCurveTo(1, 0.503, 1.12, 0.378)
          c.strokeStyle = ink
          c.lineWidth = 0.005
          c.stroke()
          break
        case 12:
          fill('#231524')
          for (let j = 0; j < 6; j++) {
            box(0.063 + j * 0.15, 0.265, 0.114, 0.574, '#723343')
            box(0.072 + j * 0.15, 0.278, 0.097, 0.55, ink)
            type('VACANT'[j], 0.116 + j * 0.15, 0.5, 0.251, 0.098, '#ee926a', 'bold 100px monospace')
            ellipse(0.117 + j * 0.15, 0.775, 0.018, gold)
          }
          break
        case 13:
          fill('#82999a')
          for (let j = 0; j < 65; j++) {
            const x = r(),
              y = r()
            box(x, y, 0.003, 0.153, j % 4 === 0 ? cream : ink)
            if (j % 2) ellipse(x, y + 0.144, 0.017, j % 3 ? ink : red, 0.008)
          }
          box(0, 0.052, 1, 0.163, cream)
          break
        case 14:
          fill('#c2bab0')
          path('M0 0 L.46 .24 V.9 L0 1Z', '#454447')
          path('M1 0 L.61 .24 V.9 L1 1Z', '#998f89')
          path('M0 .245 L.343 .35 V.683 L0 .912Z', cream)
          box(0.12, 0.245, 0.018, 0.638, '#6c6c69')
          box(0.51, 0.571, 0.128, 0.346, red)
          box(0.516, 0.584, 0.109, 0.342, ink)
          break
        case 15:
          fill(mauve)
          for (let j = 0; j < 9; j++) {
            c.save()
            c.translate(0.524, 0.577)
            c.rotate(0.385 * j)
            box(-0.386, -0.229, 0.671, 0.232, [ink, cream, gold, ink, gold, cream, gold, ink, cream][j])
            c.restore()
          }
          ellipse(0.516, 0.582, 0.083, red)
          break
        case 16:
          fill('#173d38')
          for (let n = 0; n < 17; n++) {
            c.beginPath()
            c.ellipse(0.55, 0.565, 0.453 - 0.021 * n, 0.221, -0.662 + 0.071 * n, 0, Math.PI * 2)
            c.strokeStyle = n % 4 ? cream : gold
            c.lineWidth = 0.005
            c.stroke()
          }
          ellipse(0.509, 0.573, 0.131, ink)
          ellipse(0.491, 0.537, 0.069, cream)
          break
        case 17:
          wash('#73829b', '#c8afa5')
          for (let j = 0; j < 11; j++) {
            c.globalAlpha = 0.27
            ellipse(0.823 * r(), 0.546 * r(), 0.267, '#d9cfbb', 0.033)
          }
          c.globalAlpha = 1
          for (let j = 0; j < 55; j++) {
            const x = r(),
              y = 0.253 + 0.519 * r()
            path(
              'M' + x + ' ' + y + 'l-.059 .261h.034l-.051 .272h.046V1h.041V.843h.059Z',
              j < 20 ? slate : ink
            )
          }
          break
        case 18:
          fill(gold)
          for (let j = 0; j < 9; j++) {
            const y = 0.89 - r() * 0.447
            box(j * 0.12, y, 0.12, 1 - y, ink)
            for (let m = 0; m < 10; m++)
              if (r() > 0.5) box(j * 0.12 + 0.031, y + 0.032 + m * 0.047, 0.026, 0.013, cream)
          }
          for (let j = 0; j < 24; j++) box(j / 24, 0.211 + (j % 2) * 0.042, 0.042, 0.042, ink)
          break
        case 19:
          fill('#512438')
          for (let n = 0; n < 70; n++) ellipse(r(), r(), r() * 0.006, cream)
          path('M.387 .489 L.794 1 H.093 L.402 .46Z', '#c98553')
          ellipse(0.399, 0.465, 0.106, cream)
          path('M.12 .856 Q.6 .762 .99 .95 V1 H.12Z', ink)
          break
        case 20:
          fill('#ddcc95')
          for (let j = 0; j < 22; j++) {
            c.save()
            c.translate(0.486, 0.701)
            c.rotate(j * 0.283)
            box(-0.02, -0.45, 0.05, 0.411, j % 2 ? '#a45248' : sea)
            c.restore()
          }
          ellipse(0.48, 0.696, 0.171, ink)
          type('45', 0.474, 0.717, 0.207, 0.301, cream)
          break
        case 21:
          wash('#484163', '#af6279')
          ellipse(0.739, 0.495, 0.202, '#ec954e')
          water(0.642, '#352f50', red, 0.73)
          path(
            'M.072 .535 H.817 L.66 .691 H.23Z M.18 .542 V.474 H.337 V.421 H.414 V.54Z M.242 .33 H.291 V.533 H.242Z',
            ink
          )
          for (let n = 0; n < 8; n++) ellipse(0.277 + 0.05 * n, 0.593, 0.011, cream)
          break
        case 22:
          fill('#b04b32')
          for (let x = 0; x < 5; x++)
            for (let y = 0; y < 4; y++) {
              const l = 0.036 + 0.189 * x,
                k = 0.224 + 0.187 * y
              box(l, k, 0.158, 0.163, [gold, cream, red, '#bfa36e'][Math.floor(r() * 4)])
              if (r() < 0.4) ellipse(l + 0.079, k + 0.08, 0.053, ink)
            }
          break
        default:
          wash('#182331', slate)
          for (let n = 0; n < 18; n++) {
            const y = 0.223 + n * 0.044
            path(
              'M0 ' +
                y +
                ' C.33 ' +
                (0.1 + 0.01 * n) +
                ' .533 ' +
                (0.106 + n * 0.059) +
                ' 1 ' +
                y +
                ' v.013 C.551 ' +
                (0.222 + n * 0.055) +
                ' .42 ' +
                (0.112 + 0.01 * n) +
                ' 0 ' +
                (y + 0.012) +
                'Z',
              n % 5 ? '#95c1b0' : '#e1c59a'
            )
          }
      }
      const text = [10, 13, 14, 18, 20].includes(i) ? ink : cream
      type(
        titles[i - 8],
        0.503,
        0.129,
        i % 2 ? 0.113 : 0.081,
        0.867,
        text,
        i % 3 === 0 ? 'italic 100px Georgia' : i % 3 === 1 ? 'bold 100px Arial' : 'bold 100px monospace'
      )
    }
    if (i < 8)
      type(
        labels[i],
        0.486,
        0.121,
        0.116,
        0.868,
        i === 6 || i === 0 ? ink : cream,
        i % 2 ? 'italic 100px Georgia' : 'bold 100px Arial'
      )
    // Worn laminated edges, publisher number and retailer price stickers.
    c.globalAlpha = 0.33
    for (let n = 0; n < 21; n++) {
      const t = r()
      box(t, 0.992 - r() * 0.006, r() * 0.211, 0.004, cream)
      box(0.003 + r() * 0.012, t, 0.003, r() * 0.168, cream)
    }
    c.globalAlpha = 1
    box(0.036, 0.899, 0.3, 0.066, ink)
    type('SF  ' + (5617 + i * 13) + '  •  LP', 0.187, 0.936, 0.029, 0.27, cream, 'bold 100px monospace')
    if (i % 4 === 1 || i % 5 === 2) {
      c.save()
      c.translate(0.831, 0.783)
      c.rotate(-0.15 + r() * 0.28)
      box(-0.115, -0.074, 0.23, 0.143, '#ddd5b6')
      box(-0.115, -0.074, 0.23, 0.044, '#a44535')
      type(i % 2 ? '$3.97' : '$6.99', 0, 0.019, 0.052, 0.197, ink, 'bold 100px monospace')
      c.restore()
    }
  } else if (id.startsWith('film')) {
    if (i === 0) peaks()
    if (i === 1) {
      wash('#561412', '#e34a28')
      ellipse(0.57, 0.369, 0.345, '#dc6841')
      // A figure in the headlights on an empty winter bridge.
      for (const s of [-1, 1]) {
        c.save()
        c.translate(0.51, 0.571)
        c.scale(s, 1)
        path('M0 0 L.56 -.282 V-.245Z M0 0 L.56 -.21 V-.183Z M0 0 L.56 -.072 V-.013Z', ink)
        for (let j = 0; j < 8; j++) {
          const d = 0.023 * Math.pow(1.589, j)
          box(d, -d * 0.58, d * 0.058, d * 0.619, ink)
        }
        c.restore()
      }
      box(0, 0.57, 1, 0.45, ink)
      path('M.491 .57 L.111 .824 .418 .905 .507 .57Z M.538 .57 L.84 .823 .942 .81 .55 .57Z', '#803027')
      path('M.098 .567 Q.413 .556 .457 .454 L.494 .465 .457 .57Z', cream)
      path(
        'M.47 .461 L.471 .393 .489 .351 .525 .342 .558 .38 .568 .533 .54 .53 .542 .592 .519 .593 .507 .516 .49 .618 .468 .618 .474 .536 .451 .532Z',
        ink
      )
      ellipse(0.5, 0.332, 0.027, ink, 0.026)
    }
    if (i === 2) orbital()
    type(
      [
        'B E Y O N D   T H E   T R E E S',
        'H E   T O O K   T H E   N I G H T   S H I F T',
        'N O   W A Y   H O M E',
      ][i],
      0.5,
      0.081,
      0.023,
      0.84,
      cream
    )
    box(0, 0.784, 1, 0.216, ink)
    type(
      ['NORTHWIND', 'TEN BELOW', 'O R B I T'][i],
      0.5,
      0.824,
      0.099,
      0.86,
      i === 1 ? '#ea5b39' : cream,
      i === 0 ? 'bold 100px Georgia' : i === 1 ? 'italic bold 100px Arial' : '100px Arial'
    )
    ;[
      'A L D E R    P I C T U R E S     P R E S E N T S',
      'A NORTH SHORE PRODUCTION     TECHNICOLOR     WIDESCREEN     STEREO',
      'SOUND   BY   HALCYON      /      PRINTED   IN   U.S.A.',
    ].forEach((line, j) => type(line, 0.5, 0.897 + j * 0.023, 0.015, 0.78, '#c7b49e', '100px monospace'))
  } else if (i === 0 || i === 4) {
    if (i === 0) iris()
    else {
      fill(gold)
      c.save()
      c.translate(-0.07, 0.48)
      c.rotate(-0.219)
      box(0, 0, 1.3, 0.25, ink)
      for (let j = 0; j < 19; j++) {
        for (const y of [0.01, 0.221]) box(0.03 + j * 0.066, y, 0.04, 0.018, cream)
        if (j % 4 === 0) box(j * 0.066, 0.04, 0.244, 0.17, [red, sea, '#cf7748', '#a08f66'][(j / 4) % 4])
      }
      c.restore()
      type('60', 0.499, 0.192, 0.341, 0.9, ink)
    }
    type(i ? 'MINUTE PHOTO' : '35 mm', 0.478, i ? 0.772 : 0.115, 0.113, 0.846, cream)
    box(0, 0.859, 1, 0.17, ink)
    type('PROCESSING   •   PRINTS', 0.5, 0.919, 0.04, 0.816, cream)
  } else if (i === 1) {
    fill('#efe2bc')
    box(0.056, 0.066, 0.888, 0.866, red)
    box(0.068, 0.074, 0.864, 0.851, cream)
    type('NOW', 0.5, 0.252, 0.147, 0.788, ink)
    type('LEASING', 0.5, 0.42, 0.148, 0.8, ink)
    box(0.053, 0.548, 0.896, 0.223, red)
    type('555-0136', 0.5, 0.671, 0.104, 0.826, cream)
    type('MANAGEMENT  OFFICE', 0.5, 0.852, 0.034, 0.784, ink)
  } else if (i === 2) {
    fill('#9eb8b3')
    for (let j = 0; j < 17; j++) ellipse(0.606, 0.461, 0.579 - j * 0.025, j % 2 ? '#2d3030' : ink)
    ellipse(0.606, 0.461, 0.212, red)
    ellipse(0.606, 0.461, 0.022, cream)
    type('45', 0.271, 0.226, 0.203, 0.52, cream)
    type('rpm', 0.291, 0.355, 0.091, 0.43, cream, 'italic bold 100px Georgia')
    box(0, 0.821, 1, 0.21, ink)
    type('SIDE   B', 0.5, 0.909, 0.081, 0.773, cream)
  } else if (i === 3 || i === 6 || i === 9) {
    beacon()
    if (i === 9) {
      type('P A C I F I C', 0.5, 0.123, 0.081, 0.889, ink)
      type('rail   /   sea   /   air', 0.5, 0.199, 0.038, 0.69, ink)
    }
    type(
      ['THE COVE', 'GULLS', 'Travel'][Math.floor(i / 3) - 1],
      0.486,
      0.863,
      0.096,
      0.836,
      cream,
      'italic bold 100px Georgia'
    )
  } else if (i === 5) {
    wash('#59362d', '#d39661')
    ellipse(0.331, 0.259, 0.28, gold)
    // Department store fashion column.
    path(
      'M.22 1 L.301 .667 .455 .45 .527 .346 .486 .322 .458 .31 .494 .267 Q.489 .154 .581 .169 Q.708 .186 .689 .274 L.642 .353 .757 .491 .848 .925 1 1Z',
      '#322328'
    )
    path(
      'M.574 .307 L.655 .339 .612 .257 .747 .143 Q.526 .05 .485 .212 L.308 .252 .366 .261 .742 .224 .713 .298Z',
      ink
    )
    path('M.368 .756 L.54 .398 .592 .539 .721 .362 .342 .9Z M.575 .415 L.643 .355 .716 .515Z', '#9e3e27')
    box(0, 0.79, 1, 0.21, cream)
    type('F A L L', 0.5, 0.861, 0.107, 0.869, red, '100px Georgia')
    type('W H I T E C A P    &    C O.', 0.5, 0.945, 0.029, 0.6, ink)
  } else if (i === 7) {
    fill(red)
    type('FINAL', 0.5, 0.171, 0.184, 0.884, cream)
    type('SALE', 0.5, 0.355, 0.204, 0.879, cream)
    box(0, 0.484, 1, 0.337, cream)
    type('70%', 0.5, 0.674, 0.278, 0.91, red)
    type('EVERYTHING MUST GO', 0.5, 0.915, 0.049, 0.857, cream)
  } else {
    wash('#5e99a3', '#dcc99a')
    ellipse(0.636, 0.287, 0.16, cream)
    water(0.528, sea, gold)
    path(
      'M.124 .617 L.499 .178 .498 .572Z M.515 .172 L.798 .554 .519 .529Z M.145 .645 L.83 .581 .693 .68 .278 .708Z',
      cream
    )
    type('Riviera', 0.5, 0.847, 0.127, 0.91, cream, 'italic 100px Georgia')
  }
  c.restore()
}
