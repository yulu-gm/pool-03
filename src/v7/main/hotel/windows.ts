import * as T from 'three'
import type { Kit, Surface } from '../../shared/kit'
import { graphic, fill, line } from '../../../print'
import { api as a, paint, pi, side, screw, small } from '../craft/shop'

// The column faces begin just in front of the projecting panes. Keep
// the bounds beyond all four rows and above the skylight aperture.
const glazing:Surface={...paint('glass',0x91b6bf,.16),reflectionBox:[-7.5,0,-15.23,11.0,14.54,.5]}
const lead=paint('rubber',0x343b39)
const sill=paint('stone',0xb6a889,.64)
const facing={...paint('stone',0xb4aa91,.71),density:7}
const frame=paint('enamel',0x524e42,.42)
const handle=paint('enamel',0x696860,.43)
const black={...paint('plaster',0x1e2426,.94),density:4}
const cream=paint('fabric',0xc4b59c,.95)
const moss=paint('fabric',0x899799,.95)
const smoke=paint('fabric',0x999789,.95)

// Two mill runs. The earlier damask has a double ochre selvedge and a
// lozenge repeat. On both the hem, draw tape and creases follow the cloth.
const woven=[false,true].map(damask=>graphic('188-gather-'+damask,144,232,(g,w,h)=>{
  for(let x=0;x<w;x++){
    const a=(x+.5)*10*pi/w
    const v=Math.round(219+27*Math.sin(a)-10*Math.cos(2*a+.71)-6*Math.cos(6*a))
    fill(g,'rgb('+v+','+v+','+v+')',x,0,1,h)
  }
  if(damask)for(let y=3;y<h;y+=24)for(let x=-6;x<=w;x+=18){
    const u=x+9*(Math.floor(y/24)%2)
    line(g,'rgba(106,63,21,.17)',1.4,u,y-9,u+5,y,u,y+8,u-5,y,u,y-9)
    fill(g,'rgba(107,74,36,.22)',u-1,y-3,2,6)
  }
  const rim=damask?'rgba(125,74,22,.42)':'rgba(91,78,67,.22)'
  for(const x of [3,7,w-8,w-4])fill(g,rim,x,0,1,h)
  for(const y of [10,13,h-11,h-6])fill(g,'rgba(73,61,46,.28)',0,y,w,1)
  for(let x=0;x<w;x+=4)fill(g,'rgba(104,87,67,.081)',x,0,1,h)
  const shade=g.createLinearGradient(0,0,0,h)
  shade.addColorStop(0,'rgba(38,31,24,.57)')
  shade.addColorStop(.17,'rgba(36,22,13,0)')
  shade.addColorStop(.89,'rgba(36,22,13,0)')
  shade.addColorStop(1,'rgba(38,31,24,.27)')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
}))
function panel(k:Kit,s:number,width:number,pull:number,mat:Surface,low:boolean){
  const g=new T.PlaneGeometry(1,1,low?25:15,low?4:3)
  const {position:p,uv}=g.attributes
  for(let j=0;j<p.count;j++){
    const t=uv.getY(j),u=uv.getX(j),v=s<0?u:1-u
    const a=10*pi*u+.51*Math.sin(2.1*v+4*t)*(1-t)
    const q=1-pull*Math.exp(-((t-.38)**2)*13)
    const X=s*(.958-v*width*q)+.007*Math.sin(6*t+v*5)*(1-t)
    const Y=-.884+1.797*t+.009*Math.sin(a)*(1-t)
    const Z=.085+.033*Math.sin(a)+.006*Math.cos(a*2)+.006*Math.sin(7*t+s)
    p.setXYZ(j,X,Y,Z)
  }
  g.computeVertexNormals()
  g.userData.lightFace=4
  k.mesh(g,0,0,0,{...mat,density:4})
}

// Light through the inner net and reading light reflected by the far wall
// have different falloffs. A real outer curtain can obscure either of them.
const backlight=(reading:boolean,warm:boolean)=>graphic('188-interior-'+(reading?'read':warm?'tungsten':'daylight'),182,179,(g,w,h)=>{
  const x=w*(reading?.384:warm?.71:.346),y=h*(reading?.702:.251)
  const grad=g.createRadialGradient(x,y,4,x,y,reading?w*.574:w*.865)
  grad.addColorStop(0,'#fffdf1')
  grad.addColorStop(.25,reading?'#bfa883':'#fff9ed')
  grad.addColorStop(.7,reading?'#564b41':'#d4cfc4')
  grad.addColorStop(1,reading?'#242322':'#818185')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  if(reading){
    for(let x=0;x<w;x+=10){
      fill(g,'rgba(92,50,18,.18)',x,0,1,h)
      fill(g,'rgba(149,98,59,.13)',x+2,0,3,h)
    }
    fill(g,'rgba(21,17,14,.39)',133,0,49,h)
    fill(g,'rgba(22,14,11,.58)',131,0,2,h)
  }else{
    for(let x=0;x<w;x++){
      const fold=.134+.102*Math.sin(x*.68)+.043*Math.sin(x*.19)
      fill(g,'rgba(56,53,49,'+fold+')',x,0,1,h)
    }
    fill(g,'rgba(72,61,51,.21)',0,h-11,w,2)
  }
})
function bedside(k:Kit){
  // The bedside lamp is seen across a nib. The foot, socket and brass
  // binding all fit between the inner net and the lower sash.
  const x=-.223
  k.box(x,-.648,.048,.176,.016,.094,a.brass)
  k.box(x,-.513,.048,.018,.262,.019,a.brass)
  k.box(x,-.42,.048,.052,.074,.046,a.trim)
  const shade:Surface={mat:'fabric',color:0xffdda5,emit:2.64,mark:woven[0]}
  const shadeGeometry=new T.CylinderGeometry(1,1,.236,36,3,true)
  const {position:p,uv}=shadeGeometry.attributes
  for(let j=0;j<p.count;j++){
    const v=uv.getY(j),t=.012*Math.cos(18*2*pi*uv.getX(j))
    p.setXYZ(j,p.getX(j)*(.179-v*.061+t),p.getY(j),p.getZ(j)*(.057-v*.019+t*.23))
    uv.setX(j,.5+.5*Math.sin(2*pi*uv.getX(j)))
  }
  shadeGeometry.computeVertexNormals()
  k.mesh(shadeGeometry,x,-.31,.051,shade)
  for(const [y,w]of [[-.429,.359],[-.19,.233]])k.box(x,y,.051,w,.007,.114,a.brass)
}
function returnWall(k:Kit,s:number,low:boolean){
  // A strip of the return wall and an unlit doorway beyond the sill.
  // Keep its joinery behind the net even when the sash is viewed edge-on.
  const lining={...paint('plaster',s<0?0x514a41:0x40484a),density:4}
  const trim=small(paint('wood',0x372421,.58))
  k.box(.476*s,0,-.003,.426,1.82,.021,lining)
  k.box(.253*s,0,.005,.039,1.822,.038,trim)
  if(low){
    k.box(-.034*s,-.161,-.004,.533,1.429,.02,paint('paint',0x181b1b,.91))
    k.box(-.3215*s,-.146,.006,.042,1.459,.037,trim)
    k.box(-.035*s,.562,.005,.544,.044,.036,trim)
    k.box(.16*s,-.177,.013,.145,1.417,.012,paint('wood',0x372e26,.66))
    k.box(.126*s,-.226,.022,.018,.098,.006,trim)
    k.box(.138*s,-.214,.028,.066,.009,.011,small(a.brass))
  }
}
function room(k:Kit,v:number,warm:boolean,low:boolean,random:()=>number){
  const lit=v>.932||v>.846&&v<.879, reading=v>.24&&v<.285
  const wash=lit||reading, amber=warm||reading
  const circuit=amber?0:8
  // Backstop, valance, pocket, casement and glass are separate depth layers.
  // The exterior wall remains intact behind the darkest corner of each bay.
  k.box(0,0,-.021,2.04,1.958,.011,black)
  if(wash)k.print(0,0,-.013,1.98,1.901,backlight(reading,amber),0,
    {mat:'led',color:amber?0xffdd99:0xd6edfc,emit:reading?.854:amber?1.31:1.08,circuit})
  const blind=v>.703&&v<.881
  if(blind){
    const n=7+Math.floor(random()*12),tilt=.27+random()*.675
    for(let j=0;j<n;j++)k.box(0,.8-j*.082,.076,1.849,.014,.079,lit&&warm?a.walnut:smoke,[tilt,0,0])
    for(const s of side)k.box(s*.655,.832-n*.041,.12,.008,n*.082,.008,a.shell)
    k.box(0,.812-n*.082,.078,1.853,.029,.058,handle)
  }else{
    const covered=reading&&!warm
    const drawn=covered||v>.379&&v<.703||lit&&(!warm||v>.957)
    const base=drawn?(lit?.916:covered?.891:.851):reading?.371:v<.188?.294:.396
    const color=random(),tex=color>.72?moss:color>.207?cream:smoke
    const mat=lit||covered?{mat:'fabric' as const,emit:covered?(v>.28?.721:.472):amber?1.03:.892,
      color:covered?0xffc186:amber?0xffdf9d:0xd4edfd,circuit}:tex
    const tie=drawn?random()*(lit?.032:.077):random()*.37
    const mark=woven[!lit&&color>.524&&base>.3?1:0]
    for(const s of side)panel(k,s,base+random()*(drawn?.041:reading?.084:.241),tie,{...mat,mark,scatter:true},low)
    k.box(0,.853,.109,1.902,.061,.061,frame)
    if(!drawn&&(wash||v>.877)){
      const size=reading?.881:.743
      k.box(0,-.78,.024,size-.029,.218,.067,a.trim)
      k.box(0,-.664,.048,size,.017,.119,a.walnut)
      if(reading){
        bedside(k)
        if(tie>.325){
          for(let j=0;j<11;j++)k.box(0,.791-j*.081,.138,1.847,.006,.012,frame,[.6,0,0])
          for(const s of side)k.box(s*.673,.374,.143,.009,.881,.006,a.shell)
        }
      }
    }else if(!drawn&&(v<.124||v>.32&&v<.366)){
      returnWall(k,warm?-1:1,low)
    }else if(!drawn&&low&&v>.208){
      // Low convector with a punched front grille under a separate cap.
      k.box(0,-.785,.015,.788,.228,.049,handle)
      k.box(0,-.668,.046,.798,.019,.103,frame)
      for(let j=0;j<4;j++)k.box(0,-.698-.027*j,.044,.742,.014,.015,lead)
    }
  }
  if(wash)k.light({x:reading?-.229:0,y:reading?-.32:0,z:.153,w:reading?.36:1.77,d:reading?.24:1.655,
    normal:[0,0,1],power:reading?.055:amber?.196:.203,color:amber?0xffcb89:0xc4e7ff,circuit})
}

// Keep the transom glazing independent of the main sash. A few vents are
// propped open on real scissor stays. Their projection fits above headroom.
function transom(k:Kit,s:number,open:boolean){
  const x=s*.47825
  if(!open){
    k.box(x,.69075,.15,.8995,.3485,.008,glazing)
    return
  }
  const pitch=-.39,y=.855
  const dy=.171*Math.cos(pitch),dz=-.171*Math.sin(pitch)
  k.box(x,y-dy,.202+dz,.852,.31,.009,glazing,[pitch,0,0])
  for(const t of side){
    k.box(x+t*.424,y-dy,.202+dz,.034,.341,.032,frame,[pitch,0,0])
    k.box(x,y-dy*(1+t),.202+dz*(1+t),.884,.028,.032,handle,[pitch,0,0])
    k.rod(x+.385*t,.546,.163,x+.385*t,y-dy*1.75,.202+dz*1.75,.008,a.steel,7)
  }
}

export function courtWindow(k:Kit,index:number,level:number,random:()=>number){
  // Keep the surveyed pattern of lit bays, curtains, and open vents stable.
  const v=random(),warm=random()>.38
  room(k,v,warm,level<2,random)
  // Glazing stops against the stile and transom gaskets. Two 8 mm
  // panes stop at the structural mullion even where it hides the gap.
  const open=random()>.83?(index%2?1:-1):0
  for(const s of side){
    transom(k,s,s===open)
    k.box(.974*s,.02925,.154,.092,1.8995,.099,frame)
    k.box(.47825*s,-.1995,.15,.8995,1.33,.008,glazing)
    k.box(.46875*s,.491,.186,.8805,.051,.068,handle)
    k.box(.9185*s,0,.174,.019,1.729,.039,handle)
    if(level<2){
      k.box(.8995*s,-.1995,.176,.019,1.33,.034,lead)
      k.box(.45925*s,-.838,.182,.8615,.031,.052,handle)
      k.box(.45925*s,.459,.17,.8615,.013,.032,lead)
    }
  }
  k.box(0,.922,.154,1.856,.114,.099,frame)
  k.box(0,-.8925,.154,1.856,.056,.099,frame)
  k.box(0,.00025,.182,.057,1.7295,.066,handle)
  // Sandstone slips terminate against the mitred lintel, which
  // sheds to a real drip instead of finishing flush with the units.
  for(const s of side)k.box(1.055*s,.02925,.225,.07,1.8995,.056,facing)
  k.box(0,1.023,.235,2.217,.088,.076,facing)
  k.box(0,-.979,.145,2.218,.117,.36,sill)
  k.box(0,-1.041,.292,2.166,.015,.028,handle)
  if(level===0){
    k.box(0,-.184,.231,.037,.132,.038,handle)
    k.rod(0,-.192,.25,0,-.192,.294,.011,small(a.iron),9)
    k.rod(0,-.192,.294,-.103,-.192,.294,.009,small(handle),9)
    for(const s of side){
      screw(k,0,-.189+s*.048,.25,.004)
      k.box(s*.62,-.91,.204,.129,.013,.007,lead)
    }
  }
}
