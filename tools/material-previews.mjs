// Emergency mip levels travel with the camera code. Decode them only if a
// separate material response cannot be used, never for numerical light maps.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const directory = 'assets/'
const images = {
  carpet: 'dirty_carpet',
  plaster: 'painted_plaster_wall',
  wornTile: 'worn_tile_floor',
  tileNormal: 'worn_tile_floor_normal',
  glaze: 'interior_tiles_rough',
  veneer: 'walnut_veneer_02',
  mill: 'metal_plate_02',
  craft: 'craft',
}
const payload = {}
for (const [mark, name] of Object.entries(images)) {
  const mip = execFileSync(process.env.FFMPEG || 'ffmpeg', [
    '-v',
    'error',
    '-i',
    directory + name + '.webp',
    '-vf',
    name === 'craft' ? 'scale=256:256:flags=area' : 'scale=96:96:flags=area',
    '-c:v',
    'libwebp',
    '-quality',
    '74',
    '-compression_level',
    '6',
    '-frames:v',
    '1',
    '-f',
    'webp',
    'pipe:1',
  ])
  if (!mip.length) throw Error('Empty material preview ' + mark)
  payload[mark] = mip.toString('base64')
}
const encoded = JSON.stringify(payload, null, 2) + '\n'
writeFileSync(directory + 'material-mips.json', encoded)
console.log(Object.keys(images).length, 'reserve textures,', Buffer.byteLength(encoded), 'inline bytes')
