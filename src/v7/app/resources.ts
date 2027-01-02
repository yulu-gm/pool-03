import * as T from 'three'
import type { Mark } from '../../print'
import {layout} from '../shared/print-layout'
import type { Survey } from '../shared/survey'
import {probeLayout,shellRows,type Probe} from '../shared/probes'
import type { Charts } from '../shared/charts'

export const nextFrame=()=>new Promise<void>(done=>requestAnimationFrame(()=>done()))
export function embedded(name:string){
  return document.getElementById('a/'+name)?.textContent||'./assets/'+name
}
// Local packages already contain the exact bytes. Passing a large data URL
// through fetch can synchronously spin up a browser's network service.
export function inlineBytes(url:string){
  if(!url.startsWith('data:'))return
  const comma=url.indexOf(',')
  if(comma<0||!url.slice(0,comma).endsWith(';base64'))return
  const text=url.slice(comma+1)
  if('fromBase64' in Uint8Array&&typeof Uint8Array.fromBase64==='function')
    return Uint8Array.fromBase64(text) as Uint8Array<ArrayBuffer>
  const raw=atob(text),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
}
async function bitmap(url:string){
  const bytes=inlineBytes(url)
  const blob=bytes?new Blob([bytes],{type:'image/webp'}):await (await fetch(url)).blob()
  return createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
}
// The six circuit weights occupy two adjacent RGB images in a single atlas.
export const circuitTextures=new WeakSet<T.Texture>()
export async function circuitMap(name:string|undefined,atlas:Charts){
  if(name!=='office')return null
  const img=await bitmap(embedded('v7/main/office.circuit.webp'))
  if(img.width!==atlas.width*2||img.height!==atlas.height){img.close();throw Error('Circuit atlas mismatch')}
  const map=new T.Texture(img)
  map.flipY=false;map.magFilter=map.minFilter=T.LinearFilter;map.generateMipmaps=false
  map.needsUpdate=true
  circuitTextures.add(map)
  return map
}
export async function reflectionField(name:string|undefined,probes:Probe[]|undefined,incident?:import('../shared/incidence').Incidence,boxOnly=false,practical=false,air?:import('../shared/probes').Air){
  const p=probeLayout(probes,incident,practical,air)
  if(!name||!p)return null
  const base='v7/'+(name.includes('/')?name:'main/'+name)
  let img=await bitmap(embedded(base+'.probe.webp'))
  if(img.width!==p.width||img.height!==p.height){img.close();throw Error(name+' 反射场尺寸错误。')}
  if(boxOnly&&incident?.shell){
    const row=Math.ceil(probes!.length/8)*48,all=img
    try{img=await createImageBitmap(all,0,row,p.width,shellRows,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}
    finally{all.close()}
  }
  const map=new T.Texture(img)
  map.flipY=false;map.magFilter=map.minFilter=T.LinearFilter;map.generateMipmaps=false
  map.needsUpdate=true
  return map
}
export async function irradiance(name:string|undefined,atlas:Charts){
  if(!name){
    const data=new T.DataTexture(new Uint8Array([68,68,68,32]),1,1)
    data.needsUpdate=true
    return data
  }
  const base='v7/'+(name.includes('/')?name:'main/'+name)
  const meta=JSON.parse(document.getElementById('a/'+base+'.json')?.textContent||await (await fetch(embedded(base+'.json'))).text())
  if(meta.checksum!==atlas.checksum||meta.height!==atlas.height||meta.width!==atlas.width)
    throw Error(name+' 光图与当前构件不匹配，请重新烘焙。 '+meta.checksum+' ≠ '+atlas.checksum)
  const img=await bitmap(embedded(base+'.webp'))
  if(img.width!==atlas.width||img.height!==atlas.height){img.close();throw Error('Unexpected atlas size '+name)}
  const map=new T.Texture(img)
  map.flipY=false;map.magFilter=map.minFilter=T.LinearFilter;map.generateMipmaps=false
  map.needsUpdate=true
  return map
}
export function freeMap(t:T.Texture){t.dispose();if(t.image instanceof ImageBitmap)t.image.close()}
function noiseMap(){
  const n=256,buffer=new Uint8Array(n*n*4)
  let seed=78055
  for(let i=0;i<buffer.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    buffer[i]=seed>>>24
  }
  const m=new T.DataTexture(buffer,n,n)
  m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter
  m.generateMipmaps=true;m.wrapS=m.wrapT=T.RepeatWrapping;m.needsUpdate=true
  return m
}
export function paperTexture(c:HTMLCanvasElement,low=false){
  if(!low){
    // The red channel holds ink coverage. Use the two free channels for
    // the height derivatives of that very impression, not a second tile.
    // Rows are reversed by CanvasTexture. Wrap before taking differences.
    const w=c.width,h=c.height,g=c.getContext('2d')!
    const source=g.getImageData(0,0,w,h),d=source.data
    for(let y=0;y<h;y++){
      const u=4*w*(y?y-1:h-1),v=4*w*(y<h-1?y+1:0)
      for(let x=0;x<w;x++){
        const at=4*(y*w+x)
        d[at+1]=128+d[at+(x===w-1?4-4*w:4)]-d[at+(x? -4:4*w-4)]
        d[at+2]=128+d[u+4*x]-d[v+4*x]
      }
    }
    g.putImageData(source,0,0)
  }
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  return map
}
function paperPattern(low:boolean){
  // Three stems on the 530 mm printing cylinder. The stagger must
  // cross both sides in register, including the cut between rolls.
  const c=document.createElement('canvas')
  c.width=512;c.height=640
  const g=c.getContext('2d')!
  g.fillStyle='#fdfdfd';g.fillRect(0,0,c.width,c.height)
  g.lineCap='round'
  for(let col=0;col<3;col++)for(let row=-1;row<=3;row++){
    g.save()
    g.translate((col+.5)*512/3,(row+.5+col/3)*640/3)
    g.scale(1.21,.972)
    g.strokeStyle='#bebebe';g.lineWidth=2.1;g.beginPath()
    g.moveTo(0,98);g.bezierCurveTo(-2,12,2,-50,0,-92)
    g.stroke()
    for(const s of [-1,1]){
      g.save();g.scale(s,1)
      g.beginPath();g.moveTo(0,-95)
      g.bezierCurveTo(72,-52,77,14,0,79)
      g.lineWidth=1.71;g.strokeStyle='#afafaf';g.stroke()
      for(let i=0;i<5;i++){
        const y=78-i*32,w=[34,48,54,49,31][i]
        g.beginPath();g.moveTo(1,y)
        g.bezierCurveTo(w*.32,y-24,w*.9,y-20,w,y-43)
        g.bezierCurveTo(w*.82,y-16,w*.31,y-28,1,y)
        g.fillStyle=i%2?'#bcbcbc':'#acacac';g.fill()
        g.lineWidth=1.37;g.strokeStyle='#b0b0b0';g.stroke()
        for(let j=0;j<5;j++){
          const d=(2+j)*w/8,v=y-31*(d/w)-3
          g.beginPath();g.moveTo(d,v);g.quadraticCurveTo(d+4,v-3,d+4,v-10);g.strokeStyle='#d6d6d6';g.stroke()
        }
      }
      g.restore()
    }
    g.restore()
  }
  return paperTexture(c,low)
}
export async function stock(low=false){
  const maps:Record<string,T.Texture>={tNoise:noiseMap(),tPaper:paperPattern(low)}
  const files={tCarpet:'dirty_carpet',tWall:'painted_plaster_wall',tWood:'walnut_veneer_02',tMetal:'metal_plate_02',tTile:'worn_tile_floor'}
  await Promise.all(Object.entries(files).map(async ([key,file])=>{
    const img=await bitmap(embedded(file+'.webp'))
    const tex=new T.Texture(img)
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;tex.needsUpdate=true
    maps[key]=tex
  }))
  return maps
}
// As in V6, copy narrow outer strips in batches. Drawing a large canvas
// into itself for each edge can force a full atlas snapshot hundreds of
// times. Both side strips must include the new top and bottom corners.
function bleed(ctx:CanvasRenderingContext2D,cells:Map<string,number[]>){
  const entries=[...cells.values()]
  if(!entries.length)return
  const sheet=ctx.canvas,edges=document.createElement('canvas')
  const copy=edges.getContext('2d')!
  ctx.save();ctx.imageSmoothingEnabled=false
  // Remove any partial coverage from the subpixel vector clip first.
  for(const [x,y,w,h] of entries){
    ctx.clearRect(x,y-4,w,4);ctx.clearRect(x,y+h,w,4)
    ctx.clearRect(x-4,y-4,4,h+8);ctx.clearRect(x+w,y-4,4,h+8)
  }
  for(let offset=0;offset<entries.length;offset+=256){
    const batch=entries.slice(offset,offset+256)
    edges.width=batch.reduce((n,q)=>Math.max(n,q[2]),1);edges.height=batch.length*2
    for(const [i,[x,y,w,h]] of batch.entries()){
      copy.drawImage(sheet,x,y,w,1,0,i*2,w,1)
      copy.drawImage(sheet,x,y+h-1,w,1,0,i*2+1,w,1)
    }
    for(const [i,[x,y,w,h]] of batch.entries()){
      ctx.drawImage(edges,0,i*2,w,1,x,y-4,w,4)
      ctx.drawImage(edges,0,i*2+1,w,1,x,y+h,w,4)
    }
    edges.width=batch.length*2;edges.height=batch.reduce((n,q)=>Math.max(n,q[3]),1)+8
    for(const [i,[x,y,w,h]] of batch.entries()){
      copy.drawImage(sheet,x,y-4,1,h+8,i*2,0,1,h+8)
      copy.drawImage(sheet,x+w-1,y-4,1,h+8,i*2+1,0,1,h+8)
    }
    for(const [i,[x,y,w,h]] of batch.entries()){
      ctx.drawImage(edges,i*2,0,1,h+8,x-4,y-4,4,h+8)
      ctx.drawImage(edges,i*2+1,0,1,h+8,x+w,y-4,4,h+8)
    }
  }
  ctx.restore();edges.width=edges.height=0
}
type LiveMark=Mark & {stages?:(...args:Parameters<Mark['draw']>)=>Generator<void,void>}
export async function imprints(s:Survey,low=false,yieldFrame=nextFrame){
  const codes=new Map<string,LiveMark>()
  for(const {mat} of s.parts)if(mat.mark)codes.set(mat.mark.key,mat.mark)
  const marks=[...codes.values()]
  const {cells,w,h}=layout(marks,low)
  let started=performance.now()
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  const ctx=sheet.getContext('2d')!
  try{
    for(const m of marks){
      // Keep full scale on desk forms without drawing every page in the same
      // animation frame as the lightmap and geometry uploads.
      if(performance.now()-started>7){await yieldFrame();started=performance.now()}
      const [l,t,a,b]=cells.get(m.key)!
      ctx.save();ctx.translate(l,t);ctx.scale(a/m.w,b/m.h)
      ctx.beginPath();ctx.rect(0,0,m.w,m.h);ctx.clip()
      if(m.stages){
        for(const _ of m.stages(ctx,m.w,m.h)){
          // An unattached canvas can defer the entire command list until
          // bleed(). Request one pixel to commit this batch before yielding.
          const tile=await createImageBitmap(sheet,l,t,1,1)
          tile.close()
          await yieldFrame()
          started=performance.now()
        }
      }else m.draw(ctx,m.w,m.h)
      ctx.restore()
    }
    bleed(ctx,cells)
  }catch(e){
    // A U-turn at F can cancel a print partway through the roll.
    sheet.width=sheet.height=0
    throw e
  }
  for(const [key,[l,t,a,b]] of cells){
    cells.set(key,[(l+.6)/w,1-(t+b-.6)/h,(a-1.2)/w,(b-1.2)/h])
  }
  const texture=new T.CanvasTexture(sheet)
  texture.premultiplyAlpha=true;texture.anisotropy=low?2:6
  return {texture,cells}
}
