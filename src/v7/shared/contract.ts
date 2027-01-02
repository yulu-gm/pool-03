import type { Group, PerspectiveCamera, Scene, Texture, WebGLRenderer, WebGLRenderTarget } from 'three'
import type { Flags, Floor, Passage, Rift, Wing } from './world'
import type { XYZ, Block, Support } from './space'
import type { Ground } from './body'
import type { navigation } from './navigation'

export type Pose = { floor: Floor; x: number; y: number; z: number; yaw: number; pitch: number }
export type Save = {
  version: 1
  pose: Pose
  flags: Flags
  areas: Record<Wing, Flags>
  visited: string[]
}
export type Frame = {
  pose: Pose
  eye: number
  speed: number
  time: number
  dt: number
  flash: number
  clay: boolean
  active: boolean
}
export type Mix = {
  room: string; reverb: number; hum: number; outside: number
  surface: 'tile'|'metal'|'concrete'|'carpet'
  height?: number
}
// Coordinates belong to the emitting floor, normally the active one.
export type Cue = { sound: string; at: XYZ; floor?: Floor; gain?: number; stereo?: number }
export type Action = { label: string; run: () => void }
export type Services = {
  // Per visit, aborted on retirement even if create() has not returned.
  // Never propagate this into shared decodes still leased by a neighbour.
  signal?: AbortSignal
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  target: WebGLRenderTarget
  field: Texture
  mobile: boolean
  hdr: boolean
  save: Save
  message: (text: string, seconds?: number) => void
  emit: (cue: Cue) => void
  rift: (id: Rift) => void
  prefetch: (floor: Floor) => void
  visible: (floor: Floor) => boolean
  progress: (title: string) => void
}
export type Area = {
  floor: Floor
  root: Group
  titles?: Readonly<Record<string,string>>
  blocks: Block[]
  dynamic?: Block[]
  supports: Support[]
  // Register the indices the actors already use. Both the player's sweep
  // and the AI must see the same mutable dynamic array.
  ground?: Ground
  nav?: ReturnType<typeof navigation>
  effects?: Readonly<{ blackout: number; hidden?: boolean }>
  locked?: () => boolean
  canSave?: () => boolean
  // Called only for the area currently responsible for the player's feet.
  room: (pose: Pose) => string
  ambient: (pose: Pose) => Mix
  action?: (pose: Pose) => Action | undefined
  boundary?: (pose: Pose, next: XYZ) => Passage | undefined
  // A boolean selects explicit staging for this passage. Only its
  // threshold and sightlines draw. Undefined keeps the default radius.
  preload?: (id: Passage, pose: Pose, metres: number) => boolean | undefined
  // Extend the automatic landing radius for long, unobstructed views.
  sightline?: (id: Passage, pose: Pose) => boolean
  arrive?: (room: string) => Pose
  // Called only for resume, before accepting even a collision-free pose.
  // A sealed cabinet may contain an empty but unreachable pocket.
  // Return undefined to use the original. Journey checks the landing.
  recoverPosition?: (saved: Readonly<Pose>) => Pose | undefined
  // If the original and local recovery both fail, a locked area may
  // require a valid arrival on this floor instead of the game opening.
  resumeRoom?: string
  entered?: (via?: Passage | Rift) => void
  leave?: () => void
  update: (frame: Frame) => void
  // Runs on every visible area before the first mirror or camera pass.
  prepareFrame?: (frame: Frame) => void
  render?: (frame: Frame) => void
  restore?: () => Promise<void>
  dispose: () => void
}
export type Factory = (services: Services) => Promise<Area>
// Mark the individual loader so mixing real floors and substitutes
// during a phased hand-off keeps each one's checkpoint policy.
export type ImportArea = (() => Promise<{ create: Factory }>) & {transient?: boolean}
export type WingModule = {
  floors: Partial<Record<Floor, ImportArea>>
  entries: Record<string, {pose:Pose; flags:Flags}>
  views: Record<string, Pose>
}
