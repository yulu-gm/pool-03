import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {atlasKey} from '../../tools/v7/ownership.mjs'
import {modules} from '../../tools/v7/import.mjs'
import {lightManifest,verifyLight} from '../../tools/v7/atlases.mjs'
import {shutBuffer,joinSeam} from './partition.mjs'
import {chartBuffer} from './input.mjs'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const mall=args.includes('--mall')
const path='bake/tmp/v7/'+(mall?'mall':'main'), bin=path+'/transport'+(process.platform==='win32'?'.exe':''),source='bake/v7/transport.cpp'
const inspect=args.includes('--inspect'),verify=args.includes('--verify'),draft=args.includes('--draft')
const quality=draft?0:args.includes('--review')?4:22
const captureOnly=args.includes('--probes')
const early=args.includes('--shell')
if(early&&mall)throw Error('--shell is the L0 structure study')
// A lighting study cannot invalidate another developer's local build.
const out=early?path+'/shell':quality<22?path+(draft?'/draft':'/review'):'assets/v7/'+(mall?'mall':'main')
if(!inspect&&!verify){mkdirSync(path,{recursive:true});mkdirSync(out,{recursive:true})}

const other=new Map()
if(mall){
  const {retail}=await modules("export {retail} from './src/v7/app/retail'")
  const jobs=[]
  retail((id,p)=>jobs.push(p().then(def=>{
    if(!id.startsWith('M')||id!==def.id)throw Error('Invalid partner id '+id)
    if(!def.bake)return
    const name=atlasKey(id,def.bake).slice(5)
    if(other.has(name))throw Error('Repeated bake key '+name)
    other.set(name,def)
  })),()=>{})
  await Promise.all(jobs)
  if(!other.size)throw Error('No mall lightmaps registered. The two test bays do not own baked assets.')
}
const names=mall?[...other.keys()].sort():['office','flights','pools','plant','north','hotel','moon','lift','bridge']
const targets=args.filter(x=>!x.startsWith('--'))
const kit=`export {incidence} from './src/v7/shared/incidence';export {probeLayout} from './src/v7/shared/probes';export {measure,emitterFrame} from './src/v7/shared/survey';export {charts,axes,castsMesh} from './src/v7/shared/charts';`
for(const name of targets.length?targets:names){
  if(!names.includes(name))throw Error('Unknown zone '+name)
  const chunk=mall?'':early?`
  import {shell} from './src/v7/main/structure/shell'
  import {suspended} from './src/v7/main/structure/ceiling'
  export const build=b=>{shell(b,'L0');suspended(b)}
  `:`export {coatings,directional,practical,air} from './src/v7/main/coatings';export {build} from './src/v7/main/${name}'`
  const m=await modules(kit+chunk),s=m.measure(mall?other.get(name).build:m.build),atlas=m.charts(s)
  const {width,height,count,checksum}=atlas
  const oblique=!early&&(mall?other.get(name).directional:m.directional(name))?m.incidence(s):undefined
  const practical=!early&&(mall?other.get(name).practical:m.practical(name))
  if(practical&&(!oblique||s.lights.length>255))throw Error('Local lamp fields require directional receivers and at most 255 lights')
  const air=early?undefined:mall?other.get(name).air:m.air[name]
  if(air&&!oblique)throw Error('Scattering requires a directional field')
  const probe=early?undefined:m.probeLayout(mall?other.get(name).probes:m.coatings[name],oblique,practical,air)
  if(oblique&&!probe)throw Error('Directional charts require a probe texture')
  const manifest=lightManifest(name,s,atlas,probe)
  if(captureOnly&&!probe)continue
  console.log(manifest)
  assert(height<=8192&&width<=8192,'atlas too large')
  if(inspect)continue
  const sun=atlas.suns.length>0
  const argsForDay=sun?['-DFIXED_SUN']:[]
  const split=name==='office'&&!early&&!mall,exe=split?bin.replace('transport','transport.circuit'):sun?bin.replace('transport','transport.day'):bin
  assert(!sun||!split,'Circuit atlas and fixedSun require different auxiliary channels')
  if(!captureOnly&&!verify&&(!existsSync(exe)||statSync(source).mtimeMs>statSync(exe).mtimeMs))
    execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3',...(split?['-DCIRCUIT_MAP']:[]),...argsForDay,source,'-o',exe],{stdio:'inherit'})
  const file=out+'/'+name+'.webp',meta=out+'/'+name+'.json'
  if(verify){
    verifyLight(manifest,out+'/'+name,quality)
    continue
  }
  // Probe refresh only needs one working set, even for the full building.
  const base=(quality<22||early?out:path)+'/'+(captureOnly&&args.includes('--compact')?'field-tmp':name)
  const ff=process.env.FFMPEG||'ffmpeg'
  const saved=captureOnly?verifyLight(lightManifest(name,s,atlas),out+'/'+name,quality):null
  if(captureOnly){
    execFileSync(ff,['-y','-loglevel','error','-i',file,'-pix_fmt','rgba','-f','rawvideo',base+'.rgba'])
  }else{
    writeFileSync(base+'.dat',chartBuffer(s,atlas,m))
    execFileSync(exe,[base+'.dat',base+'.rgba',String(quality)],{stdio:'inherit'})
    if(split){
      writeFileSync(base+'.closed.dat',shutBuffer(s,atlas,m))
      execFileSync(exe,[base+'.closed.dat',base+'.closed.rgba',String(quality)],{stdio:'inherit'})
      const banks=base+'.rgba.circuit'
      writeFileSync(banks,joinSeam(width,readFileSync(base+'.rgba'),readFileSync(base+'.closed.rgba'),readFileSync(banks)))
    }
  }
  function encode(src,dest,width,height){
  const result=execFileSync(ff,['-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-i',src,'-pix_fmt','bgra','-c:v','libwebp','-lossless','1','-compression_level',draft?'1':'5','-quality','95','-frames:v','1','-f','webp','pipe:1'],{maxBuffer:5*width*height+8192})
  const decoded=execFileSync(ff,['-loglevel','error','-i','pipe:0','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{input:result,maxBuffer:4*width*height+8192})
  assert(readFileSync(src).equals(decoded),'lossy data')
  console.log(name,quality,'lossless',result.length,'bytes')
  writeFileSync(dest,result)
  return result.length
  }
  const bytes=saved?.bytes??encode(base+'.rgba',file,width,height)
  const circuit=saved?.circuit??(split?encode(base+'.rgba.circuit',out+'/office.circuit.webp',2*width,height):undefined)
  let probeBytes
  if(probe){
    const program='bake/v7/reflections.cpp',cmd=bin.replace('transport',sun?'reflections.day':'reflections')
    if(!existsSync(cmd)||[source,program].some(p=>statSync(p).mtimeMs>statSync(cmd).mtimeMs))
      execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3',...argsForDay,program,'-o',cmd],{stdio:'inherit'})
    // A stair portal carries bounce from the previous floor. There is no
    // luminous rectangle physically installed in its opening.
    writeFileSync(base+'.probe.dat',chartBuffer({...s,lights:s.lights.filter(l=>!l.transfer)},atlas,m))
    const raw=base+'.probe.rgba'
    execFileSync(cmd,[base+'.probe.dat',base+'.rgba',raw,...probe.positions.flatMap(p=>p.slice(0,3).map(String)),...(air?['--air',...air.lo.map(String),...air.hi.map(String),String(air.rows)]:[]),...(oblique?.shell?['--shell',...oblique.shell.map(String)]:[])],{stdio:'inherit'})
    if(oblique){
      if(oblique.floorRows){
        const program='bake/v7/footprint.cpp',cmd=bin.replace('transport','footprint')
        if(!existsSync(cmd)||[source,program].some(p=>statSync(p).mtimeMs>statSync(cmd).mtimeMs))
          execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3',program,'-o',cmd],{stdio:'inherit'})
        const path=base+'.footprint.rgba'
        execFileSync(cmd,[base+'.probe.dat',path],{stdio:'inherit'})
        assert.equal(statSync(path).size,oblique.floorRows*probe.width*4)
        writeFileSync(raw,Buffer.concat([readFileSync(raw),readFileSync(path)]))
      }
      const program='bake/v7/oblique.cpp',cmd=bin.replace('transport',sun?'oblique.day':'oblique')
      if(!existsSync(cmd)||[source,program].some(p=>statSync(p).mtimeMs>statSync(cmd).mtimeMs))
        execFileSync(process.env.CXX||'c++',['-std=c++17','-pthread','-O3',...argsForDay,program,'-o',cmd],{stdio:'inherit'})
      if(captureOnly)writeFileSync(base+'.dat',chartBuffer(s,atlas,m))
      const table=base+'.slopes.dat',extra=base+'.slopes.rgba'
      writeFileSync(table,Buffer.concat([Buffer.from(new Int32Array([oblique.rows]).buffer),Buffer.from(oblique.rect.buffer)]))
      execFileSync(cmd,[base+'.dat',base+'.rgba',table,extra,...(practical?['pairs']:[])],{stdio:'inherit'})
      writeFileSync(raw,Buffer.concat([readFileSync(raw),readFileSync(extra)]))
    }
    probeBytes=encode(raw,out+'/'+name+'.probe.webp',probe.width,probe.height)
  }
  writeFileSync(meta,JSON.stringify({...manifest,quality:saved?.quality??quality,bytes,circuit,probeBytes})+'\n')
}
