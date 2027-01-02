// L0 scene contract. Everything here is in floor-local metres. Position is at
// the soles, yaw and pitch are the camera's YXZ Euler angles (-Z forward).
import type { Pose } from '../../shared/world'
import type { Block } from '../../shared/kit'
export type Visitor = Pose
export type StoryBox = Block
export type HideId = 'linenLocker' | 'meetingLocker' | 'registryDesk' | 'typingDesk'
export type Stage = 'quiet' | 'blackout' | 'window' | 'chase' | 'caught' | 'escaped'
export type Clue = 'copy' | 'wait'
export type Action = 'deskBell' | 'fuse' | 'copy' | 'wait' | 'exit' | 'cabinet' | 'dispatch' | 'escape' | 'repeat' | 'retry' | HideId
export interface StoryInput {
  dx?:number
  dy?:number
  steady?:boolean
  zoom?:number
  eye?:number // live eye height above the soles, including crouch transitions
  use?: boolean  // hold E, release before a second interaction
  bell?: boolean // remote test, edge triggered
  moving?: boolean
  sprint?: boolean
  crouch?: boolean
}
export type StoryCue = 'ring' | 'foot' | 'trip' | 'relight' | 'lunge' | 'daze' | 'fuse' | 'search' | 'empty' |
  'key' | 'bell' | 'unlock' | 'impact' | 'locker' | 'latch' | 'crawl' | 'slide' | 'open' | 'seal' | 'fold' | 'dispatch' | 'retry'
export interface StoryEvent {
  cue: StoryCue
  x: number
  y: number
  z: number
  gain: number
}
export interface Porter {
  visible: boolean
  x: number
  y: number
  z: number
  yaw: number
  bend: number   // 0 upright, 1 tucked below lintel
  speed: number  // metres per second
  stride: number // metres travelled, for gait animation
}
export interface StoryFrame {
  stage: Stage
  time: number       // seconds in stage
  hold: boolean      // suspend normal movement, allow look
  eye: number | null // lens height above soles during a hide
  hide: HideId | null
  hidden: boolean
  locker: number     // swing of active hide, 0 closed, 1 open
  c: number          // C fire door
  d: number          // D shutter
  e: number          // E return released
  archive: number    // copier cabinet moved
  gap: number        // fifth partition on East Hall
  escape: number     // push bar into linen room
  power: boolean     // L0 branch only, independent of flags.power (garage)
  clue: Clue
  key: boolean
  deskBell: number   // local counter plunger and delayed response
  bell: number       // remaining test cooldown
  signal: number     // remaining diversion
  porter: Porter
  pressure: number   // 0..1, occlusion aware
  lamps: number[]    // west to east, relative dimming on top of circuit power
  changed: number    // 0..1 incident material change
  daze: number       // 0..1 loss of focus
  copierDark: number // 0..1 archive swap light cut
  prompt: string     // contextual instruction, includes key
  action: Action | null
  progress: number   // held action 0..1
  caption: string    // timed subtitle or empty
  objective: string  // persistent field note, for help / journal
}
export interface StorySave {
  version: 1
  clue: Clue
  complete: boolean
  seen: boolean
  chase: boolean
  fuse: boolean
  key: boolean
  checked: boolean
  active?: {time:number; bell:number; signal:number; hunter:ReturnType<import('./pursuit').Pursuit['snapshot']>}
}
export interface StoryOptions {
  player: Visitor
  flags: Record<string, number>
  solids: readonly StoryBox[]
  emit?: (event: StoryEvent) => void
  saved?: StorySave
  resume?: StorySave['active']
  clue?: Clue
  reduced?: boolean
  // Optional true camera-frustum test for the changing hall panel.
  visible?: (box: StoryBox) => boolean
}
export interface Story {
  readonly frame: StoryFrame
  readonly changingShelter:boolean
  step(dt: number, input?: StoryInput): StoryFrame
  save(): StorySave
  retry(): void
  reduce(value:boolean):void
  setSolids(boxes: readonly StoryBox[]): void
}
export type CreateStory = (options: StoryOptions) => Story
export { createStory } from './controller'
