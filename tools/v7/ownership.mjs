// Shared by the offline packer, the light transport exporter and tests.
// Every lookup resolves relative to assets/v7/<owner>. A short bake name
// only works for the original main-building providers.
const owner=id=>id.startsWith('M')?'mall':'main'
export function atlasKey(id,name){
  const prefix=owner(id)+'/'
  const path=name.includes('/')?name:prefix+name
  if(!path.startsWith(prefix)||!/^(main|mall)\/[A-Za-z0-9_-]+$/.test(path)||id.startsWith('M')&&!name.includes('/'))
    throw Error('Invalid bake asset path for '+id+' '+name)
  return path
}
export function zoneAudio(id,def){
  const prefix='v7/'+owner(id)+'/'
  const beds=new Set(def.beds??[])
  if(def.ambience.bed.startsWith('v7/'))beds.add(def.ambience.bed)
  for(const stem of beds)if(!stem.startsWith(prefix)||!/^v7\/(main|mall)\/[A-Za-z0-9_-]+$/.test(stem))
    throw Error('Invalid recording path for '+id+' '+stem)
  return [...beds].map(k=>k+'.mp3')
}
