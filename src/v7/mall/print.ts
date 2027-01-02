import * as T from 'three'
import { type Joinery, type Plate, PAPER, random } from '../../galleria/kit.ts'
import { printShop } from './shops/print.ts'
import { tenants } from './concourse/identity.ts'
import { printHistory } from './concourse/passage-history.ts'
import { nextFrame } from '../shared/optics.ts'

const routes: Record<string,string> = {
  'WEST 735':'←   MARKET   /   TELEPHONES   ↑', 'COURT 831':'FOUNTAIN COURT   ←     |     EXIT   →',
  'EAST 210':'EAST COURT   ↱     |     CINEMA   ↱', 'WEST 626':'←   WEST EXIT     |     PHOTO   ↑',
  'EAST 421':'NORTHSTAR   ↑     |     CINEMA    →', 'WEST 202':'←   COURT     |     ARCADE   ↑',
  'MARKET B':'↓     LOWER MARKET    •    B', 'WHITE 106':'WHITECAP    •    1',
  'CINEMA E':'↑    TIDELINE CINEMA     /     2', 'COURT 041':'EAST COURT    /    1',
  'SHOPS N':'↑     NORTH SHOPS     •     1', 'FOUNTAIN 1':'FOUNTAIN COURT',
  'LOADING J':'LOADING  DOCK    /    J',
  'CINEMA K':'CINEMA      •      FOOD HALL', 'WEST TEL':'↑   WEST EXIT       TELEPHONES   →'
}
const paper='#ece0bf', ivory='#faefcf', petrol='#1f4646', red='#983a2c', gold='#d19a48', black='#201e1a'
const mono='"Courier New", monospace', serif='Georgia, serif', sans='Arial, sans-serif'

type Painter=(c:CanvasRenderingContext2D,key:string,w:number,h:number)=>void|Promise<void>
async function artwork(c: CanvasRenderingContext2D,key:string,w:number,h:number) {
  const [part,id='']=key.split(':')
  const seed=Array.from(key).reduce((sum,a)=>Math.imul(sum^a.charCodeAt(0),16777619),4375)
  const r=random(seed)
  const rect=(x:number,y:number,sx:number,sy:number,tone:string)=>{
    c.fillStyle=tone
    c.fillRect(x*w,y*h,sx*w,sy*h)
  }
  const fill=(colour:string)=>rect(0,0,1,1,colour)
  const text=(line:string,y:number,size:number,colour=black,font=sans,weight='bold',x=.5,max=.93)=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle=colour
    c.font=weight+' '+Math.round(h*size)+'px '+font
    c.fillText(line,x*w,y*h,max*w)
  }
  const disk=(x:number,y:number,a:number,tone:string)=>{
    c.fillStyle=tone
    c.beginPath()
    c.arc(x*w,y*h,a*h,0,Math.PI*2)
    c.fill()
  }
  const border=(inset:number,line:number,col:string)=>{
    c.strokeStyle=col
    c.lineWidth=Math.max(1,line*h)
    const t=Math.min(w,h)*inset
    c.strokeRect(t,t,w-2*t,h-2*t)
  }
  if (part==='shops') return printShop(c,key,w,h)
  if (part==='hist') return printHistory(c,key,w,h)
  if (part==='pane') {
    if(id==='hours'){
      fill('#e4dbba')
      border(.03,.009,petrol)
      rect(.054,.045,.892,.181,petrol)
      text('STORE HOURS',.135,.075,ivory,serif)
      text('MONDAY – FRIDAY',.324,.05,petrol)
      text('10 am – 9 pm',.409,.071,black,serif)
      text('SATURDAY',.533,.05,petrol)
      text('10 am – 8 pm',.601,.068,black,serif)
      text('SUNDAY',.725,.05,petrol)
      text('11 am – 5 pm',.798,.069,black,serif)
      rect(.17,.876,.66,.006,red)
      text('T I D E L I N E',.916,.035,petrol,serif)
    }else if(id==='lab'){
      fill('#e2b855')
      text('35mm',.366,.488,red,serif)
      text('COLOR    PRINTS',.799,.19,black)
    }else{
      fill('#243943')
      border(.042,.024,ivory)
      text('W E   B U Y',.257,.236,ivory)
      text('USED   LPs',.674,.377,'#e8a457',serif)
    }
  } else if (part==='rear') {
    fill('#ccba8c')
    border(.026,.013,'#393226')
    rect(.048,.073,.904,.247,'#553a28')
    text('HIGH VOLTAGE',.195,.163,paper)
    text('DISCONNECT AC BEFORE SERVICING',.407,.077,black,sans)
    text('PIER 9   •   AMUSEMENTS',.55,.088,black,mono)
    text('120 V   60 Hz   2.4 A   REV. '+(+id+1),.688,.084,black,mono)
    for(let i=0;i<67;i++)if(r()<.61)rect(.093+i*.012,.773,.004+r()*.011,.128,'#453729')
  } else if (part==='tel') {
    if(id==='header') {
      fill('#173950')
      text('P A C I F I C     •     T E L E P H O N E',.51,.41,ivory)
      border(.056,.011,'#aeb69d')
    } else if (id.startsWith('key')) {
      const n=Number(id.slice(3))
      text('123456789*0#'[n],.39,.62,black,sans)
      text(['','ABC','DEF','GHI','JKL','MNO','PRS','TUV','WXY','','OPER',''][n],.805,.192)
    } else if (id==='line') {
      fill('#e1d2ad')
      rect(0,0,1,.26,'#17394b')
      text('ALDER PORT    •    WEST LOBBY',.135,.135,ivory)
      text('503  555–0141',.521,.256,black,mono)
      text('LOCAL CALLS   25¢',.836,.142,black)
      border(.024,.014,'#383630')
    } else if(id==='rates'){
      fill('#e9dfbf')
      rect(0,0,1,.146,'#213f51')
      text('LOCAL CALLS',.075,.052,ivory)
      text('25¢',.233,.111,'#21415a')
      for (const [i,line] of ['Lift receiver.','Wait for dial tone.','Deposit coins.','Dial number.','','FOR ASSISTANCE','OPERATOR     0','DIRECTORY  411','REPAIR     611','','FIRE  •  POLICE','DIAL   9 1 1','NO COINS NEEDED'].entries()) {
        text(line,.348+i*.047,.031,i>9?red:black,i<4?sans:mono,i<4?'normal':'bold')
      }
      border(.029,.003,'#414d46')
    } else if(id==='stub'){
      fill('#ede0c0')
      for(let j=0;j<12;j++) disk(j/11,.006,.009,'#735639')
      rect(0,.044,1,.109,red)
      text('OUT  OF  SERVICE',.098,.053,ivory)
      text('CUTOVER   /   STUB  B',.207,.039,black,mono)
      for(const [j,line] of ['041    WEST MALL','18 JUL 1994','REMOVE PAIR  16','C.O.  DISCONNECT','TECH     E. DYER'].entries()){
        rect(.073,.354+j*.089,.85,.0018,'#836d58')
        text(line,.322+j*.089,.039,'#302e26',mono)
      }
      c.save()
      c.translate(.5*w,.828*h)
      c.rotate(-.132)
      c.translate(-.5*w,-.5*h)
      rect(.052,.446,.896,.111,red)
      rect(.066,.454,.868,.095,paper)
      text('D I S C O N N E C T E D',.504,.043,red,mono,'bold',.5,.811)
      c.restore()
      text('KEEP FOR RECORDS',.956,.028,black,sans)
      border(.029,.002,'#978466')
    }else if(id==='book'){
      fill('#c99844')
      rect(.008,0,.013,1,'#754122')
      rect(.041,0,.002,1,'#e9b856')
      for(let i=0;i<55;i++)rect(r(),.95+r()*.05,.008,.014,'#88612e59')
      text('Alder Port',.135,.115,black,serif)
      text('YELLOW PAGES',.26,.086)
      rect(.096,.324,.808,.014,black)
      disk(.48,.59,.166,black)
      text('☎',.58,.178,gold)
      text('TILLAMOOK   •   CLATSOP',.82,.033,black,sans)
      text('1993  –  1994',.902,.049,black,mono)
    } else {
      fill(paper)
      text('LINE REMOVED',.335,.243,red)
      text('AP  •  041     7/94',.681,.161,black,mono)
    }
  } else if (part==='cargo') {
    fill(id==='stripe'?petrol:'#e7d1a2')
    if(id==='stripe'){
      text('◄     KEEP CLEAR     ►',.53,.57,ivory,sans)
    } else if(id==='clear'){
      text('AUTOMATIC   •   FREIGHT ONLY',.51,.42,black)
      border(.051,.032,red)
    }else{
      text('RELAY    03',.262,.276,red,mono)
      rect(.05,.441,.90,.012,red)
      text('LOAD  CONTACT    600 lb',.618,.132,black,mono)
      text('SERVICE ONLY',.82,.111)
    }
  } else if (part==='staff'){
    fill(paper)
    if(id==='float'){
      text('T I D E L I N E',.31,.398,'#362d21',serif)
      text('PARADE  •  N° 03      1979',.764,.23,'#403735',mono)
      rect(.077,.586,.846,.012,'#3e3022')
    }else if(id.startsWith('no')){
      text('No. '+id.slice(2),.486,.472,black,mono)
      border(.059,.018,petrol)
    } else {
      const header=id==='rules'?'PERSONNEL':id==='books-wrap'?'SEASIDE BOOKS':'ONE HOUR PHOTO'
      text(header,.093,.057,petrol,serif)
      text(id==='rules'?'LOCKER ASSIGNMENTS':'PACKING  •  COPY  2',.169,.034,red,mono)
      for(let i=0;i<13;i++){
        rect(.054,.232+i*.049,.893,.0021,'#776f5b')
        if (r()<.59) text(String(141+i)+'     '+(r()>.5?'D. MERCER':'C. HSU')+'      '+(3+i),.257+i*.049,.025,black,mono)
      }
      border(.023,.005,petrol)
      text('TIDELINE    •    ALDER PORT',.933,.028,petrol,mono)
    }
  } else if (part==='dock') {
    if(id==='push'){
      fill('#464641')
      text('P U S H',.51,.801,ivory)
    }else{
      fill('#deceab')
      rect(.012,.011,.976,.228,red)
      text('FIRE DOOR',.128,.109,ivory)
      text('KEEP CLEAR',.313,.073)
      text('INSPECTION  RECORD',.451,.063,black,mono)
      for(let i=0;i<5;i++){
        rect(.072,.51+i*.074,.86,.005,'#957651')
        if(i<3)text(['11/95   M.D.', '10/96   R.K.', '11/97   L.S.'][i],.55+i*.074,.064,petrol,mono)
      }
      text('ALDER PORT   •   J – 02',.923,.042,red,mono)
      border(.012,.006,'#644f3d')
    }
  } else if (part==='path'){
    fill('#214e4b')
    rect(.001,.055,.998,.021,'#b69a64')
    rect(.001,.917,.998,.022,'#b69a64')
    text(routes[id],.522,.397,ivory,sans)
  } else if(part==='store'){
    const word=id==='white'?'W H I T E C A P':tenants[id]
    const font= /disc|arcade|electro|lab/.test(id)?sans:serif
    const colour=id==='arcade'?'#ffd585':id==='disc'?'#ffbd8b':id==='optics'?'#f2f3de':ivory
    // Pair of close offset faces retains a small cast shadow at distance.
    text(word,.546,.632,'#292723',font,'bold',.505,.916)
    text(word,.499,.632,colour,font,'bold',.5,.916)
    if (id==='disc'||id==='lab'||id==='arcade'){
      for (const t of [.045,.955]) {
        disk(t,.5,.181,colour)
        disk(t,.5,.132,black)
        if(id==='disc')disk(t,.5,.067,colour)
      }
    }
  } else if(part==='east'&&id==='cinema'){
    const wine='#612922',honey='#edc27d'
    fill(wine)
    border(.023,.008,honey)
    rect(.192,.131,.002,.736,honey)
    rect(.199,.131,.002,.736,honey)
    // A cut vinyl arrow, independent of the platform's symbol typeface.
    c.beginPath()
    for(const [u,v] of [[.033,.5],[.098,.212],[.122,.212],[.074,.433],[.162,.433],
      [.162,.567],[.074,.567],[.122,.788],[.098,.788]])c.lineTo(u*w,v*h)
    c.fillStyle=ivory
    c.fill()
    text('TIDELINE  CINEMA',.367,.369,ivory,serif,'bold',.593,.713)
    text('E A S T   S T A I R S      •      L E V E L   2',.746,.146,honey,sans,'bold',.593,.64)
  } else if(part==='east'&&id==='water'){
    // Second print in the Whitecap series. Three-colour linocut of a
    // lighthouse and the white water rolling into the exposed headland.
    const blue='#224354',sea='#497e80',coral='#ae4936'
    const shape=(points:number[][],colour:string)=>{
      c.fillStyle=colour
      c.beginPath()
      for(const [x,y] of points)c.lineTo(x*w,y*h)
      c.fill()
    }
    fill('#e6d5a8')
    for(let i=0;i<49;i++)rect(r(),.221+r()*.281,r()*.21,.003+r()*.014,'#fff1cc75')
    rect(0,.512,1,.488,sea)
    for(let i=0;i<176;i++)rect(r(),.515+r()*.28,.012+r()*.088,.002+r()*.004,i%5?blue:paper)
    shape([[.611,.597],[.66,.317],[.737,.317],[.777,.597]],ivory)
    shape([[.694,.581],[.713,.342],[.737,.342],[.777,.581]],'#b8a680')
    shape([[.641,.42],[.751,.389],[.76,.442],[.633,.475]],coral)
    rect(.631,.314,.135,.021,blue)
    rect(.655,.26,.089,.054,coral)
    rect(.668,.268,.03,.038,ivory)
    shape([[.628,.261],[.695,.218],[.77,.261]],blue)
    rect(.695,.194,.006,.034,blue)
    rect(.671,.354,.017,.032,blue)
    rect(.656,.501,.025,.068,blue)
    for(const [x,y,s] of [[.177,.339,.072],[.314,.286,.053],[.331,.381,.036]]){
      shape([[x-s,y],[x-.36*s,y+.06*s],[x,y+.27*s],[x+.26*s,y],[x+s,y-.2*s],
        [x+.49*s,y+.09*s],[x,y+.53*s],[x-.46*s,y+.2*s]],blue)
    }
    shape([[.19,.727],[.252,.653],[.439,.629],[.501,.553],[.801,.548],[.903,.587],
      [1,.57],[1,1],[0,1],[0,.735]],blue)
    for(let j=0;j<4;j++){
      const line=(x:number)=>.74+.046*j-.087*x+Math.sin(x*13+j*.75)*.033
      const bank=Array.from({length:86},(_,i)=>[i/85,line(i/85)+r()*.008])
      shape([[0,1],...bank,[1,1]],j%2?blue:sea)
      for(let i=0;i<70;i++){
        const x=r()
        rect(x,line(x)+r()*.012,.014+r()*.037,.002+r()*.008,ivory)
      }
    }
    text('PACIFIC',.117,.098,blue,serif)
    text('W H I T E C A P     /     9 4',.919,.032,ivory,sans)
    border(.043,.004,paper)
  } else if (id==='regatta'){
    const sail=(x:number,y:number,len:number)=>{
      const path=(points:number[][],col:string)=>{
        c.fillStyle=col
        c.beginPath()
        points.forEach(([u,v])=>c.lineTo((x+len*u)*w,(y+len*v)*h))
        c.fill()
      }
      path([[-.09,0],[.088,0],[.065,.045],[-.06,.045]],'#233b43')
      path([[0,-.54],[0,-.025],[-.08,-.025]],ivory)
      path([[.007,-.45],[.007,-.025],[.086,-.025]],'#cd663c')
    }
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#446f7d')
    sky.addColorStop(.69,'#b4b995')
    sky.addColorStop(1,'#e8ce9c')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    disk(.723,.554,.349,'#e6ae59')
    for(let i=0;i<6;i++){
      c.fillStyle=i<3?'#386366':'#244958'
      c.beginPath()
      c.moveTo(0,h)
      for(let k=0;k<120;k++){
        const n=k/119
        const y=.504+.069*i+Math.sin(n*17+i*.8)*.073+.024*Math.cos(n*26-i)
        c.lineTo(n*w,(y+r()*.013)*h)
      }
      c.lineTo(w,h)
      c.fill()
    }
    rect(0,.664,1,.336,'#346577')
    for(let j=0;j<186;j++){
      const x=r()
      rect(x,.673+r()*.337,r()*.057,.003+r()*.004,Math.abs(x-.715)<.102*r()?'#d2b569':'#254952')
    }
    sail(.574,.705,.52)
    sail(.768,.827,1.405)
    sail(.924,.698,.371)
    text('A L D E R    P O R T',.209,.052,paper,sans,'bold',.275,.354)
    text('Regatta Days',.424,.163,ivory,serif,'italic',.278,.448)
    text('J U L Y    1 6 – 1 8     •     1 9 9 4',.806,.052,ivory,serif,'bold',.275,.42)
    border(.035,.005,ivory)
    for(const x of [.25,.5,.75]){
      rect(x,0,.0016,1,'#f7edd23d')
      rect(x+.0016,0,.002,1,'#1623174d')
    }
    for(let i=0;i<193;i++)rect(r(),0,.0004+r()*.003,r()**3*.57,'#3e31201e')
  } else if (id==='dial') {
    disk(.5,.5,.498,'#dbcfa9')
    for(let j=0;j<60;j++){
      const a=Math.PI*j/30
      c.save()
      c.translate(w/2,h/2)
      c.rotate(a)
      rect(-.0039,-.465,.0078,j%5?.028:.061,'#473f33')
      c.restore()
    }
    text('T I D E L I N E',.664,.036,'#21403c',serif)
    text('A L D E R    P O R T',.706,.016,'#624b36',sans)
    c.globalCompositeOperation='source-atop'
    for(let j=0;j<148;j++){
      const a=r()*Math.PI*2,d=.492-r()**4*.113
      disk(.5+Math.cos(a)*d,.5+Math.sin(a)*d,.002+r()*.006,'#8063362f')
    }
  } else {
    const mural=part==='coast'
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#4b8e90')
    sky.addColorStop(.6,'#f0dba7')
    sky.addColorStop(1,'#c68449')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    disk(mural?.254:.616,mural?.502:.354,.188,'#e6b354')
    for(let j=0;j<7;j++){
      c.fillStyle=['#b0724c','#bfa46d','#597a64','#456968','#d0c288','#286065','#193b43'][j]
      c.beginPath()
      c.moveTo(0,h)
      for(let q=0;q<=255;q++){
        const v=q/255
        const a=.52+j*.063+.066*Math.sin(v*11+j*.887)+.016*Math.cos(29*v+j*2)+.007*Math.sin(51*v+j)
        c.lineTo(w*v,h*a)
      }
      c.lineTo(w,h)
      c.fill()
    }
    if(mural){
      text('T I D E L I N E',.25,.13,'#283f3d',serif,'bold',.232,.352)
      text('G A L L E R I A',.25,.13,'#283f3d',serif,'bold',.768,.352)
      // Keep the seeded tile variation. Parsing a different CSS string
      // for each of 19,296 tiles stalled the first visible K/L approach.
      c.fillStyle='#fff4d3'
      for(let y=0;y<h;y+=6){
        // One uninterrupted 1,728 px panel took a whole refresh on its
        // own. Advance the same random sequence in sixteen-row strips.
        if(y && y%96===0)await nextFrame()
        for(let x=0;x<w;x+=6){
          c.globalAlpha=r()*.13
          c.fillRect(x+.3,y+.3,5.4,5.4)
        }
      }
      c.globalAlpha=1
      c.fillStyle='rgba(34,43,34,.32)'
      for(let y=0;y<h;y+=6)c.fillRect(0,y,w,.62)
      for(let x=0;x<w;x+=6)c.fillRect(x,0,.62,h)
    }else{
      text('SOLSTICE',.117,.098,'#203c3a',serif)
      text('W H I T E C A P     /     9 4',.911,.032,ivory,sans)
      border(.043,.004,paper)
    }
  }
  // Ink loss is masked by the existing alpha, including isolated letters.
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<w*h/167;i++){
    c.fillStyle=r()>.44?'rgba(52,39,18,.094)':'rgba(226,198,146,.16)'
    c.fillRect(w*r(),h*r(),1+r()*3.5,.76+1.72*r())
  }
}

export async function printAtlas(g:Joinery, mobile:boolean, paint:Painter=artwork, signal?:AbortSignal, pause=nextFrame) {
  if(g.print.height>PAPER) throw Error('Mall print exceeds 4096 pixels')
  const sheet=document.createElement('canvas')
  const height=Math.ceil(g.print.height/8)*8, ratio=mobile?.625:1
  sheet.width=PAPER*ratio
  sheet.height=height*ratio
  // A GPU-backed 4k Canvas2D competing with the game context can stall
  // a whole frame on ANGLE. The lighting stage uploads this CPU sheet
  // in strips, then generates the mip chain once.
  const c=sheet.getContext('2d',{willReadFrequently:true})!
  c.scale(ratio,ratio)
  let since=performance.now(),pixels=0
  async function draw({key,x,y,w,h}:Plate) {
    c.save()
    c.translate(x,y)
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    await paint(c,key,w,h)
    c.restore()
  }
  try {
    for(const tile of g.plates.values()){
      signal?.throwIfAborted()
      await draw(tile)
      // The 2D context can defer rasterisation until the next refresh.
      // Five ms of issuing type and ink commands took up to 66 ms with
      // the game running. Limit both queued area and time, even on a
      // fast CPU. Keep the same paint order, clip, density and mipmaps.
      pixels+=tile.w*tile.h
      if(pixels>=512*1024 || performance.now()-since>1.4){
        await pause()
        since=performance.now()
        pixels=0
      }
    }
  } catch(error) {
    sheet.width=sheet.height=1
    throw error
  }
  const texture=new T.CanvasTexture(sheet)
  texture.flipY=false
  texture.anisotropy=4
  return texture
}
