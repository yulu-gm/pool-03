import { random } from '../../../../galleria/kit.ts'
import { paintShell } from '../shell/signs.ts'
import { paintTenants } from '../tenants/print.ts'
import { paintAuditorium } from '../auditorium/lettering.ts'

const red='#8f3c34',film='#59232a',black='#201d1a',paper='#f1deb4',cream='#ffefcc',brass='#d4a768'
const green='#244946',ink='#1f2c31',navy='#192e3e',gold='#e1aa54'
const slab='Georgia,serif',mono='"Courier New",monospace',sans='Arial,sans-serif'
const titles:Record<string,[string,string,string,string,string]>={
  lowwater:['LOW WATER','THE LAST FERRY LEAVES AT TWO',navy,'#b16147','#ffdb8e'],
  blind:['BLIND SPOT','A MOTION PICTURE IN BLACK AND WHITE','#251e27','#806768','#ddd3b5'],
  shore:['OFF SEASON','THE HOTEL IS STILL OPEN','#1a3944','#427876','#ffc798'],
  orbit:['ORBITAL','A FLIGHT BEYOND THE OUTER LIGHTS','#24253e','#704667','#f7b279'],
  check:['ROOM 607','SOMEONE HAS ALREADY CHECKED IN','#652321','#c27042','#ffdda4'],
  signal:['THE SIGNAL','THE LIGHT COMES ON AT MIDNIGHT','#1d303a','#476579','#fae2ad'],
}
export function paintUpper(c:CanvasRenderingContext2D,key:string,w:number,h:number,studio:CanvasImageSource){
  const [owner,id]=key.split(':')
  if(owner==='u2')return paintShell(c,key,w,h)
  if(owner==='a2')return paintAuditorium(c,key,w,h)
  if(owner==='t2')return paintTenants(c,key,w,h,studio)
  const rng=random(Array.from(key).reduce((a,l)=>a*31+l.charCodeAt(0)|0,841))
  const rect=(x:number,y:number,u:number,v:number,col:string)=>{c.fillStyle=col;c.fillRect(x*w,y*h,u*w,v*h)}
  const fill=(col:string)=>rect(0,0,1,1,col)
  const stroke=(inset:number,width:number,col:string)=>{
    c.strokeStyle=col;c.lineWidth=width
    c.strokeRect(inset,inset,w-2*inset,h-2*inset)
  }
  const line=(label:string,y:number,sz:number,col=black,font=sans,weight='bold',x=.5,m=.94)=>{
    c.font=weight+' '+(h*sz)+'px '+font
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
    c.fillText(label,x*w,y*h,m*w)
  }
  const oval=(x:number,y:number,a:number,b:number,col:string,r=0)=>{
    c.fillStyle=col;c.beginPath()
    c.ellipse(x*w,y*h,a*w,b*h,r,0,Math.PI*2);c.fill()
  }
  const shape=(col:string,...v:number[])=>{
    c.beginPath()
    for(let i=0;i<v.length;i+=2)c.lineTo(v[i]*w,v[i+1]*h)
    c.fillStyle=col;c.closePath();c.fill()
  }
  const fan=(x:number,y:number,u:number,v:number,col:string)=>{
    for(let j=-4;j<=4;j++) {
      const a=j*.267,b=a+.19
      const r=1-.061*Math.abs(j)
      shape(col,x,y,x+u*r*Math.sin(a),y-r*v*Math.cos(a),x+u*r*Math.sin(b),y-r*v*Math.cos(b))
    }
  }
  const grad=(a:string,b:string)=>{
    const g=c.createLinearGradient(0,0,w*.09,h*.86)
    g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  if(owner==='staff'){
    fill('#ebd3ae')
    if(id.startsWith('no')){
      line('No. '+id.slice(-2),.498,.483,ink,mono);stroke(3,1.6,red)
    }else{
      line('TIDELINE',.1,.121,film,slab)
      line('U S H E R S     O N L Y',.209,.052,green)
      rect(.08,.269,.84,.009,film)
      for(let j=0;j<7;j++){
        line(['Check all doors before showtime.','Leave the aisle lights on.','Do not lock the exit lobby.',
          'Pass all stubs to the office.','Wait for the third bell.','Leave a key with reception.','Report all lost property.'][j],
          .339+j*.079,.037,ink,mono,'bold',.5,.865)
      }
      line('ALDER PORT   •   1984',.94,.047,film,slab)
    }
  }else if(id.startsWith('poster-')){
    // Six original two- and three-colour lobby cards. Black solids, coarse
    // halftones and the rubbed edge of the return fold share a print run.
    const name=id.slice(7)
    const [title,tag,a,b,d]=titles[name]
    grad(a,b)
    oval(.54,.326,.321,.218,d)
    const water=(y:number)=>{
      rect(0,y,1,1-y,a)
      for(let i=0;i<200;i++) {
        const t=rng()*.29
        rect(.54+(rng()-.5)*(.27+t*1.24)-.073,y+t,.016+.151*rng(),.001+.004*rng(),i%4===0?d:b)
      }
    }
    if(name==='lowwater'||name==='signal') {
      for(let i=0;i<6;i++)
        shape(i%2===0?b:a,0,.385+i*.022,.233,.342+i*.039,.56,.448+i*.018,.71,.376+i*.032,1,.318+i*.041,1,.6,0,.6)
      water(.516)
      if(name==='signal'){
        shape(cream,.425,.265,1,.183,1,.251,.425,.274)
        shape(a,.331,.47,.37,.28,.437,.28,.481,.47)
        rect(.357,.245,.094,.04,a)
        shape(a,.335,.246,.403,.217,.47,.246)
        oval(.413,.264,.019,.013,cream)
        for(let j=0;j<3;j++)rect(.399,.315+j*.046,.015,.016,b)
        shape(a,0,.46,.248,.423,.662,.466,.836,.532,0,.532)
      }else{
        shape(a,.168,.462,.831,.462,.755,.517,.27,.517)
        rect(.265,.377,.39,.105,a);rect(.206,.427,.574,.042,a)
        rect(.41,.347,.144,.044,a);rect(.473,.248,.011,.17,a)
        for(let j=0;j<9;j++)rect(.282+j*.041,.391,.022,.023,d)
        for(let j=0;j<14;j++)rect(.233+j*.037,.437,.023,.017,d)
        rect(.362,.314,.059,.054,a)
        for(let i=0;i<25;i++)oval(.37-i*.008,.316-i*.002,.023,.017,'#24304539')
      }
      for(let j=0;j<8;j++){
        const x=.145+rng()*.665,y=.16+rng()*.104,r=.019*rng()+.009
        shape(a,x-r,y,x,y+.009,x+r,y-.003,x,y+.003)
      }
    }else if(name==='check'||name==='shore'){
      const sx=name==='shore'?.073:.232
      shape(a,sx,.724,sx,.337,.756,.207,.965,.344,.965,.738)
      for(let i=0;i<5;i++)for(let j=0;j<8;j++){
        const x=sx+j*(.782-sx)/8+.02,y=.368+i*.067-j*.015
        rect(x,y,.043,.048,i===2&&j===5?cream:b)
        rect(x+.017,y,.004,.049,a)
        rect(x-.003,y+.048,.049,.004,d)
      }
      for(let i=0;i<11;i++){
        rect(.83+i*.009,.328+i*.024,.039,.015,b)
      }
      if(name==='shore')water(.624)
      else{
        oval(.172,.427,.112,.076,d)
        oval(.171,.405,.052,.035,a)
        rect(.145,.4,.053,.243,d)
        rect(.172,.563,.098,.036,d)
        rect(.172,.614,.071,.028,d)
      }
    }else if(name==='orbit'){
      for(let j=0;j<130;j++)oval(rng(),rng()*.67,.001+rng()*.003,.002,d)
      oval(.54,.326,.319,.046,b,-.42)
      oval(.54,.326,.49,.016,cream,-.42)
      oval(.54,.326,.171,.119,a)
      oval(.526,.337,.146,.1,b)
      for(let i=0;i<5;i++)shape(a,.14+i*.224,.717,.373+i*.166,.47,.351+i*.213,.717)
    }else{
      for(let i=0;i<26;i++)rect(0,.155+i*.017,1,.004,b)
      shape(a,0,.297,.513,.364,1,.329,1,.558,0,.55)
      shape(d,.12,.436,.43,.367,.77,.433,.536,.485)
      oval(.455,.426,.073,.058,a)
      oval(.428,.41,.018,.011,cream)
      for(let j=0;j<10;j++)rect(.115+j*.076,.548,.032,.132,a)
    }
    const lower=c.createLinearGradient(0,.561*h,0,.767*h)
    lower.addColorStop(0,a+'00');lower.addColorStop(1,a)
    c.fillStyle=lower;c.fillRect(0,h*.507,w,h*.498)
    line('A L D E R   •   P I C T U R E S',.055,.022,d)
    line(title,.786,.102,d,name==='orbit'?sans:slab,'bold',.5,.878)
    line(tag,.86,.022,cream,sans)
    line('NORTH COAST FILM CO.   •   A TIDELINE RELEASE',.913,.0145,cream,sans,'normal',.5,.79)
    line('PHOTOGRAPHED IN VISTACOLOUR    /    35 mm    STEREO',.935,.014,cream,sans,'normal',.5,.79)
    stroke(7,2,d);stroke(11,.65,d)
    for(let i=0;i<3;i++)rect(0,.2499*(i+1),1,.0027,'#f6e9ca1b')
    c.globalAlpha=.062
    for(let j=0;j<h;j+=3)for(let i=j%2;i<w;i+=4){
      c.fillStyle=black;c.fillRect(i,j,1.7,1.4)
    }
    c.globalAlpha=1
  }else if(id==='cinema'){
    grad(film,'#3b2426')
    line('T I D E L I N E    C I N E M A',.554,.699,red,slab,'bold',.503,.827)
    line('T I D E L I N E    C I N E M A',.508,.699,cream,slab,'bold',.5,.827)
    for(const x of [.046,.954])fan(x,.841,.041,.724,brass)
  }else if(id==='reed'){
    fill(film);fan(.48,.791,.5,.681,brass);rect(.477,.771,.029,.167,brass)
  }else if(id.startsWith('programme')){
    fill(paper);stroke(4,1.7,red)
    const west=id.endsWith('-1')
    line(west?'L O W    W A T E R':'T H E    S I G N A L',.281,.341,ink)
    line(west?'1·15     4·30     7·45':'2·30     5·50     9·10',.733,.324,red,mono)
    rect(0,.506,1,.019,'#886a48')
  }else if(id==='till'){
    fill(film);line('B   O   X      O   F   F   I   C   E',.514,.735,cream,slab)
  }else if(id.startsWith('window')){
    const i=+id.slice(-1)
    fill(i===1?red:green)
    line(['A D M I S S I O N','T I C K E T S','R E S E R V E D'][i],.524,.539,cream,slab,'bold',.57,.723)
    oval(.109,.5,.053,.334,cream)
    line('0'+(i+1),.541,.416,film,slab,'bold',.109,.081)
    stroke(4,1.3,brass)
  }else if(id.startsWith('price')){
    fill('#182720')
    line(['00  3.75','01  4.10','00  0.00'][+id.slice(-1)],.51,.707,'#9fe8af',mono)
  }else if(id==='menu'){
    fill('#f0dfbe')
    rect(0,0,1,.259,green)
    line('AT   THE   CANDY   COUNTER',.136,.155,cream,slab)
    for(const x of [.086,.914])fan(x,.211,.049,.158,brass)
    const items=[['BUTTERED CORN','2.10'],['PEANUTS','1.20'],['CHOCOLATE','1.45'],
      ['COLA','1.25'],['LEMON SODA','1.25'],['COFFEE','0.85']]
    rect(.498,.26,.004,.74,green)
    for(const [i,[title,price]] of items.entries()){
      const y=.389+i%3*.239,x=i>=3?.5:0
      line(title,y,.101,ink,sans,'bold',x+.18,.29)
      line(price,y,.123,red,mono,'bold',x+.405,.123)
      rect(x,y+.108,.5,.007,'#866743')
    }
    stroke(2,2,black)
  }else if(id==='corn'){
    fill('#a63a25');line('★    HOT   POPCORN    ★',.508,.733,cream,slab)
  }else if(id==='closed'||id==='soon'||id==='now'||id==='row'){
    fill(id==='closed'?film:green)
    stroke(2,1.6,brass)
    line(({closed:'C L O S E D',soon:'COMING   SOON',now:'NOW   SHOWING',row:'AISLES'})[id],.505,.492,cream,slab)
  }else if(id==='admit'||id==='sheet-1'||id==='sheet1'||id==='album'){
    fill(id==='album'?film:paper);stroke(6,1.8,brass)
    if(id==='album'){
      fan(.47,.462,.34,.28,brass)
      line('Meridian',.58,.124,paper,slab)
      line('P O R T R A I T S',.71,.042,cream)
    }else if(id==='admit'){
      line('TIDELINE',.139,.117,red,slab)
      line('HOUSE RULES',.254,.071,green)
      const rules=['NO SMOKING','LATE SEATING','AT USHER’S DISCRETION','KEEP ALL AISLES CLEAR',
        'RETAIN TICKET STUB','UNTIL END OF SHOW','CHILDREN MUST BE','ACCOMPANIED']
      for(let i=0;i<8;i++){
        rect(.093,.338+i*.069,.81,.005,'#836d4a')
        line(rules[i],.371+i*.069,.042,black,mono)
      }
    }else{
      // The four leader cans below these forms carry print 041.
      // Intake was signed off. The return log stops before the tail.
      const intake=id==='sheet-1',tone=intake?green:film
      line('TIDELINE',.139,.117,red,slab)
      line(intake?'INSPECTION':'REWIND  LOG',.254,.071,tone)
      rect(.092,.319,.816,.068,tone)
      line('041     35 mm     '+(intake?'16':'17')+' JUL 98',.355,.042,cream,mono)
      for(let i=0;i<4;i++){
        const y=.45+i*.107
        line('R·0'+(i+1),y,.047,black,mono,'bold',.202,.203)
        if(intake||i<3){
          line((intake?['18.10','18.24','18.39','18.55']:['00.48','01.03','01.19'])[i],y,.046,ink,mono,'bold',.477,.218)
          line(intake?'D. Goff':'M. Bell',y,.053,intake?'#2e4554':'#514235',slab,'italic',.737,.283)
        }
        rect(.092,y+.049,.816,.004,'#836d4a')
      }
      line(intake?'ALDER  PRINT  LAB':'RETURN   TO   VAULT',.886,.038,tone)
    }
  }else if(id==='seal'){
    fill(green);fan(.49,.405,.218,.303,brass)
    line('TIDELINE',.568,.225,cream,slab)
    line('A L D E R    P O R T',.781,.083,paper);stroke(5,2,brass)
  }else if(id.startsWith('tariff')){
    fill(green);stroke(4,1.2,brass)
    line(id.endsWith('-1')?'MATINÉE':'EVENING',.185,.186,brass,slab)
    for(let i=0;i<3;i++){
      const price=(id.endsWith('-1')?['$3.75','$2.85','$2.25']:['$4.10','$3.75','$2.85'])[i]
      line(['ADULT','JUNIOR','SENIOR'][i],.425+.204*i,.122,cream,sans,'normal',.265,.415)
      line(price,.425+.204*i,.163,cream,mono,'bold',.744,.42)
    }
  }else if(id==='ticket'){
    fill('#e9b780')
    line('TIDELINE  •  ALDER PORT',.204,.211,red,slab,'bold',.40,.756)
    line('ADMIT ONE',.534,.292,ink,slab,'bold',.409,.696)
    line('16 JUL 98     23.10',.803,.163,ink,mono,'bold',.408,.696)
    for(let j=0;j<8;j++)rect(.802,.012+j*.13,.006,.068,red)
    line('041',.48,.238,red,mono,'bold',.899,.158)
    stroke(3,1.1,red)
  }else if(id==='reentry'){
    fill(ink);stroke(6,2,brass)
    line('M A T I N É E    •    1   3   1   5',.32,.264,paper)
    line('For re-entry please present your ticket stub',.69,.25,cream,slab,'normal')
  }else if(id.startsWith('rack')||id.startsWith('tag')||id.startsWith('leader')){
    fill(id.startsWith('rack')?green:paper)
    const n=Number(id.slice(-1))
    if(id.startsWith('rack'))line(['A    01 – 08','B    09 – 16','C    17 – 24','D    25 – 32'][n],.514,.437,paper,mono)
    else if(id.startsWith('tag'))line('AP-'+(416+10*n),.52,.414,black,mono)
    else{
      stroke(5,2,red)
      line('ALDER PRINT LAB',.166,.127,red,slab)
      rect(.052,.275,.897,.012,red)
      line('TIDELINE    041',.406,.128,black,mono)
      line(['SOUND TEST','HEAD','PICTURE','TAIL'][n],.613,.158,ink,mono)
      line('35 mm     R·0'+(n+1)+'    16 JUL 98',.816,.082,red,mono)
    }
  }else{
    const text:Record<string,string>={
      'proof-table':'LIGHT TABLE   •   04','kitchen-prep':'PREP   /   2',
      auditorium:'A U D I T O R I U M     →',exit:'E X I T    •    G A L L E R Y   ↑',
      out:'←   E A S T     S T A I R',stubbox:'R E T A I N   S T U B',danger:'KEEP HANDS CLEAR',
    }
    if(!text[id])throw Error('Missing upper sign '+key)
    fill(id==='danger'?red:film)
    line(text[id],.51,.548,cream,slab)
  }
  c.globalCompositeOperation='source-atop'
  for(let i=0;i<w*h/116;i++) {
    c.fillStyle=rng()<.68?'#301c1521':'#efdfb634'
    c.fillRect(rng()*w,rng()*h,.74+rng()*3.51,.92+rng())
  }
}
