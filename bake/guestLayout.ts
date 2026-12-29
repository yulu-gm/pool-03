import type { Mesh } from 'three'

// Shared by the offline exporter and the browser regression. Only fold
// integer addresses, so JS engines can disagree about the last bit of a
// trig function without reporting a spurious light chart change.
export function propLayout(sections: Mesh[]) {
  let count = 0,
    signature = 2166136261
  for (const section of sections) {
    const uv = section.geometry.getAttribute('inn')
    if (!uv) continue
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i),
        y = uv.getY(i)
      if (x === 0) continue
      signature = Math.imul(signature ^ x, 16777619)
      signature = Math.imul(signature ^ y, 16777619)
      count++
    }
  }
  return { count, signature: signature >>> 0 }
}
