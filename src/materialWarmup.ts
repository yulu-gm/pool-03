import * as T from 'three'

// Only submit the material variants needed by the first view. Compiling a
// whole scene also visits hidden children, including unrelated rooms.
export function materialWarmup(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  target: T.WebGLRenderTarget,
  materials: T.ShaderMaterial[],
  mobile: boolean
) {
  // Three keys these programs by the presence of positions and normals.
  // Include both, plus UVs, just like the static meshes in these rooms.
  const proxy = new T.Mesh(new T.PlaneGeometry(), materials[0])
  const fresh = () => ({ submitted: 0, finished: 0, lastProgress: 0 })
  let batch = fresh()
  function prepare(background = false) {
    // Each context owns its counters, including any late completions after reset.
    const job = batch
    if (job.submitted === materials.length) {
      // Drivers that stop reporting progress can still link on first draw.
      return job.finished === materials.length || performance.now() - job.lastProgress > 45000
    }
    if (renderer.getContext().isContextLost()) return false
    const parallel = !mobile && renderer.extensions.has('KHR_parallel_shader_compile')
    if (background && (!parallel || job.finished !== job.submitted)) return false

    const done = () => {
      job.finished++
      job.lastProgress = performance.now()
    }
    // One at a time in the background or on constrained devices.
    const limit = parallel && !background ? materials.length : job.submitted + 1
    const saved = renderer.getRenderTarget()
    try {
      // Match the linear output used for the actual scene and probe passes.
      renderer.setRenderTarget(target)
      for (; job.submitted < limit; job.submitted++) {
        proxy.material = materials[job.submitted]
        void renderer.compileAsync(proxy, camera, scene).then(done, done)
      }
      job.lastProgress = performance.now()
    } finally {
      renderer.setRenderTarget(saved)
    }
    return false
  }
  return {
    prepare: () => prepare(),
    idle: () => prepare(true),
    progress: () => batch.finished + ' / ' + materials.length,
    invalidate() {
      batch = fresh()
    },
  }
}
