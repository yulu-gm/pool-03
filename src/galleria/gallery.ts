import * as T from 'three'
import { booth, reelLight } from './film'
import { procession } from './float'
import { sunOcclusion } from './shadow'
import { mallStages } from './build'
import { Joinery, type Batch } from './kit'
import { CX, CZ, pickup, JOIN } from './plan'
import { silvering } from './silvering'
import { roofSpray } from './roofSpray'
import { shopProbes } from './shops'
import { slide } from './freight'
import { lettering } from './print'
import { mallVert, mallFrag } from './shader'

export function gallery(
  renderer: T.WebGLRenderer,
  shared: Record<string, T.IUniform>,
  light: T.Texture,
  mobile: boolean,
  type: T.TextureDataType
) {
  const source = light.image as HTMLImageElement | ImageBitmap
  // Data URIs can signal load before the compressed pixels are ready.
  // Start decoding now, well ahead of a walk through the connecting doors.
  if ('decode' in source) void source.decode().catch(() => {})
  const scene = new T.Scene()
  const model = new T.Group()
  model.position.set(CX, 0, CZ)
  scene.add(model)
  const probe = new T.WebGLCubeRenderTarget(mobile ? 128 : 256, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const uniforms = {
    ...shared,
    tMallLight: { value: light },
    tLetter: { value: null as T.Texture | null },
    fieldsEnd: { value: 0 },
    banks: { value: 12 },
    sculptureY: { value: 0 },
    groove: { value: -1 },
    probeBake: { value: 0 },
    tCourt: { value: null as T.Texture | null },
    tide: { value: new T.Vector4() },
  }
  const spray = roofSpray(scene, uniforms)
  const rig = new T.Group()
  rig.position.set(CX, 0, CZ)
  scene.add(rig)
  const selectShop = shopProbes(renderer, scene, rig, uniforms, mobile, type)
  const solid = new T.ShaderMaterial({
    uniforms,
    vertexShader: mallVert,
    fragmentShader: mallFrag,
    toneMapped: false,
  })
  const silver = silvering(renderer, scene, solid, mobile, type)
  const glass = new T.ShaderMaterial({
    uniforms,
    vertexShader: mallVert,
    fragmentShader: mallFrag,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const foliage = new T.ShaderMaterial({
    uniforms,
    vertexShader: mallVert,
    fragmentShader: mallFrag,
    toneMapped: false,
    side: T.DoubleSide,
  })
  const order: { mesh: T.Mesh; box: T.Box3 }[] = []
  const offset = new T.Vector3(CX, 0, CZ)
  let target = model,
    sculptureVertices = 0
  function batch(g: Batch, isGlass: boolean) {
    const geo = new T.BufferGeometry()
    if (target !== model) for (let i = 1; i < g.light.length; i += 2) g.light[i] = ++sculptureVertices
    for (const [name, values, n] of [
      ['position', g.pos, 3],
      ['normal', g.normals, 3],
      ['paper', g.material, 4],
      ['uv', g.uv, 2],
      ['chart', g.light, 2],
    ] as const)
      geo.setAttribute(name, new T.Float32BufferAttribute(values, n))
    geo.setIndex(g.ix)
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, isGlass ? glass : g.tag === 'foliage' ? foliage : solid)
    if (g.tag === 'riseGlass') mesh.material = silver.lacquer
    else if (g.tag === 'eastRise' || g.tag === 'market' || g.tag === 'department' || g.tag === 'racks')
      mesh.layers.enable(3)
    if (!isGlass) mesh.layers.enable(2)
    mesh.name = g.tag
    target.add(mesh)
    if (target === model) {
      const box = geo.boundingBox!.clone().translate(offset).expandByScalar(0.014)
      if (mesh.name.startsWith('shutter')) box.expandByVector(new T.Vector3(0, 0, slide))
      if (mesh.name === 'platform') box.max.y += 5.2
      order.push({ mesh, box })
    }
  }
  const kit = new Joinery(batch)
  const actor = procession((name, draw) => {
    const maker = new Joinery(batch)
    maker.dynamic = true
    maker.group(name)
    target = new T.Group()
    draw(maker)
    maker.group('end')
    target.children.forEach((o) => {
      if (o instanceof T.Mesh) o.material = foliage
    })
    return target
  })
  rig.add(actor.base)
  Object.assign(uniforms, { drape: { value: actor.drape.offset }, patches: { value: actor.patches } })
  let shadows: ReturnType<typeof sunOcclusion>
  let pendingUpload = false
  let synchronous = false
  let cinema: ReturnType<typeof booth> | undefined
  const gate: { light: boolean; age: number; queued: boolean } = { light: false, age: -1, queued: false }
  function playback(light: boolean, age: number, queued: boolean, record = -1, outage = 0, arrival = 12) {
    uniforms.banks.value = arrival
    shared.houseLoss.value = Math.max(outage, 1 - T.MathUtils.smoothstep(arrival, 1.45, 6.72))
    uniforms.groove.value = record
    shared.gateLight.value =
      T.MathUtils.smoothstep(age, 0.211, 1.28) * (1 - T.MathUtils.smoothstep(age, 23.5, 24.47))
    gate.light = light
    gate.age = age
    gate.queued = queued
    cinema?.set(light, age, queued)
  }
  const lift = { height: 0, gap: 0, level: 0, transfer: 0 }
  function hoist(height: number, gap: number, level: number, transfer: number) {
    Object.assign(lift, { height, gap, level, transfer })
  }
  function motion() {
    actor.contact()
    uniforms.sculptureY.value = lift.height
    const p = actor.base.position
    uniforms.tide.value.set(p.x, p.z, actor.base.rotation.y, +actor.base.visible)
  }
  // Allocate just once. A single full WebP upload can stall the render thread
  // for several frames. Keep the original texture as the restoration source.
  let generation = 0
  function* uploadLight() {
    const band = document.createElement('canvas')
    band.width = source.width
    band.height = 256
    const ctx = band.getContext('2d', { alpha: false })
    if (!ctx) {
      renderer.initTexture(light)
      return
    }
    const strip = new T.CanvasTexture(band)
    const dest = new T.Vector2()
    try {
      for (;;) {
        const current = generation
        light.source.dataReady = false
        try {
          renderer.initTexture(light)
        } finally {
          light.source.dataReady = true
        }
        yield
        for (let y = 0; y < source.height && current === generation; y += 256) {
          const h = Math.min(256, source.height - y)
          if (band.height !== h) band.height = h
          ctx.drawImage(source, 0, y, source.width, h, 0, 0, source.width, h)
          renderer.copyTextureToTexture(strip, light, null, dest.set(0, y))
          yield
        }
        if (generation === current) break
      }
    } finally {
      strip.dispose()
      band.width = band.height = 1
    }
  }
  function* prepare() {
    target = model
    for (const stage of mallStages) {
      stage(kit)
      yield
    }
    Object.assign(uniforms, reelLight(kit))
    const tex = light.image as HTMLImageElement
    uniforms.fieldsEnd.value = kit.map.height
    if (
      tex.height !== kit.map.height + Math.ceil(sculptureVertices / 4096) ||
      tex.width !== 4096 ||
      kit.print.height > 4096
    )
      throw Error('Galleria chart mismatch. Rebuild with npm run bake:mall')
    const sheet = lettering(kit.plates.values(), Math.ceil(kit.print.height / 8) * 8, mobile ? 0.625 : 1)
    const paper = new T.CanvasTexture(sheet)
    paper.flipY = false
    paper.anisotropy = 4
    uniforms.tLetter.value = paper
    // Keep the mall's GPU allocations out of the pool pre-roll.
    pendingUpload = true
    yield
    yield* uploadLight()
    renderer.initTexture(paper)
    yield
    const preview = new T.PerspectiveCamera()
    let pending = 0
    const started = performance.now()
    const device = generation
    for (const variant of [solid, foliage, glass]) {
      const sample = order.find(({ mesh }) => mesh.material === variant)
      if (!sample) continue
      const saved = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(probe)
        pending++
        const finish = () => {
          pending--
        }
        void renderer.compileAsync(sample.mesh, preview, scene).then(finish, finish)
      } finally {
        renderer.setRenderTarget(saved)
      }
      yield
    }
    // Poll indirectly through Three's KHR_parallel_shader_compile support.
    // A lost device or a driver that never signals completion cannot hold boot.
    while (!synchronous && pending && generation === device && performance.now() - started < 8000) yield
    scene.visible = true
    shadows = sunOcclusion(renderer, scene, model, actor, mobile)
    Object.assign(uniforms, shadows.uniforms)
    cinema = booth(renderer, scene, actor, shadows, uniforms, mobile, type)
    silver.bind()
    motion()
    bakeCourt()
    scene.visible = false
    cinema.set(gate.light, gate.age, gate.queued)
  }
  function bakeCourt() {
    // A camera lamp left on in the garage cannot enter the reflection
    // probe that belongs to the central court.
    const lamp = shared.flash.value,
      floor = shared.floorMirror.value
    const lens = new T.CubeCamera(0.08, 69, probe)
    lens.position.set(CX, 3.31, CZ)
    try {
      shared.flash.value = shared.floorMirror.value = 0
      uniforms.probeBake.value = 1
      rig.visible = false
      lens.update(renderer, scene)
      uniforms.tCourt.value = probe.texture
    } finally {
      rig.visible = true
      uniforms.probeBake.value = 0
      shared.flash.value = lamp
      shared.floorMirror.value = floor
    }
  }
  // The procedural meshes and story state survive. Only GPU-generated
  // textures need another exposure. Defer this until the court is visible.
  let dirty = false
  function invalidate() {
    generation++
    if (!cinema) return
    selectShop.invalidate()
    cinema.invalidate()
    uniforms.tCourt.value = null
    dirty = true
  }
  scene.visible = false
  const sequence = prepare()
  const pivot = new T.Vector3(...pickup)
  function needle(o: T.Mesh) {
    const t = uniforms.groove.value
    const drop = T.MathUtils.smoothstep(t, 0.026, 0.442)
    const lift = T.MathUtils.smoothstep(t, 11.928, 12.519)
    const play = drop - lift
    const angle = (1 - play) * 0.662 - play * 0.143 * T.MathUtils.smoothstep(t, 0.64, 11.754)
    o.rotation.y = angle
    o.position.copy(pivot).applyQuaternion(o.quaternion).negate().add(pivot)
    o.position.y +=
      0.018 * (1 - T.MathUtils.smoothstep(t, 0.411, 0.581) + T.MathUtils.smoothstep(t, 11.719, 11.868))
  }
  function cull(frustum: T.Frustum, hidden: T.Mesh[]) {
    if (!scene.visible) return
    for (const { mesh, box } of order)
      if (mesh.visible && !frustum.intersectsBox(box)) {
        hidden.push(mesh)
        mesh.visible = false
      }
  }
  function view(p: T.Vector3) {
    const open = p.x > JOIN - 0.25 || (p.x > 31 && p.z < 5.7 && p.z > -30.46 && p.y < 3.58)
    if (!cinema) {
      // From the offices there are several rooms before the first sight
      // of this wing. For direct scene links, finish before the first frame.
      if (open) {
        // Only an out-of-band camera cut (e.g. the offline frame exporter)
        // can arrive here without passing through the entry scheduler.
        synchronous = true
        try {
          while (!sequence.next().done) {}
        } finally {
          synchronous = false
        }
      } else if (p.x > 17.3 && p.z < 22) sequence.next()
    }
    scene.visible = open
    if (!open || !cinema) return
    if (dirty) {
      for (const { mesh } of order) mesh.visible = true
      rig.visible = true
      shadows.roof()
      shadows.update(true)
      bakeCourt()
      dirty = false
    }
    const x = p.x - CX,
      z = Math.abs(p.z - CZ)
    // The lobby and auditorium have staggered doors. Their sight cones
    // cannot overlap in the middle of the seating block.
    const screened = p.y > 5.2 && x > 26.18 && z < 7.84 && 7.84 + (4 * (7.84 - z)) / (x - 26) > 10.58
    const full = (p.x > 67.8 && p.z > CZ + 1.46) || p.x > CX - 32.92
    // The subway has no view of the court. Its landings overlap the
    // neighbouring regions, so a visible doorway never loses its room.
    const localZ = p.z - CZ
    const street = localZ > 22.4
    const low = street || (x < -33.04 && localZ > 12.8)
    const foyer = full && !low
    const stairView = x > 21.92 && localZ > 6.7
    const passageView = x < -21 && localZ > -1.93
    spray(foyer && !screened, x, localZ)
    rig.visible = foyer
    if (foyer) {
      motion()
      shadows.update()
    }
    for (const { mesh } of order) {
      switch (mesh.name) {
        case 'market':
          mesh.visible = localZ > 12.5 || stairView
          break
        case 'underpass':
          mesh.visible = street || passageView
          break
        case 'eastRise':
        case 'riseGlass':
          mesh.visible = street || x > 18
          break
        case 'entry':
          mesh.visible = localZ < 14.1 || x < -32.9
          break
        case 'department':
        case 'racks':
          mesh.visible = foyer || x > 23
          break
        default:
          mesh.visible = foyer
      }
      if (mesh.name === 'stylus') needle(mesh)
      if (mesh.name === 'platform') mesh.position.y = lift.height
      if (mesh.name.startsWith('shutter')) {
        mesh.position.z =
          Number(mesh.name[7]) === lift.level ? (mesh.name.endsWith('a') ? 1 : -1) * lift.gap * slide : 0
      }
      if (mesh.name.startsWith('pilot'))
        mesh.visible =
          foyer &&
          Number(mesh.name.endsWith('b')) === lift.level &&
          (lift.transfer !== 5 || lift.height % 1 > 0.3)
    }
    if (p.x > 70 && (!low || x > 23)) {
      selectShop(p)
      cinema.advance(p)
    }
    if (screened) {
      rig.visible = false
      for (const { mesh } of order)
        mesh.visible =
          mesh.name === 'cinema' ||
          mesh.name === 'tickets' ||
          mesh.name === 'auditorium' ||
          mesh.name === 'gleanings' ||
          mesh.name === 'east'
    }
  }
  // Do the next bit of joinery during the pre-roll if the user hasn't
  // started walking. Direct-entry views use the same sequence.
  function preflight() {
    if (!cinema && !pendingUpload) sequence.next()
  }
  function prepareEntry() {
    return !!cinema || sequence.next().done
  }
  return {
    scene,
    view,
    actor,
    playback,
    cull,
    preflight,
    prepareEntry,
    hoist,
    invalidate,
    polish: silver.reflect,
  }
}
