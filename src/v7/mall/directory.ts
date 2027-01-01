import * as T from 'three'
import type { buildDeck } from './adjacent'

// Temporary, local wayfinding for the two survey models. No screen-space
// markers. The receiving and projection routes must work without a map.
const doors:Record<string,string>={
  phone:'WEST PHONE',store:'WHITECAP',market:'LOWER MALL',escalator:'SOUTH STAIRS',
  second:'FLEA MARKET',receiving:'RECEIVING',sorting:'SORTING',parcel:'PARCEL CLAIM',
  watchFix:'WATCH REPAIR',spares:'PARTS',serviceLab:'TV REPAIR',supplyLane:'STOCKROOM',
  salvage:'SALVAGE',sortingBay:'RECYCLING',rearBay:'RETURNS',foam:'FOUNTAIN COURT',
  east:'EAST COURT',promenade:'PROMENADE',eastLink:'EAST LOBBY',bride:'BRIDAL STUDIO',
  food:'FOOD COURT',kitchen:'KITCHEN',diner:'FAMILY DINER',pantry:'PANTRY',
  boxOffice:'BOX OFFICE',lightTrap:'CINEMA   1',film:'TIDELINE CINEMA',
  filmExit:'EXIT HALL',filmStore:'FILM VAULT',
}

export function directory(deck:ReturnType<typeof buildDeck>){
  const tape=document.createElement('canvas')
  tape.width=tape.height=1024
  const c=tape.getContext('2d')!
  const names=new Map<string,number>()
  const pos:number[]=[],uv:number[]=[],index:number[]=[]
  function label(name:string,x:number,y:number,z:number,w:number,yaw:number,accent=false){
    const slot=names.get(name)??names.size
    const u=slot%4*256,v=Math.floor(slot/4)*64
    if(!names.has(name)){
      names.set(name,slot)
      c.fillStyle=accent?'#deb16e':'#183c38'
      c.fillRect(u,v,256,64)
      c.fillStyle=accent?'#2a231c':'#eee8cf'
      c.fillRect(u+10,v+53,236,2)
      c.textAlign='center'
      c.textBaseline='middle'
      c.font='bold 23px Arial'
      c.fillText(name,u+128,v+29,234)
    }
    const dx=Math.cos(yaw)*w/2,dz=-Math.sin(yaw)*w/2,h=w*.084,i=pos.length/3
    pos.push(x-dx,y-h,z-dz,x+dx,y-h,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz)
    for(const [a,b] of [[3,62],[253,62],[253,2],[3,2]])uv.push((u+a)/1024,1-(v+b)/1024)
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  for(const r of deck.rooms)for(const d of r.doors){
    if(d.tag==='N'||r.id==='film')continue
    const a={N:0,S:Math.PI,W:Math.PI/2,E:-Math.PI/2}[d.s]
    const depth=d.tag?.236:.19
    const key=d.o
    label(doors[key]??key.toUpperCase(),d.x+Math.sin(a)*depth,2.682,d.z+Math.cos(a)*depth,
      Math.min(1.83,d.width-.132),a,!!d.tag || /salvage|sorting$|serviceLab|parcel|receiving|film$|lightTrap/.test(key))
  }
  if(deck.floor==='M−1'){
    label('P.A. MAINS',-21.46,1.689,12.037,.586,Math.PI,true)
    label('TEST   041',-7.314,1.403,10.13,.56,-Math.PI/2,true)
    label('AUX POWER',-6.43,1.479,-11.914,.466,0,true)
    label('REW',18.943,1.225,-12.156,.191,Math.PI,true)
    label('PARCEL  /  041',16.01,2.206,13.161,1.455,Math.PI,true)
  }
  const map=new T.CanvasTexture(tape)
  map.colorSpace=T.SRGBColorSpace
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  const mat=new T.MeshBasicMaterial({map,color:0xb5b5b5,toneMapped:false})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='study-directory'
  deck.root.add(mesh)
  return ()=>{mesh.removeFromParent();geo.dispose();mat.dispose();map.dispose();tape.width=tape.height=1}
}
