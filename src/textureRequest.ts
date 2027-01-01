// A connection can remain open forever without succeeding or failing.
// Bound *silence*, including before the headers and during image decode.
// The explicit race also releases the queue if a browser ignores abort().
export class TextureLoadError extends Error {}

export async function withDeadline<T>(
  operation: (signal: AbortSignal, arm: (ms: number) => void) => Promise<T>
) {
  const controller = new AbortController()
  let timer = 0
  const expired = new Promise<never>((_, reject) => {
    controller.signal.addEventListener('abort', () => reject(new TextureLoadError()), { once: true })
  })
  function arm(ms: number) {
    if (controller.signal.aborted) throw new TextureLoadError()
    clearTimeout(timer)
    timer = window.setTimeout(() => controller.abort(), ms)
  }
  arm(15000)
  try {
    return await Promise.race([operation(controller.signal, arm), expired])
  } finally {
    clearTimeout(timer)
  }
}

export async function downloadTexture(
  path: string,
  signal: AbortSignal,
  arm: (ms: number) => void,
  received: (bytes: number) => void
) {
  const retry = new URL(path, document.baseURI).searchParams.has('retry')
  arm(retry ? 16000 : 10000)
  const r = await fetch(path, { signal, cache: retry ? 'reload' : 'default' })
  if (!r.ok) throw new TextureLoadError()
  const reader = r.body?.getReader()
  if (!reader) return r.blob()
  const chunks: BlobPart[] = []
  for (;;) {
    arm(retry ? 12000 : 8000)
    const { done, value } = await reader.read()
    if (done) break
    if (signal.aborted) throw new TextureLoadError()
    chunks.push(value)
    received(value.byteLength)
  }
  return new Blob(chunks, { type: 'image/webp' })
}
