import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {extname} from 'node:path'
// Also used by the independent material/lighting study. Encoded resources
// are not decoded, uploaded or linked until their owning floor is requested.
export function embed(areas,files=[]){
  const list=['dirty_carpet','painted_plaster_wall','walnut_veneer_02','metal_plate_02','worn_tile_floor'].map(v=>v+'.webp')
  for(const a of areas){
    const base='v7/'+(a.includes('/')?a:'main/'+a)
    list.push(base+'.json',base+'.webp')
    if(JSON.parse(readFileSync('assets/'+base+'.json','utf8')).probe)list.push(base+'.probe.webp')
  }
  if(areas.includes('office'))list.push('v7/main/office.circuit.webp')
  return [...list,...files].map(name=>{
    const bytes=readFileSync('assets/'+name),extension=extname(name)
    const content=extension==='.json'?bytes.toString().trim():'data:'+(extension==='.mp3'?'audio/mpeg':'image/webp')+';base64,'+bytes.toString('base64')
    return '<script id="a/'+name+'" type="application/octet-stream">'+content+'</script>'
  }).join('\n')
}
