import { type Joinery, type V, k, TAU, random } from '../../../galleria/kit.ts'
import { type Survey, obstacle } from '../../shared/space.ts'
import { byId } from '../plan.ts'
import { alloy, both, bronze, coal, ink, ivory, cable, rivet } from './hardware.ts'

const red=0xae3227, oxblood=0x703228, putty=0xb9b29f

// A dry-chemical bottle in a steel cabinet. Two mounting channels take
// the case past the dado rail. Its low edge can be found with a cane.
function fireCase(g:Joinery) {
  for (const y of [.747,1.332]) g.box(0,y,.014,.323,.048,.03,alloy,k.steel)
  g.box(0,1.04,.033,.389,.778,.011,putty,k.enamel)
  for (const s of both) {
    g.box(s*.19,1.04,.122,.012,.781,.19,red,k.enamel)
    g.box(0,1.04+s*.385,.123,.371,.012,.183,red,k.enamel)
    // A return on each folded edge, dark glazing gasket, then the lid.
    g.box(s*.152,1.04,.219,.066,.767,.011,oxblood,k.rubber)
    g.box(0,1.04+s*.33,.219,.238,.107,.011,oxblood,k.rubber)
    g.box(s*.161,1.04,.228,.067,.776,.019,red,k.enamel)
    g.box(0,1.04+s*.338,.227,.255,.1,.021,red,k.enamel)
    g.rod([-.195,1.008+s*.236,.236],[-.195,1.072+s*.236,.236],.008,alloy,k.steel,8,.008,true)
    g.box(-.179,1.04+s*.236,.239,.035,.061,.005,alloy,k.steel)
    for(const t of both)rivet(g,-.174,1.04+s*.236+t*.018,.2415,.004)
    g.box(.161,1.04+s*.054,.252,.013,.009,.033,alloy,k.stainless)
  }
  g.rod([.161,.982,.272],[.161,1.098,.272],.008,alloy,k.stainless,8,.008,true)
  g.rod([.16,1.17,.234],[.16,1.17,.244],.016,alloy,k.stainless,12,.014,true)
  g.front(.16,1.17,.245,.004,.016,ink,k.rubber)
  g.front(0,1.04,.211,.258,.573,0xb5cacc,k.glass)
  g.sign('hist:door',0,1.377,.239,.262,.047,240,44,k.print)
  g.place(-.023,0,.125,0,()=>{
    g.lathe(0,0,[[.661,.058],[.666,.069],[.679,.074],[1.139,.074],[1.168,.068],
      [1.191,.047],[1.198,.025],[1.217,.024]],0xc73822,k.enamel,20)
    g.lathe(0,0,[[.66,.072],[.69,.077],[.695,.074]],coal,k.rubber,16)
    g.rod([0,1.208,0],[0,1.25,0],.03,bronze,k.brass,10,.03,true)
    g.box(-.038,1.253,0,.119,.013,.027,ink,k.steel)
    g.box(-.047,1.28,0,.111,.011,.021,coal,k.steel)
    g.box(-.009,1.266,0,.018,.03,.024,alloy,k.steel)
    g.rod([0,1.224,.014],[0,1.224,.056],.024,bronze,k.brass,20,.024,true,true)
    g.rod([0,1.224,.056],[0,1.224,.058],.019,ivory,k.enamel,20,.019,true)
    g.sign('hist:gauge',0,1.224,.059,.038,.038,96,96,k.print)
    g.front(.001,1.229,.06,.0018,.015,ink,k.enamel)
    g.rod([0,1.224,.059],[0,1.224,.061],.0028,coal,k.steel,8,.0028,true)
    cable(g,[[.016,1.227,0],[.076,1.227,0],[.106,1.212,0],[.119,1.171,0],
      [.116,1.116,0],[.103,.938,.012],[.083,.862,.02]],.01,coal,k.rubber,8)
    g.rod([.081,.879,.019],[.065,.799,.017],.012,ink,k.rubber,8,.017,true)
    // The instruction sleeve follows the cylinder to both sides.
    const uv=g.card('hist:sleeve',120,160)
    const edge=(t:number,y:number):V=>[Math.sin(t)*.075,y,Math.cos(t)*.075]
    for(let j=0;j<10;j++){
      const a=(j-5)*.214,b=a+.214
      const u=uv[0]+(uv[2]-uv[0])*j/10,v=uv[0]+(uv[2]-uv[0])*(j+1)/10
      g.panel(edge(a,.859),edge(b,.859),edge(b,1.078),edge(a,1.078),0xffffff,k.print,undefined,
        [u,uv[1],v,uv[1],v,uv[5],u,uv[5]])
    }
    // Wire-tied inspection ticket, just inside the glazing.
    cable(g,[[-.025,1.277,.014],[-.053,1.298,.036],[-.066,1.26,.059],
      [-.065,1.158,.071]],.0019,bronze,k.brass,5)
    g.sign('hist:ticket',-.065,1.107,.071,.069,.115,96,160,k.print)
  })
  // A folded V-shaped blade can be read from either end of the street.
  for(const s of both) {
    g.box(s*.116,2.442,.004,.05,.284,.008,red,k.enamel)
    for(const y of [2.336,2.549])rivet(g,s*.121,y,.009,.006)
    g.place(s*.048,2.442,.089,s*Math.PI/3,()=>{
      // Mitred at the outside bend, leaving no doubled top surface.
      const inner=.096-.004*Math.sqrt(3)
      const a=s<0?-.096:-inner,b=s>0?.096:inner
      g.front(0,0,0,.192,.292,red,k.enamel)
      g.front((a+b)/2,0,-.004,a-b,.292,red,k.enamel)
      for(const y of [-.146,.146]){
        const A:V=[-.096,y,0],B:V=[.096,y,0],C:V=[b,y,-.004],D:V=[a,y,-.004]
        if(y>0)g.panel(A,B,C,D,red,k.enamel)
        else g.panel(D,C,B,A,red,k.enamel)
      }
      g.sign('hist:blade',0,0,.0015,.184,.284,132,204,k.print)
    })
  }
}

// A conduit mounted clear of both brass strips terminates on a surface
// back box. The gong and its pull station share the same conduit.
function station(g:Joinery) {
  g.rod([0,1.26,.067],[0,4.776,.067],.01,alloy,k.steel,8)
  for (const y of [1.493,2.122,2.644,3.383,4.394]) {
    g.box(0,y,.027,.056,.023,.057,alloy,k.steel)
    g.rod([0,y-.016,.067],[0,y+.016,.067],.016,bronze,k.steel,8,.016,true)
  }
  g.box(0,4.747,.051,.107,.106,.105,putty,k.enamel)
  g.box(0,1.173,.047,.152,.193,.096,oxblood,k.steel)
  g.box(0,1.173,.1,.136,.175,.036,red,k.enamel)
  g.rod([0,1.269,.067],[0,1.29,.067],.017,alloy,k.steel,8,.017,true)
  g.sign('hist:pull',0,1.223,.119,.104,.045,120,52,k.print)
  g.front(0,1.144,.12,.094,.078,ink,k.rubber)
  for (const s of both) {
    g.box(s*.05,1.164,.137,.012,.073,.047,red,k.enamel)
    g.box(s*.061,1.184,.127,.009,.026,.035,oxblood,k.enamel)
    g.rod([s*.04,1.184,.132],[s*.068,1.184,.132],.006,alloy,k.stainless,8,.007,true)
    rivet(g,s*.055,1.098,.118,.0045)
  }
  g.rod([0,1.096,.117],[0,1.096,.123],.011,alloy,k.stainless,12,.01,true)
  g.front(0,1.096,.124,.003,.012,ink,k.rubber)
  g.box(0,1.14,.16,.106,.023,.026,ivory,k.enamel)
  g.box(0,2.39,.053,.149,.169,.107,oxblood,k.steel)
  g.rod([0,2.39,.09],[0,2.39,.13],.107,0x972b1c,k.enamel,24,.103,true,true)
  g.rod([0,2.39,.129],[0,2.39,.149],.103,red,k.enamel,24,.077,true,true)
  rivet(g,0,2.39,.149,.011,bronze)
}

// A two-faced slave clock on the north walk. Its case and service feed
// are mounted on the enamel frieze. Neither dial needs a texture update.
function clock(g:Joinery) {
  const green=0x345550
  g.box(0,0,.032,.264,.354,.065,green,k.enamel)
  for(const side of both) {
    for(const t of both)rivet(g,t*.099,side*.143,.065,.012)
    g.box(0,side*.105,.226,.077,.049,.346,green,k.enamel)
    g.box(0,side*.105,.366,.09,.061,.052,bronze,k.brass)
  }
  g.rod([0,0,.049],[0,0,.396],.023,alloy,k.steel,9)
  g.rod([0,.154,.055],[0,1.804,.055],.011,alloy,k.steel,8)
  g.box(0,1.748,.052,.115,.107,.111,green,k.enamel)
  for(const y of [.43,1.316])g.box(0,y,.039,.047,.029,.074,alloy,k.steel)
  g.box(0,0,.696,.214,.642,.642,green,k.enamel)
  for (const s of both)g.place(s*.105,0,.696,s*Math.PI/2,()=>{
    g.box(0,0,.009,.619,.619,.028,bronze,k.brass)
    g.box(0,0,.024,.597,.597,.011,ink,k.rubber)
    g.detail(26,()=>g.sign('hist:clock',0,0,.032,.564,.564,320,320,k.print))
    for(const t of both) {
      g.box(0,t*.292,.048,.596,.023,.046,green,k.enamel)
      g.box(t*.292,0,.048,.023,.561,.046,green,k.enamel)
      g.box(0,t*.298,.072,.598,.01,.004,bronze,k.brass)
      for(const y of [-.236,.236])rivet(g,t*.292,y,.071,.005)
    }
    // 11:10:32, as on the stopped clock above the fountain court.
    for(const [period,len,w,z] of [[43200,.142,.013,.038],[3600,.202,.01,.043],[60,.241,.003,.048]]){
      const a=TAU*(11*3600+10*60+32)/period
      const edge=(u:number,v:number):V=>[Math.cos(a)*u+Math.sin(a)*v,Math.cos(a)*v-Math.sin(a)*u,z]
      g.panel(edge(-w,-.038),edge(w,-.038),edge(w*.52,len),edge(-w*.52,len),
        period===60?red:ink,k.enamel)
    }
    g.rod([0,0,.033],[0,0,.056],.017,bronze,k.brass,12,.014,true)
    g.front(0,0,.061,.574,.574,0xbec9be,k.glass)
  })
}

// Two former picture rails. UVs for the spared glaze follow the same
// 237 × 121 mm joints as the original field, in floor-local coordinates.
function trace(g:Joinery, rail:boolean) {
  const span=rail?2.093:1.456
  g.front(0,1.79,.0014,span,rail?.963:1.044,rail?0xc2bfa9:0xc1bba6,k.wall)
  for (const t of both) {
    const y=1.79+t*.459
    if(rail){
      g.box(0,y,.012,span-.083,.038,.021,alloy,k.steel)
      g.box(0,y+.019,.027,span-.063,.011,.021,bronze,k.steel)
    }
    for(const u of [-.441,-.145,.145,.441]){
      const x=span*u
      if(rail)rivet(g,x,y-.003,.023,.008)
      else {
        g.front(x,y,.004,.037,.023,0x958c73,k.cement)
        g.rod([x,y,.003],[x,y,.008],.009,coal,k.rubber,6,.007,true)
      }
    }
  }
}

export function passageHistory(g:Joinery,s:Survey) {
  g.group('wayfinding:passages')
  // Both shared partitions have 100 mm half-thickness. Their south
  // faces open towards -Z. The seats on the inside street stay clear.
  const inside=byId.prom.b-.1,north=byId.northWalk.b-.1
  g.detail(8,()=>{
    g.place(-14.4,0,inside,Math.PI,()=>fireCase(g))
    g.place(12.198,0,inside,Math.PI,()=>station(g))
    g.place(-1.45,0,inside,Math.PI,()=>trace(g,true))
    g.place(-11.909,2.995,north,Math.PI,()=>clock(g))
    g.place(3.63,0,north,Math.PI,()=>trace(g,false))
  })
  const mount=(name:string,x:number,z:number,w:number,d:number,low:number,high:number)=>
    s.block(obstacle('passage:'+name,x,z-d/2,w,d,high,low))
  mount('cabinet',-14.4,inside,.406,.238,.649,1.431)
  mount('latch',-14.561,inside,.026,.281,.973,1.107)
  mount('blade',-14.4,inside,.282,.175,2.296,2.588)
  mount('station',12.198,inside,.154,.174,1.076,1.27)
  mount('bell',12.198,inside,.215,.157,2.283,2.497)
  mount('clock',-11.909,north,.367,1.017,2.674,3.316)
}

export function printHistory(c:CanvasRenderingContext2D,key:string,w:number,h:number) {
  const id=key.replace(/^hist:/,'')
  const paper='#f3e7c8', scarlet='#a32719', dark='#292820', green='#285551'
  const text=(line:string,y:number,size:number,color=dark,font='Arial')=>{
    c.fillStyle=color
    c.font='bold '+Math.round(size*h)+'px '+font
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(line,w/2,y*h,w*(id==='blade'?.81:.92))
  }
  const fill=(color:string)=>{c.fillStyle=color;c.fillRect(0,0,w,h)}
  if(id==='clock'){
    fill('#e8dfc5')
    for(let j=0;j<60;j++){
      c.save()
      c.translate(w/2,h/2)
      c.rotate(j*TAU/60)
      c.fillStyle=dark
      const major=j%5===0
      c.fillRect(major?-3:-1,-h*.474,major?6:2,major?17:8)
      if(major) {
        c.translate(0,-h*.354)
        c.rotate(-j*TAU/60)
        c.textAlign='center'
        c.textBaseline='middle'
        c.font='bold 32px Arial'
        c.fillText(String(j/5||12),0,0)
      }
      c.restore()
    }
    text('TIDELINE',.323,.041,green,'Georgia')
    text('S Y N C H R O N O U S',.675,.022,dark)
  }else if(id==='gauge'){
    c.beginPath();c.arc(w/2,h/2,w/2,0,TAU);c.clip()
    fill(paper)
    for(let i=-9;i<=9;i++){
      c.save();c.translate(w/2,h/2);c.rotate(i*.247)
      c.fillStyle=Math.abs(i)<3?green:scarlet
      c.fillRect(-4.36,-43,8.72,11)
      c.fillStyle=dark;c.fillRect(-1,-32,2,i%3?4:8)
      c.restore()
    }
    text('PSI',.737,.123)
  }else if(id==='blade'){
    fill(scarlet)
    c.strokeStyle=paper;c.lineWidth=4;c.strokeRect(5,5,w-10,h-10)
    text('FIRE',.192,.187,paper)
    text('EXTINGUISHER',.338,.078,paper)
    c.fillStyle=paper
    c.fillRect(53,88,26,56)
    c.beginPath();c.moveTo(21,137);c.lineTo(111,137);c.lineTo(66,187);c.closePath();c.fill()
  }else if(id==='door'){
    fill(paper);text('F I R E    E X T I N G U I S H E R',.535,.68,scarlet)
  }else if(id==='pull'){
    fill(scarlet);text('FIRE',.291,.54,paper);text('PULL  DOWN',.779,.29,paper)
  }else if(id==='ticket'){
    fill('#dfc070')
    text('INSPECTION',.12,.085)
    text('1998',.21,.083,scarlet)
    c.fillStyle=dark
    c.fillRect(40,43,1,110)
    for(let i=0;i<8;i++){
      c.fillStyle=dark;c.fillRect(7,42+i*15,82,1)
      if(i===7)break
      c.font='11px Courier New';c.textAlign='left';c.fillText('0'+(i+1),11,50+i*15)
      if(i<6){c.font='italic 13px Georgia';c.fillStyle='#3d4956';c.fillText(i===4?'J.F.':'GW',48,51+i*15)}
    }
  }else if(id==='sleeve'){
    fill(paper);text('MULTI-PURPOSE',.088,.072,scarlet)
    text('A  B  C',.225,.179)
    c.fillStyle=scarlet;c.fillRect(5,52,w-10,2)
    for(const [j,t] of ['PULL PIN','AIM LOW','SQUEEZE','SWEEP'].entries())
      text((j+1)+'    '+t,.408+j*.124,.079)
    text('DRY CHEMICAL',.926,.064,scarlet)
  }
  const rng=random(2195)
  for(let i=0;i<w*h/134;i++){
    c.fillStyle='rgba(81,47,21,.135)'
    c.fillRect(w*rng(),h*rng(),1+2*rng(),1+2*rng())
  }
}
