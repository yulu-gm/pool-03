// Drawing units are millimetres. A single carpet width is mirrored at
// the central welt. All curves, repetitions and thread colours are local.
export function textiles(ctx, width) {
  const TAU = 2 * Math.PI
  const fill = (p, c) => {
    ctx.fillStyle = c
    ctx.fill(p)
  }
  const contour = (p, c, d) => {
    ctx.lineWidth = d
    ctx.strokeStyle = c
    ctx.stroke(p)
  }
  const at = (x, y, r, k, fn) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(r)
    ctx.scale(k, Math.abs(k))
    fn()
    ctx.restore()
  }
  const repeat = (n, fn) => {
    for (let i = 0; i < n; i++) at(0, 0, (TAU * i) / n, 1, () => fn(i))
  }
  const pip = (x, y, r, c) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fillStyle = c
    ctx.fill()
  }
  const ground = '#722a32',
    oxblood = '#56222a',
    plum = '#3e2229',
    ink = '#292831',
    green = '#5e644e',
    gold = '#b38858',
    flax = '#ceae81',
    wine = '#893f3f',
    berry = '#a95b46',
    jade = '#515d55'
  const paint = (shape, body, outline, d) => {
    const p = new Path2D(shape)
    if (outline) contour(p, outline, d)
    fill(p, body)
  }
  const draw = (shape, c, d) => contour(new Path2D(shape), c, d)
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function daisy(n, scale, colour, petal) {
    at(0, 0, 0.07, scale, () => {
      pip(0, 0, 18, plum)
      repeat(n, (i) => {
        paint('M-1 2 Q-7 15 0 20 Q6 15 1 2Z', i % 2 ? colour : petal, plum, 1.9)
        draw('M0 8L0 16', i % 2 ? flax : gold, 1.3)
      })
      pip(0, 0, 7, oxblood)
      pip(0, 0, 4.1, flax)
      pip(0, 0, 2, berry)
    })
  }
  function leaves(tone, edge) {
    paint(
      'M0 0 Q-27 -6 -30 -42 L-19 -35 L-22 -65 L-15 -59 L-10 -78 L-5 -69 Q0 -91 11 -95 Q4 -82 12 -61 L16 -68 L18 -51 L24 -54 L17 -29 L26 -33 Q20 -5 0 0Z',
      tone,
      plum,
      3.3
    )
    draw(
      'M-2 0 Q-9 -42 5 -81 M-5 -21 Q-13 -20 -22 -34 M-5 -34 L-15 -50 M-3 -41 L12 -56 M-6 -27 L12 -41 M-4 -15 L14 -24',
      edge,
      2.4
    )
  }
  function lotus() {
    for (const flip of [-1, 1])
      at(0, 0, 0, flip, () => {
        paint(
          'M0 -2 C17 -16 28 -32 27 -60 Q36 -44 31 -34 L44 -46 Q41 -24 25 -14 L47 -23 Q27 0 0 -2Z',
          berry,
          plum,
          4
        )
        draw('M3 -5 Q29 -19 27 -36', gold, 4)
        paint('M20 -3 Q51 -17 49 -53 Q66 -5 20 -3', green, plum, 3)
      })
    paint('M0 -7 Q-35 -44 0 -83 Q35 -44 0 -7', gold, oxblood, 4)
    paint('M0 -18 Q-20 -42 0 -63 Q20 -42 0 -18', oxblood)
    pip(0, -39, 7, flax)
    pip(0, -40, 3, berry)
    draw('M-22 -2 Q0 7 22 -2', flax, 3.8)
  }
  function spray(f) {
    at(0, 0, 0, f, () => {
      const stem = 'M0 0 C19 64 119 -11 138 71 S274 100 231 37 Q200 9 182 41 T217 61'
      draw(stem, plum, 10)
      draw(stem, gold, 4.4)
      at(88, 26, 1.01, 0.47, () => leaves(jade, gold))
      at(135, 54, -0.46, 0.51, () => leaves(berry, gold))
      at(119, 38, 3.43, 0.4, () => leaves(green, gold))
      at(45, 26, 2.6, 0.45, () => leaves(berry, gold))
      at(203, 52, 0, 0.76, () => daisy(9, 1, berry, flax))
      at(165, 97, 0, 0.65, () => daisy(8, 1, flax, jade))
      at(64, 23, 0, 0.51, () => daisy(7, 1, gold, green))
    })
  }
  function cartouche(x, y, lit) {
    at(x, y, lit ? 0 : Math.PI / 4, lit ? 1 : 0.79, () => {
      repeat(4, () => {
        const p = 'M0 0 L-75 -75 Q-37 -95 -49 -124 Q-19 -112 0 -151 Q20 -112 49 -124 Q37 -95 75 -75 Z'
        paint(p, lit ? oxblood : ground, gold, 5)
        contour(new Path2D(p), plum, 2)
      })
      repeat(4, () => {
        at(0, -103, 0, 0.45, lotus)
        for (const a of [-1, 1])
          at(0, -24, 0, a, () => {
            draw('M10 -14 Q-4 -67 44 -76 Q26 -81 40 -93', gold, 4.3)
            at(38, -39, 0.88, 0.65, () => leaves(green, gold))
            at(22, -70, 0.26, 0.4, () => leaves(wine, gold))
            at(42, -80, 0, 0.46, () => daisy(6, 1, flax, berry))
          })
        at(0, -80, 0, 0.64, () => daisy(8, 1, gold, flax))
        at(57, -57, 0, 0.61, () => daisy(8, 1, jade, berry))
      })
      pip(0, 0, 49, gold)
      pip(0, 0, 46, ink)
      repeat(12, () => pip(0, -41, 3.8, gold))
      daisy(12, 1.93, berry, flax)
    })
  }
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.scale(width / 1344, width / 1344)
  rect(0, 0, 1344, 1344, ground)
  for (let y = -1; y <= 4; y++)
    for (let x = -2; x <= 9; x++) {
      const a = x * 168,
        b = y * 336
      at(a, b, 0, 1, () => {
        const sign = x % 2 ? -1 : 1
        const p = 'M0 0 C0 79 168 89 168 168 C168 247 0 257 0 336'
        for (const m of [-1, 1])
          at(0, 0, 0, m, () => {
            draw(p, oxblood, 9)
            draw(p, berry, 3)
            at(84, 84, 0.77, 0.39, () => leaves(wine, gold))
            at(77, 245, 0.78, 0.29, () => leaves(jade, gold))
          })
        at(0, 0, 0, sign, () => {
          spray(0.63)
          spray(-0.63)
        })
        at(0, 168, Math.PI, 0.6, lotus)
        at(0, 207, 0, 0.44, () => daisy(8, 1, gold, berry))
        at(0, 28, 0, 0.52, () => daisy(9, 1, flax, green))
      })
    }
  for (let y = -1; y < 4; y++)
    for (let x = -1; x <= 2; x++) {
      cartouche(672 * x + 336 * (y & 1), 336 * y, y % 2 === 0)
    }
  // Dark guard stripes, a palmette and vine border and a braided selvage.
  rect(0, 1008, 1344, 336, plum)
  for (const sign of [1, -1]) {
    at(0, 1176, sign === 1 ? 0 : Math.PI, sign, () => {
      rect(-8, -162, 1360, 22, gold)
      rect(-8, -156, 1360, 3, plum)
      rect(-8, -139, 1360, 27, oxblood)
      rect(-8, -111, 1360, 6, gold)
      rect(-8, -100, 1360, 7, berry)
      for (let i = -1; i < 44; i++)
        at(32 * i, -127, 0, 1, () => {
          paint('M-13 0L0 -10L13 0L0 10Z', gold, ink, 2)
          pip(0, 0, 4, green)
          pip(16, 0, 1.9, flax)
        })
    })
  }
  rect(0, 1086, 1344, 180, ink)
  for (let i = -2; i <= 10; i++)
    at(i * 168, 1176, i % 2 ? Math.PI : 0, 1, () => {
      draw('M-168 0C-85 -198 -85 198 0 0 S85 198 168 0', plum, 10)
      draw('M-168 0C-85 -198 -85 198 0 0 S85 198 168 0', gold, 5)
      at(0, -2, 0, 0.85, lotus)
      at(0, 17, 0, 0.98, () => daisy(12, 1, jade, flax))
      for (const a of [-1, 1]) {
        at(24 * a, -18, a * 0.94, a * 0.61, () => leaves(green, gold))
        at(6 * a, 27, a * 2.15, a * 0.7, () => leaves(wine, flax))
      }
    })
  ctx.restore()
}
// Woven wall covering. The narrow loom stripe and the main field
// alternate at the rolls. Keep this weave quieter than the pile.
export function silk(ctx, width) {
  const scale = width / 1040
  ctx.save()
  ctx.scale(scale, scale)
  const block = (x, w, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, 0, w, 1040)
  }
  const ink = (s, w, c) => {
    ctx.strokeStyle = c
    ctx.lineWidth = w
    ctx.stroke(new Path2D(s))
  }
  block(0, 1040, '#c2ad8c')
  for (let i = 0; i < 8; i++) {
    ctx.save()
    ctx.translate(130 * i, 0)
    block(0, 35, '#b9a382')
    block(1, 1.6, '#a8906a')
    block(4.4, 1.2, '#d4c098')
    block(30, 1.9, '#d6bf91')
    block(33, 1.7, '#a08c68')
    block(10, 15, '#b5a07f')
    block(64, 27, '#c4b08f')
    for (let j = -1; j < 14; j++) {
      ctx.save()
      ctx.translate(17, 80 * j)
      for (const flip of [-1, 1]) {
        ctx.save()
        ctx.scale(flip, 1)
        ink('M0 0Q-2 22 9 39T0 80', 1.9, '#c9b591')
        ink('M0 3Q8 14 0 24T0 48', 1.9, '#ab9470')
        ink('M0 30L5 40L0 50', 1.9, '#988163')
        ctx.restore()
      }
      ctx.restore()
    }
    for (let j = -1; j < 5; j++) {
      ctx.save()
      ctx.translate(82.5, 260 * j + (i % 2) * 130)
      for (const f of [-1, 1]) {
        ctx.save()
        ctx.scale(f, 1)
        ink('M0 12C38 32 23 59 0 49T18 0Q37 -19 9 -39Q-3 -51 0 -68', 2.1, '#b49c7c')
        ink('M0 -28Q9 -3 23 -12Q47 -25 6 -63Q-4 -82 0 -88', 2, '#d2bc96')
        ink('M0 -28C43 11 17 55 0 23Q-7 4 18 -5', 1.8, '#d7c198')
        ink('M0 -38Q10 -23 2 -11M0 -59L6 -30', 5.8, '#bba27e')
        ctx.restore()
      }
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
}
