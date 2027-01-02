// Emitted into standalone bundles. Read compressed bytes entirely from the
// page, with the original fflate decoder available to older browsers.
export async function inflateLocal(bytes, fallback) {
  if (typeof DecompressionStream === 'function') {
    try {
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      return await new Response(stream).arrayBuffer()
    } catch {
      // Some embedded browsers expose DecompressionStream without gzip.
    }
  }
  return fallback(bytes).buffer
}
