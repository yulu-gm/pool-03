export function cameraCapture(
  canvas: HTMLCanvasElement,
  track: () => MediaStreamTrack | undefined,
  notify: (s: string) => void
) {
  let recording: MediaRecorder | null = null
  let writeFrame: (() => void) | null = null
  let shot = false
  function save(file: Blob, ext: string) {
    const href = URL.createObjectURL(file),
      link = document.createElement('a')
    link.href = href
    link.download =
      'POOL03-' +
      new Date()
        .toISOString()
        .replace(/[-:.TZ]/g, '')
        .slice(0, 14) +
      '.' +
      ext
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(href), 60000)
  }
  function afterFrame() {
    // Copy before the WebGL drawing buffer is discarded. A still always
    // comes from the current view, independent of the movie's dimensions.
    writeFrame?.()
    if (!shot) return
    shot = false
    canvas.toBlob((blob) => {
      if (blob) {
        save(blob, 'png')
        notify('已导出照片')
      } else notify('照片导出失败')
    }, 'image/png')
  }
  function stop() {
    writeFrame = null
    if (recording?.state === 'recording') recording.stop()
  }
  const supported = typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function'
  function start() {
    if (!supported) {
      notify('此浏览器不支持录制片段')
      return
    }
    if (recording && recording.state !== 'inactive') return
    // AVC1 needs a constant raster for an entire take. Window rotation,
    // full screen and the hotel study can all resize the live WebGL canvas.
    const gate = document.createElement('canvas')
    let stream: MediaStream | undefined
    function release() {
      stream?.getTracks().forEach((t) => t.stop())
      gate.width = gate.height = 0
    }
    try {
      const mimeType = [
        'video/mp4;codecs=avc1.420033,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ].find((t) => MediaRecorder.isTypeSupported(t))
      const w = (gate.width = canvas.width)
      const h = (gate.height = canvas.height)
      const ctx = gate.getContext('2d', { alpha: false })
      if (!ctx) throw new Error('No recording canvas')
      stream = gate.captureStream()
      const audio = track()
      if (audio) stream.addTrack(audio.clone())
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 14500000,
        audioBitsPerSecond: 160000,
      })
      const parts: Blob[] = []
      const label = document.getElementById('saving')!
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      recorder.onerror = () => {
        if (recording === recorder) {
          stop()
          notify('录制中断')
        }
      }
      recorder.onstop = () => {
        // A new take can start before the browser delivers the previous file.
        if (recording === recorder) {
          label.hidden = true
          recording = null
          writeFrame = null
        }
        release()
        const fmt = recorder.mimeType || parts[0]?.type || 'video/webm'
        if (parts.length) {
          save(new Blob(parts, { type: fmt }), fmt.includes('mp4') ? 'mp4' : 'webm')
          notify('已导出片段')
        }
      }
      recorder.start(1000)
      recording = recorder
      // Capture changes only. Throttle the copy to the tape frame rate,
      // keeping the cadence when the display is faster than the recording.
      const period = 1001 / 30
      let due = 0
      writeFrame = () => {
        const now = performance.now()
        if (now + 2 < due) return
        due = (now - due > period ? now : due) + period
        const scale = Math.min(w / canvas.width, h / canvas.height)
        const dw = Math.round(canvas.width * scale)
        const dh = Math.round(canvas.height * scale)
        if (dw !== w || dh !== h) ctx.fillRect(0, 0, w, h)
        ctx.drawImage(canvas, (w - dw) >> 1, (h - dh) >> 1, dw, dh)
      }
      label.hidden = false
    } catch {
      release()
      notify('录制启动失败')
    }
  }
  const live = () => recording?.state === 'recording'
  return {
    shot: () => {
      shot = true
    },
    afterFrame,
    stop,
    start,
    live,
    supported,
  }
}
