import { materialWarmup } from './materialWarmup'
import { gallery } from './galleria/gallery'
import { mirrorNear } from './reflectPlane'
import { garageInView } from './galleria/plan'
import tideline from '../assets/tideline.webp?inline'
import { lowerBody } from './lensBody'
import { shiftShadows } from './shiftShadows'
import { silver } from './silver'
import * as T from 'three'
import { videoLight } from './fieldlight'
import { indoorProbes } from './reflections'
import { scenery } from './scenery'
import { historian } from './rewind'
import { securityMonitor } from './monitor'
import lightProbes from '../assets/volume.webp?inline'
import { surroundings, floorAt } from './transfer'
import { nightFrag } from './night'
import nightMap from '../assets/annex.webp?inline'
import { tracks } from './tracks'
import { createOperator, type Operator } from './operator'
import { decodeDV } from './dv'
import { createWater } from './water'
import { condensation } from './condensation'
import { airCycle } from './airCycle'
import { particles } from './particles'
import { bead } from './seep'
import { stairLights } from './stairRail'
import { makeFittings } from './fittings'
import { behindWall, spatialBatches } from './batches'
import { architecture } from './geometry'
import { buildingFrag, buildingVert } from './surfaces'
import { screenVert, airFrag, composite, filmFrag, reduceFrag } from './post'
import { autoControl, columnFrag } from './camcorder'
import { dropout, frontElement } from './transport'
import { gypsum, waveField } from './micro'
import { type Plan, SEA, SUN } from './plan'
import atlas from '../assets/atlas.json'
import preview from '../assets/material-mips.json'
import { freshAsset } from './retry'
import { downloadTexture, TextureLoadError, withDeadline } from './textureRequest'
import lightingMap from '../assets/lm.webp?inline'
import carpet from '../assets/dirty_carpet.webp?inline'
import wornTile from '../assets/worn_tile_floor.webp?inline'
import tileNormal from '../assets/worn_tile_floor_normal.webp?inline'
import glaze from '../assets/interior_tiles_rough.webp?inline'
import finishes from '../assets/craft.webp?inline'
import { elevations } from './roomProjection'
import guestLight from '../assets/guest-light.webp?inline'
import contacts from '../assets/contact.webp?inline'
import veneer from '../assets/walnut_veneer_02.webp?inline'
import mill from '../assets/metal_plate_02.webp?inline'
import plaster from '../assets/painted_plaster_wall.webp?inline'

type Uniforms = Record<string, T.IUniform>
const val = (value: any) => ({ value })
const vec = (...p: [number, number, number]) => new T.Vector3(...p)
const canvasSize = (canvas: HTMLCanvasElement) => {
  const b = canvas.getBoundingClientRect()
  return [Math.max(1, b.width), Math.max(1, b.height)]
}
function shader(uniforms: Uniforms, fragmentShader: string, vertexShader: string = screenVert) {
  const pass = vertexShader === screenVert
  return new T.ShaderMaterial({
    uniforms,
    fragmentShader,
    vertexShader,
    depthTest: !pass,
    depthWrite: !pass,
    toneMapped: false,
  })
}
function target(w = 2, h = 2, depth = false, type: T.TextureDataType = T.HalfFloatType) {
  const rt = new T.WebGLRenderTarget(w, h, {
    type,
    depthBuffer: depth,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  })
  if (depth) rt.depthTexture = new T.DepthTexture(w, h)
  return rt
}
function vp(cam: T.Camera, into: T.Matrix4) {
  return into.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
}
function makeShadow(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  sun: T.Vector3,
  matrix: T.Matrix4,
  size: number
) {
  const light = new T.OrthographicCamera(-45, 45, 22, -22, 0.1, 112)
  const center = vec(0.5, 2.92, -13.6)
  light.position.copy(center).addScaledVector(sun, 49)
  light.lookAt(center)
  light.layers.set(1)
  light.updateMatrixWorld()
  vp(light, matrix)
  const rt = new T.WebGLRenderTarget(size, size, { format: T.RedFormat, depthBuffer: true })
  const depth = (rt.depthTexture = new T.DepthTexture(size, size))
  depth.compareFunction = T.LessEqualCompare
  depth.magFilter = depth.minFilter = T.LinearFilter
  scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  renderer.setRenderTarget(rt)
  renderer.clear()
  renderer.render(scene, light)
  renderer.setRenderTarget(null)
  scene.overrideMaterial.dispose()
  scene.overrideMaterial = null
  return rt
}
export class WebGLUnavailable extends Error {}
export async function createRenderer(
  canvas: HTMLCanvasElement,
  plan: Plan,
  progress?: (done: number, total: number, bytes: number, retrying: boolean) => void,
  compatible = false
) {
  // Chromium can reject the high performance adapter while the default one still works.
  const context =
    (!compatible && canvas.getContext('webgl2', { alpha: true, powerPreference: 'high-performance' })) ||
    canvas.getContext('webgl2', { alpha: true })
  if (!context) throw new WebGLUnavailable()
  function device() {
    const gl = new T.WebGLRenderer({ canvas, context: context!, alpha: false })
    gl.setClearColor(0x000000, 1)
    gl.info.autoReset = false
    return gl
  }
  // Passes hold a renderer for their entire lifetime. Detach the previous
  // device's dispose listeners while its context is lost, before resizing
  // or reusing any render target on a different generation of GL objects.
  let active = device()
  const renderer = new Proxy({} as T.WebGLRenderer, {
    get: (_, key) => Reflect.get(active, key),
    set: (_, key, value) => Reflect.set(active, key, value),
  })
  canvas.addEventListener('webglcontextlost', () => active.dispose())
  canvas.addEventListener('webglcontextrestored', () => {
    active = device()
  })
  const mobile = compatible || matchMedia('(pointer: coarse)').matches
  const hdr = !compatible && renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.035, 85),
    reflected = new T.PerspectiveCamera()
  camera.rotation.order = 'YXZ'
  const field = gypsum(),
    waves = waveField()
  const loader = new T.TextureLoader()
  // Some browsers will accept a truncated response as soon as the WebP
  // header identifies its dimensions. Verify the RIFF data before decoding.
  let bytes = 0
  let displayBytes = 0
  const retrying = new Set<string>()
  const report = () => progress?.(done, maps.length, bytes, retrying.size > 0)
  function received(n: number) {
    bytes += n
    if (done < maps.length && bytes - displayBytes >= 100000) {
      displayBytes = bytes
      report()
    }
  }
  async function bitmap(path: string): Promise<T.Texture> {
    return withDeadline(async (signal, arm) => {
      const chart = path === tideline && typeof createImageBitmap === 'function'
      const inline = path.startsWith('data:')
      if (inline && !chart) return loader.loadAsync(path)
      const file = inline
        ? await (await fetch(path, { signal })).blob()
        : await downloadTexture(path, signal, arm, received)
      arm(15000)
      return decodeWebP(file, signal, chart)
    })
  }
  async function decodeWebP(file: Blob, signal: AbortSignal, chart: boolean) {
    if (file.size < 20) throw new TextureLoadError()
    const head = new DataView(await file.slice(0, 12).arrayBuffer())
    if (
      head.getUint32(0) !== 0x52494646 ||
      head.getUint32(8) !== 0x57454250 ||
      head.getUint32(4, true) + 8 !== file.size
    )
      throw new TextureLoadError()
    if (signal.aborted) throw new TextureLoadError()
    // Decode the light chart directly from compressed bytes. Converting a
    // cached HTMLImageElement at the doorway can synchronously decode it again.
    if (chart) {
      try {
        const image = await createImageBitmap(file)
        if (signal.aborted) {
          image.close()
          throw new TextureLoadError()
        }
        const texture = new T.Texture(image)
        texture.needsUpdate = true
        return texture
      } catch (error) {
        if (signal.aborted) throw error
        // Older browsers can still decode WebP through the DOM loader.
      }
    }
    const local = URL.createObjectURL(file)
    const release = () => URL.revokeObjectURL(local)
    signal.addEventListener('abort', release, { once: true })
    try {
      const texture = await loader.loadAsync(local)
      await (texture.image as HTMLImageElement).decode()
      return texture
    } finally {
      signal.removeEventListener('abort', release)
      release()
    }
  }
  // Pair each detail map with its own lowest mip. Light charts and probe
  // coordinates are precise data, so never use a resized image in their place.
  const maps: [string, string?][] = [
    [lightingMap],
    [carpet, preview.carpet],
    [plaster, preview.plaster],
    [wornTile, preview.wornTile],
    [tileNormal, preview.tileNormal],
    [glaze, preview.glaze],
    [nightMap],
    [lightProbes],
    [veneer, preview.veneer],
    [mill, preview.mill],
    [contacts],
    [guestLight],
    [finishes, preview.craft],
    [tideline],
  ]
  const recovering = new Set<string>()
  let done = 0,
    restored = 0
  report()
  async function refresh(map: T.Texture, url: string) {
    recovering.add(url)
    const update = async (attempt: number, delay: number) => {
      const full = await bitmap(await freshAsset(url, attempt, delay))
      // Uniforms across water, props and walls point to this same object.
      // Release the smaller GPU allocation before changing its dimensions.
      map.dispose()
      map.image = full.image
      map.needsUpdate = true
      recovering.delete(url)
      restored++
    }
    for (const [attempt, delay] of [
      [2, 1511],
      [3, 5173],
    ]) {
      try {
        await update(attempt, delay)
        return
      } catch {}
    }
    if (!navigator.onLine)
      window.addEventListener(
        'online',
        () => {
          void update(4, 311).catch(() => {})
        },
        { once: true }
      )
  }
  async function read([url, miniature]: [string, string?]) {
    let image: T.Texture
    try {
      image = await bitmap(url)
    } catch {
      if (url.startsWith('data:')) throw new TextureLoadError()
      retrying.add(url)
      report()
      try {
        image = await bitmap(await freshAsset(url, 1, 223))
      } catch {
        if (miniature) {
          image = await bitmap('data:image/webp;base64,' + miniature).catch(() => {
            throw new TextureLoadError()
          })
          void refresh(image, url)
        } else {
          try {
            image = await bitmap(await freshAsset(url, 2, 914))
          } catch {
            throw new TextureLoadError()
          }
        }
      }
    }
    retrying.delete(url)
    done++
    report()
    return image
  }
  // Do not start a network deadline on fourteen transfers queued behind
  // each other. Inline files bypass the network and keep the offline fast path.
  const textures: T.Texture[] = new Array(maps.length)
  const remote = maps.flatMap(([path], i) => (path.startsWith('data:') ? [] : [i]))
  remote.sort((a, b) => Number(!!maps[a][1]) - Number(!!maps[b][1]))
  let failed = false
  const load = async (i: number) => {
    try {
      textures[i] = await read(maps[i])
    } catch (error) {
      failed = true
      throw error
    }
  }
  const worker = async () => {
    while (remote.length && !failed) await load(remote.shift()!)
  }
  await Promise.all([
    ...maps.flatMap(([path], i) => (path.startsWith('data:') ? [load(i)] : [])),
    ...Array.from({ length: Math.min(6, remote.length) }, worker),
  ])
  if (context.isContextLost()) {
    await new Promise<void>((resolve) =>
      canvas.addEventListener('webglcontextrestored', () => resolve(), { once: true })
    )
  }
  const [lm, pile, paint, ceramic, damage, sheen, lm2, probes, oak, steel, occlusion, inn, craft, mallLight] =
    textures
  for (const tex of [pile, paint, ceramic, damage, sheen, oak, steel]) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  }
  // The 4096-wide contact atlas and glaze sample only red. The tile
  // normal uses XY. Keep every texel without uploading unused channels.
  occlusion.format = sheen.format = T.RedFormat
  damage.format = T.RGFormat
  craft.flipY = false
  craft.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  mallLight.flipY = false
  mallLight.generateMipmaps = false
  mallLight.minFilter = mallLight.magFilter = T.LinearFilter
  inn.flipY = false
  inn.generateMipmaps = false
  inn.minFilter = inn.magFilter = T.LinearFilter
  occlusion.flipY = false
  occlusion.generateMipmaps = false
  occlusion.minFilter = occlusion.magFilter = T.LinearFilter
  probes.flipY = false
  probes.generateMipmaps = false
  probes.minFilter = probes.magFilter = T.LinearFilter
  lm2.flipY = false
  lm2.generateMipmaps = false
  lm2.minFilter = lm2.magFilter = T.LinearFilter
  lm.flipY = false
  lm.generateMipmaps = false
  lm.minFilter = lm.magFilter = T.LinearFilter
  if (plan.faces.length !== atlas.rects.length) throw Error('Rebuild static lighting with npm run bake')
  const depthSize = Math.min(renderer.capabilities.maxTextureSize, mobile ? 2048 : 4096)
  const mounted = videoLight(renderer, scene, mobile)
  const u: Uniforms = {
    plantState: val(new T.Vector4(1, 0, 1, 1)),
    slipstream: val(new T.Vector4()),
    contacts: val(Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0))),
    tLight: val(lm),
    tProbes: val(probes),
    tGear: val(lm2),
    tInn: val(inn),
    clay: val(0),
    tElevations: val(null),
    elevationReady: val(0),
    tCraft: val(craft),
    floorMirror: val(0),
    mirrorHeight: val(0),
    emergency: val(0),
    steam: val(1),
    blackout: val(0),
    candle: val(1),
    corridor: val(0),
    warden: val(new T.Vector4()),
    tPile: val(pile),
    tCeramic: val(ceramic),
    tDamage: val(damage),
    tSheen: val(sheen),
    tContact: val(occlusion),
    tWalnut: val(oak),
    tSteel: val(steel),
    tPaint: val(paint),
    tField: val(field),
    gateLight: val(0),
    houseLoss: val(0),
    tWave: val(waves),
    tSun: val(null),
    sunMatrix: val(new T.Matrix4()),
    toSun: val(vec(...SUN).normalize()),
    sunColor: val(new T.Vector3().fromArray(atlas.strength)),
    time: val(0),
    spray: val(new T.Vector4(5.34, 16.888, 1, 1)),
    wet: val(1),
    mirror: val(0),
    mirrorVP: val(new T.Matrix4()),
    tMirror: val(null),
    flash: val(0),
    ...mounted.uniforms,
    air: val(0),
    drift: val(0),
    flicker: val(1),
    quality: val(mobile ? 1 : 2),
    eye: val(camera.position),
    cam: val(new T.Matrix3()),
    lens: val(new T.Vector2()),
    clipZ: val(new T.Vector2(camera.near, camera.far)),
    size: val(new T.Vector2()),
    mist: val(1),
    wake: val(Array.from({ length: 8 }, () => new T.Vector2())),
    ripples: val(Array.from({ length: 8 }, () => new T.Vector4(0, 0, -20, 0))),
  }
  const shadowBody = createOperator(plan, u.toSun.value, mobile)
  const marks = tracks(plan),
    underfoot = shiftShadows(plan)
  Object.assign(u, shadowBody.uniforms, marks.uniforms, underfoot.uniforms)
  const water = createWater(renderer, plan, u, mobile, hdr)
  const lights = stairLights(plan)
  Object.assign(u, lights)
  const mat = shader(u, buildingFrag, buildingVert)
  mat.defines.PANELS = lights.stairLamps.value.length
  const room = new T.Mesh(architecture(plan, false), mat),
    sky = new T.Mesh(architecture(plan, true), mat)
  room.layers.enable(1)
  const other = new T.Mesh(
    architecture(plan, false, true),
    shader({ ...u, tLight: val(lm2) }, nightFrag, buildingVert)
  )
  const dry = spatialBatches(room, plan, true),
    annex = spatialBatches(other, plan, true)
  scene.add(dry.root, sky, annex.root)
  u.tEnv = val(null)
  const furniture = spatialBatches(makeFittings(plan, u, lights), plan)
  const fittings = furniture.root
  scene.add(fittings)
  const architectureRoots = new Set(scene.children)
  // Both static passes need the full building, regardless of the current room.
  function withArchitecture(render: () => void) {
    const saved = renderer.getRenderTarget()
    const visibility = scene.children.map((o) => o.visible)
    for (const child of scene.children) child.visible = architectureRoots.has(child)
    for (const parts of [dry, annex, furniture]) for (const mesh of parts.subsets) mesh.visible = true
    try {
      render()
    } finally {
      scene.children.forEach((o, i) => {
        o.visible = visibility[i]
      })
      renderer.setRenderTarget(saved)
    }
  }
  let shadow = makeShadow(renderer, scene, u.toSun.value, u.sunMatrix.value, depthSize)
  u.tSun.value = shadow.depthTexture
  const probeTex = new T.WebGLCubeRenderTarget(mobile ? 128 : 256, {
    type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const probe = new T.CubeCamera(0.045, 68, probeTex)
  probe.position.set(-1.6, 1.36, 4.6)
  // A first visit from the mall must bake the same static reflections as
  // a cold start at the pool, independent of the last frame's lighting.
  const probeState = [
    'time', 'wet', 'flicker', 'flash', 'clay', 'emergency', 'blackout', 'candle',
    'corridor', 'hasOperator', 'hasTracks', 'bounceReady', 'spray',
  ].map((key) => [u[key], key === 'spray' ? u[key].value.clone() : u[key].value] as const)
  function exposePool() {
    const previous = probeState.map(([uniform]) => uniform.value)
    for (const [uniform, value] of probeState) uniform.value = value
    fittings.visible = false
    u.mirror.value = 1
    try {
      probe.update(renderer, scene)
      u.tEnv.value = probeTex.texture
    } finally {
      u.mirror.value = 0
      probeState.forEach(([uniform], i) => {
        uniform.value = previous[i]
      })
    }
  }
  Object.assign(u, {
    indoor: val(null),
    reflectRegion: val(0),
    reflectOrigin: val(vec(0, 0, 0)),
    reflectRoomMin: val(vec(0, 0, 0)),
    reflectRoomMax: val(vec(0, 0, 0)),
  })
  const drops = bead(u)
  scene.add(drops.sparks)
  const dew = condensation(plan, u)
  scene.add(dew.group)
  const objects = scenery(plan, u)
  const pool = materialWarmup(renderer, scene, camera, probeTex, [objects.studio.mat, other.material, mat], mobile)
  objects.studio.copies.compose()
  scene.add(objects.group)
  const prepareElevation = elevations(renderer, other, objects.sections, u, mobile, type)
  const selectReflection = indoorProbes(renderer, plan, [room, other], objects.sections, u, mobile, type)
  const monitor = securityMonitor(renderer, scene, objects, shadowBody, u)
  const airFX = particles(u)
  scene.add(airFX)
  const mall = gallery(renderer, u, mallLight, mobile, type)
  scene.add(mall.scene)
  function showRoom(p: T.Vector3) {
    mall.view(p)
    annex.root.visible = objects.group.visible = garageInView(p.x, p.z)
    if (!annex.root.visible) {
      dry.root.visible = sky.visible = fittings.visible = false
      return
    }
    const night = p.x > 21 && p.x < 36.4 && p.z < -30.43
    dry.root.visible = sky.visible = fittings.visible = !night
    dry.tick(p)
    annex.tick(p)
    furniture.tick(p)
  }
  const review = historian(renderer, scene, objects, shadowBody, u, showRoom)
  const boots = lowerBody(u, shadowBody, scene)
  const caseGlass = silver(renderer, scene, plan, u, review, shadowBody, mobile, type, drawRoom)
  const base = target(2, 2, true, type),
    mirror = target(2, 2, true, type),
    combined = target(2, 2, false, type)
  // Use explicit multisample coverage for sub-pixel mullions and
  // mouldings. Resolve the depth attachment too, for the camera pass.
  const gl = renderer.getContext() as WebGL2RenderingContext
  const formats: number[] = Array.from(
    gl.getInternalformatParameter(gl.RENDERBUFFER, hdr ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES) ?? []
  )
  const aa = mobile ? 0 : Math.max(0, ...formats.filter((n) => n <= 4))
  mirror.texture.generateMipmaps = true
  mirror.texture.minFilter = T.LinearMipmapLinearFilter
  const blur = Array.from({ length: 5 }, () => target(2, 2, false, type))
  const sensor = [target(2, 2, false, T.UnsignedByteType), target(2, 2, false, T.UnsignedByteType)]
  const video = val(1)
  const glass = frontElement()
  const scaleEV = val(hdr ? 1 : 5.6)
  const column = target(2, 1, false, T.UnsignedByteType)
  const spill = shader({ source: val(blur[0].texture), tAuto: val(null), lensShift: val(0) }, columnFrag)
  const decode = shader(
    {
      sensor: val(null),
      otherField: val(null),
      tAuto: val(null),
      size: u.size,
      time: u.time,
      previous: val(0),
      period: val(0),
      mode: video,
      conceal: val(new T.Vector4(0, 0, -1, 0)),
    },
    decodeDV
  )
  // End-of-tape muting is baked into the recording, including clean mode.
  const tail = shader(
    { amount: val(0), time: u.time },
    `
    varying vec2 st;
    uniform float amount,time;
    float hash(vec2 p){vec3 n=fract(p.xyx*vec3(.131,.124,.173));n+=dot(n,n.yzx+72.19);return fract((n.x+n.y)*n.z);}
    void main(){
      float y=floor(st.y*480.),f=floor(time*29.97);
      float line=hash(vec2(y,f)), n=hash(vec2(floor(st.x*564.)+f*63.,y));
      float slip=(1.-amount)*(.78+.3*line)+.032*(1.-smoothstep(.0,.024,st.y));
      float s=step(.94,hash(vec2(y*.291,f)))*.053*slip;
      vec3 mute=vec3(.015,.051,.306)+.005*line+.012*n+s;
      gl_FragColor=vec4(mix(mute,vec3(n*.7),slip*.68),amount);
    }`
  )
  tail.transparent = true
  // A fraction of one code value per frame is significant to the motors.
  // The camera words need high precision but occupy only a handful of pixels.
  const levels = Array.from({ length: 2 }, () => {
    const state = target(4, hdr ? 1 : 2, false, hdr ? T.FloatType : T.UnsignedByteType)
    state.texture.minFilter = state.texture.magFilter = T.NearestFilter
    return state
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial())
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  quad.frustumCulled = false
  const pass = (m: T.ShaderMaterial, rt: T.WebGLRenderTarget | null) => {
    quad.material = m
    renderer.setRenderTarget(rt)
    renderer.render(quad, quadCam)
  }
  const air = target(2, 2, false, type)
  const fog = shader({ ...u, tDepth: val(base.depthTexture) }, airFrag)
  const mix = shader(
    {
      ...u,
      video,
      tMirrorDepth: val(null),
      tAir: val(air.texture),
      tBase: val(base.texture),
      tDepth: val(base.depthTexture),
    },
    composite(plan)
  )
  const down = shader({ source: val(null), pitch: val(new T.Vector2()) }, reduceFrag)
  const meter = shader(
    {
      source: val(blur[4].texture),
      detail: val(blur[0].texture),
      video,
      scaleEV,
      resetMeter: val(1),
      zoomPower: val(1),
      history: val(null),
      tDepth: val(base.depthTexture),
      clipZ: u.clipZ,
      dt: val(0),
    },
    autoControl
  )
  const spray = Array.from({ length: 5 }, () => new T.Vector4(0.5, 0.5, 0.0, -20))
  let splashed = -20
  const film = shader(
    {
      droplets: val(spray),
      condensate: val(new T.Vector2()),
      tColumn: val(column.texture),
      scaleEV,
      splash: val(0),
      source: val(combined.texture),
      oldFromNew: val(new T.Matrix4()),
      shutter: val(0),
      tDepth: val(base.depthTexture),
      tAuto: val(null),
      blur0: val(blur[0].texture),
      blur1: val(blur[1].texture),
      blur2: val(blur[2].texture),
      blur3: val(blur[3].texture),
      blur4: val(blur[4].texture),
      grade: val(1),
      roomResponse: val(new T.Vector3()),
      lensFactor: val(0),
      clipZ: u.clipZ,
      pitch: val(new T.Vector2()),
      time: u.time,
      tField: u.tField,
      video,
      clay: u.clay,
      quality: u.quality,
      exposure: val(1.04),
    },
    filmFrag
  )
  const previousVP = new T.Matrix4(),
    currentVP = new T.Matrix4(),
    tmpMatrix = new T.Matrix4()
  const lastPosition = new T.Vector3(),
    response = new T.Vector3()
  let scale = 1,
    width = 1,
    height = 1,
    ping = 0,
    rippleID = 0,
    sampleReady = false,
    lensReady = false
  function resize(requested = scale) {
    scale = requested
    const [w, h] = canvasSize(canvas)
    const pxBudget = mobile ? 1_700_000 : 3_680_000
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(pxBudget / (w * h))) * scale
    // Even pixel dimensions allow hardware video encoders to record the full
    // frame. The tape setting keeps an exact 4:3 sample aspect at every DPR.
    if (video.value === 2 && Math.abs(w / h - 4 / 3) < 0.01) {
      const units = Math.max(1, Math.round((w * dpr) / 8))
      width = 8 * units
      height = 6 * units
    } else {
      width = Math.max(2, Math.round((w * dpr) / 2) * 2)
      height = Math.max(2, Math.round((h * dpr) / 2) * 2)
    }
    renderer.setSize(width, height, false)
    sensor.forEach((t) => t.setSize(width, height))
    column.setSize(Math.min(width, 960), 1)
    const samples = u.quality.value > 1.5 ? aa : 0
    if (base.samples !== samples) {
      base.dispose()
      base.samples = samples
    }
    base.setSize(width, height)
    combined.setSize(width, height)
    air.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1))
    const ref = mobile ? 0.56 : u.quality.value === 2 ? 0.8 : 0.58
    mirror.setSize(Math.max(1, Math.round(width * ref)), Math.max(1, Math.round(height * ref)))
    blur.forEach((r, i) => r.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    u.size.value.set(width, height)
    film.uniforms.pitch.value.set(1 / width, 1 / height)
    // While the view is dry, the mirror pass can be dormant for many
    // frames after a resize. Sampling a disposed depth texture during
    // that gap would reallocate storage at its previous dimensions.
    u.tMirror.value = null
    mix.uniforms.tMirrorDepth.value = null
    mix.uniforms.tDepth.value = base.depthTexture
    fog.uniforms.tDepth.value = base.depthTexture
    film.uniforms.tDepth.value = base.depthTexture
    meter.uniforms.tDepth.value = base.depthTexture
    sampleReady = false
  }
  resize()
  // Save the second scene render when the dry office fills the view.
  const frustum = new T.Frustum()
  const inView = (box: T.Box3) => frustum.intersectsBox(box)
  const basins = plan.water.map(
    ([x0, x1, z0, z1]) =>
      new T.Box3(vec(x0 - 0.01, SEA - 0.01, z0 - 0.01), vec(x1 + 0.01, SEA + 0.01, z1 + 0.01))
  )
  const targetPos = new T.Vector3()
  // The enclosing spheres of eight-storey batches reach into the lobby
  // and behind the operator. Use the measured box for each camera. A
  // reflected window can remain visible after its real counterpart has
  // left the direct view, so restore visibility between the two passes.
  const reflectedVolume = new T.Frustum()
  const hidden: T.Mesh[] = []
  // The same static chunks can be visible through three different lenses.
  // Count the maximum refracted height: a submerged plank may project
  // almost onto the surface at grazing incidence. Leave room for leaves,
  // loose labels and cloth that move in the vertex shader.
  const limits = [...objects.sections, ...dry.subsets, ...annex.subsets, ...furniture.subsets].map((obj) => {
    const box = obj.geometry.boundingBox!.clone().expandByScalar(0.084)
    if (box.min.y < SEA) box.max.y = Math.max(box.max.y, 0.09)
    return { obj, box }
  })
  function drawRoom(lens: T.Camera, volume: T.Frustum) {
    mall.cull(volume, hidden)
    for (const { obj, box } of limits) {
      if (obj.visible && !volume.intersectsBox(box)) {
        obj.visible = false
        hidden.push(obj)
      }
    }
    try {
      renderer.render(scene, lens)
    } finally {
      for (const obj of hidden) obj.visible = true
      hidden.length = 0
    }
  }
  function prepareMirror(plane: number) {
    const e = camera.position
    reflected.position.set(e.x, 2 * plane - e.y, e.z)
    reflected.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    reflected.up.y *= -1
    camera.getWorldDirection(targetPos)
    targetPos.y *= -1
    reflected.lookAt(targetPos.add(reflected.position))
    reflected.projectionMatrix.copy(camera.projectionMatrix)
    reflected.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    reflected.updateMatrixWorld()
    // Oblique near clipping is required upstairs. Otherwise the ceiling
    // on the storey below intercepts the virtual camera's rays.
    if (plane > 0) mirrorNear(reflected, 0, 1, 0, -plane - 0.008)
    vp(reflected, u.mirrorVP.value)
    airFX.visible = false
    u.mirror.value = 1
    u.tMirror.value = null
    renderer.setRenderTarget(mirror)
    reflectedVolume.setFromProjectionMatrix(u.mirrorVP.value)
    drawRoom(reflected, reflectedVolume)
    u.mirror.value = 0
    u.tMirror.value = mirror.texture
    mix.uniforms.tMirrorDepth.value = mirror.depthTexture
    airFX.visible = true
  }
  function ripple(x: number, z: number, now: number, power: number, vx = 0, vz = 0) {
    water.impact(x, z, now, power, vx, vz)
    // Only a lens held within splash range catches spray. Most of the time
    // there is no moisture between the camera and the scene.
    const h = camera.position.y - SEA
    if (
      h < 0.555 &&
      power > 0.564 &&
      Math.hypot(vx, vz) > 0.49 &&
      now - splashed > 9.3 &&
      Math.hypot(camera.position.x - x, camera.position.z - z) < 0.52
    ) {
      splashed = now + 0.128
      let seed = Math.floor(x * 4153 + z * 3117 + now * 157)
      const pick = () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
        return seed / 4294967296
      }
      const left = pick() > 0.5
      spray.forEach((drop, i) => {
        const along = pick() * 0.29 + 0.087
        drop.set(
          i > 2 !== left ? along : 1 - along,
          0.073 + pick() * 0.554,
          (i === 0 ? 0.037 : 0.009) + pick() * 0.019,
          splashed + 0.136 * pick()
        )
      })
    }
    u.wake.value[rippleID].set(vx, vz)
    u.ripples.value[rippleID].set(x, z, now, power)
    rippleID = (rippleID + 1) % 8
  }
  function draw(now: number, dt: number, wet: number, light: number, body?: Operator) {
    renderer.info.reset()
    u.time.value = now
    const gap = lastPosition.distanceToSquared(camera.position)
    const cut = gap > 3.24 || !sampleReady
    const splice = !lensReady || gap > 3.24
    const { haze, tracks } = glass.advance(
      camera.position.x,
      camera.position.y,
      camera.position.z,
      wet,
      u.steam.value,
      dt,
      splice
    )
    film.uniforms.condensate.value.set(haze, tracks)
    const env = surroundings(camera.position.x, camera.position.y, camera.position.z)
    response.set(env.cool, env.haze, env.shoulder)
    film.uniforms.roomResponse.value.lerp(response, cut ? 1 : 1 - Math.exp(-dt * 2.27))
    u.wet.value += (wet - u.wet.value) * (cut ? 1 : 1 - Math.exp(-dt * 4.65))
    u.flash.value = light
    const cycle = airCycle(now)
    u.air.value = cycle.air
    u.drift.value = cycle.drift
    u.flicker.value =
      cycle.ballast +
      Math.sin(now * 13.5) * 0.004 +
      Math.sin(now * 97.1) * 0.009 -
      0.045 * Math.pow(Math.max(0, Math.sin(now * 0.71)), 32) * Math.sin(now * 51)
    camera.updateMatrixWorld()
    vp(camera, currentVP)
    film.uniforms.oldFromNew.value.multiplyMatrices(previousVP, tmpMatrix.copy(currentVP).invert())
    const continuous = !cut && dt > 0.00001 && dt < 0.098
    film.uniforms.splash.value = now >= splashed && now - splashed < 8.5 ? 1 : 0
    const shutter = video.value ? (video.value === 2 ? 0.0167 : 0.01365) : 0.0072
    film.uniforms.shutter.value = continuous ? Math.min(1.45, shutter / dt) : 0
    previousVP.copy(currentVP)
    lastPosition.copy(camera.position)
    const proj = camera.projectionMatrix.elements
    u.lens.value.set(1 / proj[0], 1 / proj[5])
    const zoomPower = Math.max(1, proj[5] / 1.53986)
    meter.uniforms.zoomPower.value = zoomPower
    film.uniforms.lensFactor.value = 0.000242 * height * proj[5] * proj[5]
    spill.uniforms.lensShift.value =
      0.006 * T.MathUtils.smoothstep(film.uniforms.lensFactor.value, 0.46, 2.94)
    u.cam.value.setFromMatrix4(camera.matrixWorld)
    frustum.setFromProjectionMatrix(currentVP)
    const x = camera.position.x,
      z = camera.position.z
    const moon = x > 21 && x < 36.4 && z < -30.43
    const wing = !moon && (x > 31.82 || z > 26)
    const slab = floorAt(x, camera.position.y, z)
    const reflectedFloor = !moon && slab.power > 0.001
    // Looking back through the birthday room doorway can reveal the fourth
    // pool even with both feet on the dry side of the opening.
    const reflecting =
      (!wing && wet > 0.004) ||
      ((!wing || x < 9.68) && basins.some((b) => inView(b) && !behindWall(plan, b, camera.position)))
    u.floorMirror.value = reflectedFloor ? slab.power : 0
    u.mirrorHeight.value = slab.floor
    // The dividing walls belong to the first atlas on both sides. They can
    // still be seen from the ends of the two new wings.
    underfoot.hide()
    caseGlass.hide()
    // The mall beyond the bend has no sightline to either reflection.
    if (garageInView(x, z)) {
      if (!u.tEnv.value) withArchitecture(exposePool)
      prepareElevation(x > 6.5 && x < 53.3 && z > 22)
    }
    showRoom(camera.position)
    selectReflection(camera.position)
    drops.tick(now, camera.position)
    dew.tick(now, camera.position)
    objects.casework.orderPose(camera, now)
    objects.tick(now, camera.position)
    marks.tick(now)
    shadowBody.draw(renderer, camera, u.quality.value > 0.5 ? body : undefined)
    mounted.draw(camera, light, u.quality.value)
    monitor.update(now, camera, body)
    review.update(now, camera)
    underfoot.tick(body, camera, u.contacts.value[0])
    water.tick(now, dt, camera, reflecting)
    if (reflecting || reflectedFloor) prepareMirror(reflectedFloor ? slab.floor : SEA)
    mall.polish(camera, frustum)
    caseGlass.update(camera, frustum, body)
    renderer.setRenderTarget(base)
    boots.show(camera, body)
    drawRoom(camera, frustum)
    boots.hide()
    pass(fog, air)
    pass(mix, combined)
    let last = combined
    for (const dest of blur) {
      down.uniforms.source.value = last.texture
      down.uniforms.pitch.value.set(1 / last.width, 1 / last.height)
      pass(down, dest)
      last = dest
    }
    meter.uniforms.history.value = levels[ping].texture
    meter.uniforms.dt.value = dt
    meter.uniforms.resetMeter.value = splice ? 1 : 0
    sampleReady = lensReady = true
    ping = 1 - ping
    pass(meter, levels[ping])
    film.uniforms.tAuto.value = levels[ping].texture
    if (video.value === 0) pass(film, null)
    else {
      const damage = video.value === 2 && continuous ? dropout(now) : null
      decode.uniforms.conceal.value.set(damage?.x ?? 0, damage?.y ?? 0, damage?.age ?? -1, damage?.seed ?? 0)
      spill.uniforms.tAuto.value = levels[ping].texture
      pass(spill, column)
      pass(film, sensor[ping])
      decode.uniforms.sensor.value = sensor[ping].texture
      decode.uniforms.otherField.value = sensor[1 - ping].texture
      decode.uniforms.tAuto.value = levels[ping].texture
      decode.uniforms.previous.value = continuous ? 1 : 0
      decode.uniforms.period.value = Math.max(0.001, dt)
      pass(decode, null)
    }
    if (tail.uniforms.amount.value > 0) {
      const auto = renderer.autoClear
      renderer.autoClear = false
      try {
        pass(tail, null)
      } finally {
        renderer.autoClear = auto
      }
    }
  }
  function clearWaves() {
    lensReady = false
    water.clear()
    marks.clear()
    splashed = -20
    for (const d of spray) d.set(0.5, 0.5, 0, -20)
    for (const e of u.ripples.value) e.set(0, 0, -20, 0)
    for (const v of u.wake.value) v.set(0, 0)
  }
  function setVideoMode(m: string) {
    const clay = m === 'clay' ? 1 : 0
    const n = m === 'clean' || clay ? 0 : m === 'tape' ? 2 : 1
    if (n !== video.value || clay !== u.clay.value) {
      u.clay.value = clay
      video.value = n
      lensReady = sampleReady = false
    }
  }
  function setQuality(q: number, factor = scale) {
    u.quality.value = q
    resize(factor)
  }
  function setLook(grade: number, exposure: number) {
    film.uniforms.grade.value = grade
    film.uniforms.exposure.value = exposure
  }
  // Use a tiny offscreen target for the same linear output variant as
  // the main passes. Let parallel drivers link between animation frames.
  function* prepareCamera() {
    for (const m of [fog, mix, meter, film, decode]) {
      const saved = renderer.getRenderTarget()
      const material = quad.material
      try {
        renderer.setRenderTarget(m === decode || (m === film && !video.value) ? null : levels[0])
        quad.material = m
        renderer.compile(quad, quadCam)
      } finally {
        quad.material = material
        renderer.setRenderTarget(saved)
      }
      yield
    }
  }
  // Context loss discards the linked programs and GPU-generated images.
  function restoreGraphics() {
    renderer.resetState()
    renderer.setRenderTarget(null)
    renderer.setClearColor(0x000000, 1)
    sampleReady = lensReady = false
    water.clear()
    pool.invalidate()
    prepareElevation.invalidate()
    selectReflection.invalidate()
    mall.invalidate()
    monitor.invalidate()
    review.invalidate()
    u.floorMirror.value = 0
    u.tEnv.value = null
    withArchitecture(() => {
      shadow.dispose()
      shadow = makeShadow(renderer, scene, u.toSun.value, u.sunMatrix.value, Math.min(depthSize, 2048))
      u.tSun.value = shadow.depthTexture
    })
  }
  return {
    pool,
    prepareCamera,
    restoreGraphics,
    camera,
    renderer,
    objects,
    monitor,
    review,
    caseGlass,
    draw,
    resize,
    ripple,
    endOfTape: (amount: number) => {
      tail.uniforms.amount.value = amount
    },
    profile: () => ({
      response: film.uniforms.roomResponse.value.toArray(),
      wet: u.wet.value,
      mirror: u.mirrorHeight.value,
      power: u.floorMirror.value,
      shutter: film.uniforms.shutter.value,
    }),
    // Readback only on explicit QA requests, never during live metering.
    instrument: () => {
      const data = hdr ? new Float32Array(16) : new Uint8Array(16)
      renderer.readRenderTargetPixels(levels[ping], 0, 0, 4, 1, data)
      const r = Array.from(data, (x) => (hdr ? x : x / 255))
      return {
        exposure: r[0] * scaleEV.value,
        grey: r[1],
        focus: r[2] * 3.5,
        balance: r[3],
        iris: r[5] * 4 - 1,
        velocity: (r[6] - 0.5) * 32,
        gain: r[7] * 2,
        requested: r[12] * 4 - 1,
        subject: r[13] * 3.5,
        search: r[14] - 0.5,
        confidence: r[15],
        dew: film.uniforms.condensate.value.x,
        damage: decode.uniforms.conceal.value.z,
        lens: film.uniforms.lensFactor.value,
      }
    },
    mall,
    materialStatus: () => ({ pending: recovering.size, restored }),
    footprint: marks.step,
    setLook,
    setVideoMode,
    setQuality,
    clearWaves,
  }
}
