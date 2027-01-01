// Binned surface area heuristic. Pre-order skip pointers allow stackless
// traversal on OpenCL devices with limited private storage per worker.
export function hierarchy(source) {
  const length = source.length / 16
  const order = Uint32Array.from({length}, (_, i) => i)
  const tree = new Float32Array(length * 16)
  const bounds = new Float32Array(length * 9)
  for (let i = 0; i < length; ++i) for (let d = 0; d < 3; ++d) {
    const a = source[i*16+d], b = source[i*16+d+4], c = source[i*16+d+8]
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c)
    bounds[i*9+d] = lo
    bounds[i*9+d+3] = hi
    bounds[i*9+d+6] = (lo + hi) * .5
  }
  let n = 0
  const bins = 12
  const empty = () => [Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,0]
  function merge(a, b, j, count) {
    for (let d = 0; d < 3; d++) {
      a[d] = Math.min(a[d], b[j+d])
      a[d+3] = Math.max(a[d+3], b[j+d+3])
    }
    a[6] += count
  }
  function cost(box) {
    if (!box[6]) return 0
    const x = box[3]-box[0], y = box[4]-box[1], z = box[5]-box[2]
    return box[6] * (x*y + x*z + y*z)
  }
  function branch(a, b) {
    const node = n++ * 8, box = empty()
    for (let i = a; i < b; i++) merge(box, bounds, order[i]*9, 1)
    for (let d = 0; d < 3; d++) {
      tree[node+d] = box[d] - .00003
      tree[node+d+4] = box[3+d] + .00003
    }
    if (b-a <= 5) {
      tree[node+3] = a + 1
      tree[node+7] = b
      return
    }
    let best = Infinity, axis = 0, split = 0
    for (let d = 0; d < 3; d++) {
      const scale = (box[d+3]-box[d])/bins
      if (scale < .000001) continue
      const list = Array.from({length: bins}, empty)
      for (let i = a; i < b; ++i) {
        const off = order[i]*9
        const j = Math.max(0, Math.min(bins-1, Math.floor((bounds[off+d+6]-box[d])/scale)))
        merge(list[j], bounds, off, 1)
      }
      const lo = empty(), hi = empty(), left = []
      for (let i = 0; i < bins-1; i++) {
        merge(lo, list[i], 0, list[i][6])
        left.push(cost(lo))
      }
      for (let i = bins-1; i; --i) {
        merge(hi, list[i], 0, list[i][6])
        const c = left[i-1] + cost(hi)
        if (c < best && hi[6] > 0 && hi[6] < b-a) {
          best = c
          axis = d
          split = box[d] + scale*i
        }
      }
    }
    let mid = a
    for (let i = a; i < b; ++i) if (bounds[order[i]*9+axis+6] < split) {
      const t = order[i]
      order[i] = order[mid]
      order[mid++] = t
    }
    if (mid === a || mid === b) mid = (a+b) >>> 1
    branch(a,mid)
    branch(mid,b)
    tree[node+7] = n
  }
  branch(0,length)
  const triangles = new Float32Array(source.length)
  for (let i = 0; i < length; i++)
    triangles.set(source.subarray(order[i]*16, order[i]*16+16), i*16)
  return { nodes: tree.subarray(0, n*8), triangles }
}
