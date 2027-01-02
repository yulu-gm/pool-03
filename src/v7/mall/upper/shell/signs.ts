import { type Joinery, k, random } from '../../../../galleria/kit.ts'
import type { Door } from '../../plan.ts'
import { brass, bronze, dark, sides, steel, teal } from '../../shell/fabric.ts'

// The two sides of each box carry different destinations. Room IDs also
// keep the exit lamps on the auditorium side of the acoustic threshold.
const plates: Record<string, Record<string,string>> = {
  promenade: {foampromenade:'court', filmExitpromenade:'egress'},
  eastLink: {easteastLink:'stairs', eastLinkbride:'studio',filmExiteastLink:'egress'},
  kitchen: {kitchendiner:'dining'},
  food: {foodkitchen:'staff',foodpantry:'dining'},
  diner: {kitchendiner:'staff',dinerpantry:'hall'},
  pantry: {foodpantry:'hall',dinerpantry:'dining'},
  boxOffice: {boxOfficelightTrap:'admit'},
  lightTrap: {boxOfficelightTrap:'exit',lightTrapfilm:'screen'},
  film: {lightTrapfilm:'exit',filmfilmExit:'exit',filmfilmStore:'staff'},
  filmExit: {filmfilmExit:'screen',filmExitpromenade:'gallery',filmExiteastLink:'stairs',filmExitfilmStore:'store'},
  filmStore: {filmfilmStore:'screen',filmExitfilmStore:'exit'},
}
const names:Record<string,string> = {
  court:'FOUNTAIN  COURT   •   1', stairs:'EAST  STAIRS   •   1',
  studio:'STUDIO', staff:'STAFF  ONLY', dining:'FAMILY  DINING', hall:'FOOD  HALL',
  admit:'ADMISSION', screen:'SCREEN   1', gallery:'GALLERIA', egress:'CINEMA    /    EXIT',
  exit:'E X I T',store:'FILM  VAULT',
  // Under the -90° hanger rotation, the reversed panel is read looking
  // west. The first and third plates therefore point back toward K.
  west:'←   COURT      |      FOOD HALL   →', east:'↑   CINEMA      |      EAST STAIRS   ↑',
  eastTurn:'↑   TICKETS      |      FOOD HALL   ↑', westTurn:'↑   STUDIO      |      EAST STAIRS   ←',
}

// The four vertices of a backlit stencil never sample a light chart.
// Keep chart.x zero and use its unused second channel for the battery.
export function exitFace(g:Joinery,y:number,z:number,w:number,h:number) {
  g.sign('u2:exit',0,y,z,w,h,212,84,k.neon,0xffffff,.998)
  const {light}=g.q
  for(let i=light.length-7;i<light.length;i+=2)light[i]=1
}

export function lintel(g:Joinery, room:string, door:Door, h:number) {
  const key=plates[room]?.[door.key]
  if (!key) return
  const exit=key==='exit', wide=key==='court' || key==='stairs'
  const theatre=key==='admit'||key==='screen'
  const illuminated=exit||theatre||wide
  const w=exit?.72:wide?1.98:key==='egress'?1.69:1.31
  const tall=exit?.279:wide?.344:.268, top=door.key==='filmExitfilmStore' ? .711 : wide ? .382 : .358
  const y=h+top, d=illuminated?.099:.044
  const frame=exit ? 0x504f46 : theatre ? 0x512a26 : wide ? teal : 0x5f594d
  g.detail(8,()=>{
    g.box(0,y,d/2,w+.063,tall+.055,d,frame,k.enamel,61)
    for (const a of sides) {
      g.box(0,y+a*(tall+.021)/2,d+.002,w+.059,.012,.009,wide||theatre?brass:steel,k.steel,49)
      g.box(a*(w+.021)/2,y,d+.003,.021,tall+.009,.008,dark,k.enamel,13)
      for (const t of sides) g.front(a*(w+.021)/2,y+t*(tall/2-.021),d+.008,.006,.006,brass,k.brass)
    }
    if (exit) {
      exitFace(g,y,d+.002,w,tall)
      g.rod([0,y+tall/2+.027,.051],[0,y+tall/2+.061,.051],.022,steel,k.steel,6)
      g.box(0,y+tall/2+.079,.031,.132,.038,.079,steel,k.enamel)
      g.lamp(0,y,.182,0xff5635,.036,.245,0)
    } else g.sign('u2:'+key,0,y,d+.002,w,tall,wide?408:308,wide?72:64,
      illuminated?k.neon:k.print,0xffffff,theatre?1.28:1.06)
  })
}

export function pendant(g:Joinery,x:number,west:string,east:string) {
  const y=3.075
  g.place(x,y,5.22,-Math.PI/2,()=>{
    g.box(0,0,0,2.334,.381,.112,teal,k.enamel)
    for (const s of sides) {
      const u=s*.807
      g.box(u,.812,0,.112,.026,.083,steel,k.steel,47)
      g.rod([u,.188,0],[u,.803,0],.009,steel,k.steel,7)
      g.box(u,.199,0,.065,.018,.049,bronze,k.brass)
      g.box(0,.173*s,0,2.338,.017,.12,brass,k.brass)
      g.place(0,0,0,s<0?0:Math.PI,()=>{
        g.sign('u2:'+(s<0?west:east),0,0,.058,2.269,.302,516,70,k.neon,0xffffff,1.09)
      })
    }
  })
}

type Ctx = CanvasRenderingContext2D
const cream='#f3e7c9', brassInk='#c2a066', green='#204b47', brown='#512827'

// Commissioned ceramic panel opposite the ticket windows. The offshore
// stack, beam and horizon are broken up by individual 150 mm glazed tiles.
function cape(c:Ctx) {
  const rng=random(482776)
  c.fillStyle='#dfc79a'
  c.fillRect(0,0,1,1)
  const hill=(col:string,h:number,amplitude:number,phase:number)=>{
    c.fillStyle=col
    c.beginPath()
    c.moveTo(0,1)
    for(let j=0;j<=246;j++){
      const x=j/246
      const coast=.61*Math.sin(13*x+phase)+.26*Math.sin(47*x+.8*phase)+.075*Math.sin(116*x+phase)
      c.lineTo(x,h+amplitude*coast)
    }
    c.lineTo(1,1)
    c.fill()
  }
  const poly=(col:string,pts:number[])=>{
    c.beginPath()
    for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1])
    c.closePath()
    c.fillStyle=col
    c.fill()
  }
  const sun=[.66,.452]
  c.beginPath()
  c.ellipse(sun[0],sun[1],.0715,.33,0,0,Math.PI*2)
  c.fillStyle='#b85839'
  c.fill()
  for(let i=0;i<22;i++){
    c.fillStyle=i%5?'#f4e0b381':'#b6886c8a'
    c.fillRect(rng()-.08,.077+.311*rng(),.16*rng(),.009+.015*rng())
  }
  hill('#b2835d',.55,.137,2.3)
  hill('#85946e',.561,.071,2.7)
  hill('#52786b',.62,.056,3.13)
  c.fillStyle='#497a78'; c.fillRect(0,.627,1,.373)
  for(let i=0;i<262;i++){
    const x=rng(), y=.623+rng()*.352
    c.fillStyle=Math.abs(x-.637)<.041+.022*rng() ? '#e8c089' : rng()>.37 ? '#386462' : '#8fa795'
    c.fillRect(x,y,rng()*.051,.003+rng()*.015)
  }
  poly('#294c50',[0,.392,.065,.451,.121,.581,.173,.549,.201,.413,.279,.438,
    .316,.587,.33,.683,.417,.818,.38,.866,.105,.962,0,.981])
  poly('#64745d',[0,.398,.075,.447,.123,.583,.173,.538,.202,.401,.278,.421,.316,.593,
    .27,.462,.223,.489,.163,.648,.129,.698,.05,.561,0,.608])
  poly('#273f42',[.221,.439,.227,.201,.243,.201,.249,.445])
  poly('#f4ddae',[.221,.439,.227,.201,.237,.201,.24,.437])
  c.fillStyle='#273f42'
  c.fillRect(.221,.196,.028,.024)
  c.fillRect(.227,.119,.016,.085)
  c.fillRect(.228,.334,.003,.043)
  c.fillStyle='#ecb867'
  c.fillRect(.233,.137,.009,.046)
  poly('#6e352c',[.222,.119,.235,.064,.248,.119])
  poly('#214249',[.775,.735,.806,.593,.818,.365,.836,.316,.844,.359,.859,.628,
    .886,.732,.903,.768,.808,.782])
  poly('#43625b',[.825,.352,.836,.315,.844,.36,.858,.639,.857,.665,.837,.575])
  hill('#21434a',.933,.075,.6)
  for(const [x,y] of [[.474,.281],[.521,.154],[.396,.237]]) {
    poly('#36423b',[x-.023,y-.034,x-.009,y-.031,x,y,x+.012,y-.033,x+.022,y-.029,x,y+.028])
  }
  for(let i=0;i<60;i++) for(let j=0;j<13;j++){
    c.fillStyle=rng()>.51?'#e8d6b5':'#102723'
    c.globalAlpha=.018+.073*rng()
    c.fillRect(i/60,j/13,1/60,1/13)
    c.globalAlpha=1
    c.fillStyle='#293f3b80'
    c.fillRect(i/60,j/13,.00063,1/13)
    c.fillRect(i/60,j/13,1/60,.003)
    c.fillStyle='#f8e1b938'
    c.fillRect(i/60+.00071,j/13,.00061,1/13)
    if(rng()<.041)c.fillRect(i/60+.001,j/13+.003,.002+rng()*.003,.013)
  }
}

export function paintShell(c:Ctx, key:string, w:number, h:number) {
  const id=key.slice(3)
  c.save()
  if(id==='headland'){
    c.scale(w,h)
    cape(c)
  }else{
    const fill=(color:string)=>{
      c.fillStyle=color
      c.fillRect(0,0,w,h)
    }
    function line(txt:string,y:number,size:number,color:string,font='Arial, sans-serif'){
      c.textAlign='center'
      c.textBaseline='middle'
      c.font='bold '+Math.round(h*size)+'px '+font
      c.fillStyle=color
      c.fillText(txt,.5*w,y*h,.926*w)
    }
    if(id==='fire'){
      fill('#9e3228')
      line('F I R E',.32,.42,cream)
      line('EXTINGUISHER',.753,.244,cream)
    }else if(id==='inspect'){
      fill('#c9b88b')
      line('ALDER PORT',.103,.089,brown)
      line('FIRE SERVICE',.205,.078,brown)
      for(let j=0;j<7;j++) {
        c.fillStyle='#765340'
        c.fillRect(w*.06,h*(.296+.096*j),w*.88,h*.006)
        if(j<4)line('06 / '+(94+j)+'   '+['DH','RT','JM','RT'][j],.35+.096*j,.062,'#294053','monospace')
      }
    }else if(id==='pull'){
      fill('#8d3128')
      line('PULL',.29,.4,cream)
      line('DOWN',.729,.318,cream)
    }else if(id==='exit'){
      fill('#231f1a')
      line(names[id],.536,.81,'#fa4b30')
    }else{
      const theatre=id==='screen'||id==='admit'||id==='egress'
      const shop=id==='studio'||id==='dining'||id==='hall'
      const fixture=id==='staff'||id==='store'
      fill(fixture?'#e5d4af':theatre?brown:green)
      if(theatre || shop || fixture){
        c.lineWidth=Math.max(1,h*.018)
        c.strokeStyle=fixture?brown:brassInk
        c.strokeRect(h*.055,h*.055,w-h*.11,h*.89)
      }
      line(names[id],.534,theatre?.509:shop?.473:.458,fixture?brown:cream,
        theatre||shop?'Georgia, serif':'Arial, sans-serif')
    }
  }
  c.restore()
}
