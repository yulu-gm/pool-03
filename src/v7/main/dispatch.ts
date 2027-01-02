import type {Flags} from '../shared/world'

// Restoring the video circuit changes the way back, including on a
// previously collected dispatch slip. The second line is the player's note.
export function dispatchReturn(f:Flags){
  return f.power?'从西门走 J 通道回车库。':'回程拨 041。'
}
