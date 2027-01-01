import * as T from 'three'

// The survey's original instance colours and transforms are also input to
// bake/v7/mall/thresholds.mjs. Keep the display finish in its own byte.
export const skin = {
  plain:0, floor:1, wall:2, ceiling:3, pillar:4, frame:5, plinth:6, bench:7,
  seat:8, table:9, metal:10, counter:11, lamp:12, board:13,
}
export function surface(lower:boolean, round:boolean, p:T.Vector3, s:T.Vector3, color:number, emission:number){
  if(emission>2)return skin.lamp
  if(!round){
    if(p.y<0&&s.y===.77)return skin.floor
    if(color===0xeff0eb)return s.y===.18?skin.ceiling:skin.wall
    if(color===0x839391||color===0x517471)return skin.frame
    if(color===0xc0c8c4)return skin.plinth
    if(s.y>3.5&&s.x===s.z)return skin.pillar
  }
  // Only the pieces in the sight lines from the landings. Don't re-colour
  // cinema seats, the working mission hardware or the film screen.
  if(lower){
    if(p.z>4&&p.z<5&&p.x>2&&p.x<11&&s.x>2.5&&p.y<.51)
      return p.y<.2?skin.plinth:skin.bench
    if(p.y<=.25&&s.x===.63&&s.z===.63)return skin.plinth
  }else if(p.x< -14.65&&p.z<3.5&&p.z> -7){
    // A rod's height is computed from its two endpoints.
    if(round)return s.x>.40&&p.y>.70?skin.table:skin.metal
    if(s.y===.363||s.y===.079)return skin.seat
    if(s.y===.76)return skin.counter
    if(s.y===.792)return skin.board+Math.floor(p.x+24)
    if(s.y===.108)return skin.table
    if(color===0x85969c)return skin.metal
  }else if(p.z>5.9&&p.z<6.8&&p.y<1&&s.z>.1){
    return p.y<.3?skin.plinth:skin.bench
  }
  return skin.plain
}

// Six 128 by 96 monochrome panels in the order of the two serving bays.
// During Node verification and light transport the survey needs no DOM.
export function menuBoards(){
  if(typeof document==='undefined')return
  const panels=[
    ['GRILL','BEEF BURGER','3.50','HOT DOG','1.75','CHICKEN','2.95','FRIES','1.25'],
    ['PLATES','FISH & CHIPS','4.95','ROAST BEEF','4.50','MEAT LOAF','3.95','LIVER','3.50'],
    ['SIDES','ONION RINGS','1.80','COLESLAW','1.25','GARDEN SALAD','2.25','POTATO','1.30'],
    ['BAKERY','CROISSANT','1.25','CINNAMON ROLL','1.75','EGG TOAST','2.50','BAGEL','1.50'],
    ['DESSERTS','APPLE PIE','1.95','SUNDAE','2.25','MILK SHAKE','1.80','SOFT SERVE','1.25'],
    ['DRINKS','COFFEE','0.95','TEA','0.85','ORANGE JUICE','1.50','COLA','1.00'],
  ]
  const canvas=document.createElement('canvas')
  canvas.width=384;canvas.height=192
  const c=canvas.getContext('2d')!
  c.fillStyle='white'
  panels.forEach(([title,...items],i)=>{
    const x=(i%3)*128,y=Math.floor(i/3)*96
    c.textAlign='center'
    c.font='bold 13px Arial'
    c.fillText(title,x+64,y+21)
    c.fillRect(x+11,y+26,106,1)
    c.font='bold 9px Arial'
    for(let n=0;n<4;n++){
      c.textAlign='left'
      c.fillText(items[n*2],x+12,y+40+n*14,76)
      c.textAlign='right'
      c.fillText(items[n*2+1],x+116,y+40+n*14)
    }
  })
  const rgba=c.getImageData(0,0,canvas.width,canvas.height).data
  const pixels=new Uint8Array(rgba.length/4)
  for(let i=0;i<pixels.length;i++)pixels[i]=rgba[i*4+3]
  const type=new T.DataTexture(pixels,canvas.width,canvas.height,T.RedFormat)
  type.magFilter=T.LinearFilter
  type.minFilter=T.LinearMipmapLinearFilter
  type.generateMipmaps=type.needsUpdate=true
  return type
}

// A single-channel plan in metres. The contact under an object follows
// its surveyed footprint, with a wider, fainter shadow from raised seats.
const ppm=8, width=64*ppm, height=45*ppm
export function floorField(){
  const field=new Uint8Array(width*height)
  // Every row contains the occupied 4.5 m bays and a second mask for
  // the auditorium's higher lamps. Missing luminaires stay dark.
  const rows=new Int32Array(12*2)
  const elevation=new T.Vector2()
  function add(round:boolean,p:T.Vector3,s:T.Vector3,emission:number){
    if(emission>2){
      const row=2*(Math.round(p.z/4.5)+7), bit=1<<(Math.round(p.x/4.5)+8)
      rows[row]|=bit
      if(p.y>5){rows[row+1]|=bit;elevation.y=p.y}
      else elevation.x=p.y
      return
    }
    const foot=p.y-s.y*.5
    if(foot>.76||s.y<.05||foot<-.001||p.y+s.y*.5<.09)return
    const u=(p.x+32)*ppm-.5,v=(p.z+26)*ppm-.5
    const rx=s.x*(round?ppm:ppm*.5), rz=s.z*(round?ppm:ppm*.5)
    const raised=foot>.04, spread=(raised ? .49 : .63)*ppm
    const x0=Math.max(0,Math.ceil(u-rx-spread)), x1=Math.min(width-1,Math.floor(u+rx+spread))
    const z0=Math.max(0,Math.ceil(v-rz-spread)), z1=Math.min(height-1,Math.floor(v+rz+spread))
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const dx=Math.max(0,Math.abs(x-u)-rx), dz=Math.max(0,Math.abs(z-v)-rz)
      const d=round?Math.max(0,Math.sqrt((x-u)**2+(z-v)**2)-rx):Math.sqrt(dx*dx+dz*dz)
      if(d>=spread)continue
      const a=1-d/spread, b=Math.max(0,1-d/(.17*ppm))
      const depth=raised?78*a:128*a*a+111*b
      const index=x+z*width
      field[index]=Math.max(field[index],depth)
    }
  }
  function finish(){
    const contact=new T.DataTexture(field,width,height,T.RedFormat)
    contact.magFilter=contact.minFilter=T.LinearFilter
    contact.needsUpdate=true
    return {contact:{value:contact},rows:{value:rows},elevation:{value:elevation}}
  }
  return {add,finish}
}
