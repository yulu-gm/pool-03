import type { NightShift } from './handoff'
import times from './calls.json'
import { fallDelay } from './incident'

const span = fallDelay + times.sink[1]
// Preserve the same impacts and their timing, but print the actual signal
// through each recorder's frequency response, including the overlap.
function playPair(ctx: BaseAudioContext, bank: AudioBuffer, sky: boolean, level: number, start: number) {
  const high = ctx.createBiquadFilter(),
    low = ctx.createBiquadFilter(),
    out = ctx.createGain()
  high.type = 'highpass'
  high.frequency.value = sky ? 136 : 472
  low.type = 'lowpass'
  low.frequency.value = sky ? 4520 : 2480
  out.gain.value = level * (sky ? 0.724 : 0.876)
  high.connect(low).connect(out).connect(ctx.destination)
  const pair = [times.brass, times.sink].map(([at, seconds], i) => {
    const source = ctx.createBufferSource()
    source.buffer = bank
    source.connect(high)
    source.start(start + (i ? fallDelay : 0), at, seconds)
    return source
  })
  return () => {
    for (const src of pair) {
      src.stop()
      src.disconnect()
    }
    for (const node of [high, low, out]) node.disconnect()
  }
}

async function peaks(bank: AudioBuffer, sky: boolean) {
  const rate = 24000
  const ctx = new OfflineAudioContext(1, Math.ceil(span * rate), rate)
  playPair(ctx, bank, sky, 1, 0)
  const samples = (await ctx.startRendering()).getChannelData(0)
  return Array.from({ length: 146 }, (_, j) => {
    const to = Math.floor(((j + 1) * samples.length) / 146)
    let peak = 0.008
    for (let i = Math.floor((j * samples.length) / 146); i < to; i++)
      peak = Math.max(peak, Math.abs(samples[i]))
    return Math.min(34, Math.pow(peak, 0.624) * 44)
  })
}

// Audition each recorded interval without advancing the paused location audio.
// Start the second transport on user gesture only. It reads the existing bank.
export function listening(handoff: NightShift, element: HTMLElement) {
  let machine: AudioContext | undefined,
    token = 0,
    stop = () => {}
  const stripes = new Map<boolean, Promise<number[]>>()
  const paper = document.createElement('small')
  paper.setAttribute('role', 'status')
  const clear = () => {
    token++
    stop()
    stop = () => {}
    if (machine?.state === 'running') void machine.suspend()
  }
  document.getElementById('journal')!.addEventListener('close', clear)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear()
  })
  document.getElementById('journal')!.addEventListener('click', (e) => {
    if (!element.contains(e.target as Node)) clear()
  })
  function row(sky: boolean) {
    const button = document.createElement('button')
    const caption = document.createElement('span')
    const trace = document.createElement('canvas')
    trace.width = 590
    trace.height = 74
    trace.setAttribute('aria-hidden', 'true')
    const g = trace.getContext('2d')!
    caption.textContent = sky ? '7 月 17 日　北岸 04 机' : '7 月 16 日　总机录音'
    button.append(caption, trace)
    button.setAttribute('aria-pressed', 'false')
    button.setAttribute('aria-label', '试听　' + caption.textContent + '　23:10:32')
    button.title = '23:10:32'
    const raw = handoff.sample().bank
    let waves: number[] = new Array(146).fill(1)
    if (raw && typeof OfflineAudioContext !== 'undefined') {
      const task = stripes.get(sky) ?? peaks(raw, sky)
      stripes.set(sky, task)
      void task.then(
        (values) => {
          waves = values
          draw()
        },
        () => {
          stripes.delete(sky)
        }
      )
    }
    function draw(f = -1) {
      g.clearRect(0, 0, 590, 74)
      for (let j = 0; j < waves.length; j++) {
        const h = waves[j]
        g.fillStyle = j / 146 < f ? '#933934' : '#3e5056'
        g.fillRect(2 + j * 4, 37 - h, 2.7, 2 * h)
      }
      if (f >= 0) {
        g.fillStyle = '#933934'
        g.fillRect(2 + f * 584, 2, 2, 70)
      }
    }
    draw()
    button.onclick = async () => {
      const off = button.getAttribute('aria-pressed') === 'true'
      clear()
      if (off) return
      const { bank, level } = handoff.sample()
      paper.hidden = !!level && !!bank
      if (!level || !bank) {
        paper.textContent = level ? '声轨暂时无法读取。' : '当前已静音。'
        return
      }
      const request = token
      try {
        const ctx = (machine ??= new AudioContext())
        await ctx.resume()
        if (request !== token) {
          if (!element.closest('dialog[open]')) clear()
          return
        }
        const now = ctx.currentTime + 0.027
        const end = playPair(ctx, bank, sky, level, now)
        button.setAttribute('aria-pressed', 'true')
        let frame = 0
        const advance = () => {
          if (request !== token) return
          if (ctx.currentTime >= now + span + 0.067) {
            clear()
            return
          }
          draw(Math.min(1, (ctx.currentTime - now) / span))
          frame = requestAnimationFrame(advance)
        }
        stop = () => {
          cancelAnimationFrame(frame)
          end()
          draw()
          button.setAttribute('aria-pressed', 'false')
        }
        advance()
      } catch {
        paper.hidden = false
        paper.textContent = '这台设备无法回放录音。'
        clear()
      }
    }
    element.append(button)
  }
  return (stage: number) => {
    clear()
    element.hidden = stage < 3
    element.replaceChildren()
    if (stage < 3) return
    row(false)
    if (stage >= 6) row(true)
    paper.hidden = true
    element.append(paper)
  }
}
