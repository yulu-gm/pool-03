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
export type Cue = { sound: string; at: XYZ; gain?: number; stereo?: number }
export type Action = { label: string; run: () => void }
export type Services = {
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
  // Extend the automatic landing radius for long, unobstructed views.
  sightline?: (id: Passage, pose: Pose) => boolean
  arrive?: (room: string) => Pose
  entered?: (via?: Passage | Rift) => void
  leave?: () => void
  update: (frame: Frame) => void
  render?: (frame: Frame) => void
  restore?: () => Promise<void>
  dispose: () => void
}
export type Factory = (services: Services) => Promise<Area>
export type ImportArea = () => Promise<{ create: Factory }>
export type WingModule = {
  floors: Partial<Record<Floor, ImportArea>>
  entries: Record<string, {pose:Pose; flags:Flags}>
  views: Record<string, Pose>
}
