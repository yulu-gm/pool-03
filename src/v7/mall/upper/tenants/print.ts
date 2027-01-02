import { random, TAU } from '../../../../galleria/kit.ts'

const wine='#733832',pine='#214e4c',gold='#d39c50',vanilla='#f1dfbc',paper='#f4e8d1',ink='#282921'
const entrees=[
  ['Bay Burger','2.35','BACON • GRILLED ONION'],
  ['Supper Fries','1.15','HOT FROM THE KETTLE'],
  ['Morning Coffee','0.75','FILTER • DECAF'],
  ['Cool Mint','1.20','ONE DIP • WAFFLE CONE'],
  ['Cherry Sundae','1.95','CHERRY • WHIPPED CREAM'],
  ['Soda Float','1.25','LEMON • VANILLA']
]
const receipts:Record<string,string[]>={
  slip:['01   NEG','01   PRT','     2.40','     1.95',' --------','     4.35'],
  grillSlip:['BAY GRILL','BURGER  2.35','FRIES   1.15','COFFEE  0.75','------------','TOTAL   4.25'],
  iceSlip:['SUMMER ICE','MINT    1.20','SUNDAE  1.95','------------','TOTAL   3.15'],
  dinerSlip:['HARBOUR VIEW','SALAD   1.95','TEA     0.70','------------','TOTAL   2.65'],
}

// All colours are the printed ink values, before the scene's irradiance,
// lamp transmission or the camcorder response.
export function paintTenants(c:CanvasRenderingContext2D,key:string,w:number,h:number,studio:CanvasImageSource):void {
  const id=key.replace(/^t2:/,''),r=random([...id].reduce((a,b)=>Math.imul(a,37)+b.charCodeAt(0),3821))
  const box=(x:number,y:number,u:number,v:number,col:string)=>{
    c.fillStyle=col;c.fillRect(w*x,h*y,w*u,h*v)
  }
  const fill=(col:string)=>box(0,0,1,1,col)
  const oval=(x:number,y:number,a:number,b:number,col:string,t=0)=>{
    c.beginPath();c.ellipse(w*x,h*y,w*a,h*b,t,0,TAU);c.fillStyle=col;c.fill()
  }
  const circle=(x:number,y:number,a:number,col:string)=>oval(x,y,a,a*w/h,col)
  const path=(p:number[][],col:string,width=0)=>{
    c.beginPath();c.moveTo(p[0][0]*w,p[0][1]*h)
    for(const [x,y] of p.slice(1))c.lineTo(x*w,y*h)
    if(width){c.strokeStyle=col;c.lineWidth=width*h;c.stroke()}else{c.fillStyle=col;c.fill()}
  }
  const type=(s:string,x:number,y:number,sz:number,col:string,width=.89,style='bold',font='Georgia')=>{
    c.font=style+' '+Math.max(2,h*sz)+'px '+font
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
    c.fillText(s,x*w,y*h,width*w)
  }
  const title=(s:string,y:number,sz:number,col:string,width=.89)=>type(s,.5,y,sz,col,width,'bold','Arial')
  const border=(pad:number,d:number,col:string)=>{
    c.strokeStyle=col;c.lineWidth=h*d;c.strokeRect(h*pad,h*pad,w-2*pad*h,h*(1-pad*2))
  }
  const sky=(top:string,middle:string,low:string)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,top);g.addColorStop(.65,middle);g.addColorStop(1,low)
    c.fillStyle=g;c.fillRect(0,0,w,h)
  }

  function dinerView(){
    sky('#639092','#ecd8ab','#f6ce81')
    circle(.705,.41,.036,'#f2d79a')
    for(let j=0;j<18;j++){
      const x=r(),y=.08+r()*.37
      for(let n=0;n<4;n++)oval(x+r()*.051,y+.021*r(),.009+.035*r(),.006+.025*r(),'#fff6de25')
    }
    for(let j=0;j<4;j++){
      const shore:number[][]=[[0,1]]
      for(let i=0;i<=380;i++){
        const x=i/380
        shore.push([x,.469+.064*j+.106*Math.sin(x*12+3*j)+.033*Math.cos(x*57+4*j)+.014*Math.sin(122*x+j)+.017*r()])
      }
      shore.push([1,1]);path(shore,['#ada595','#83928b','#657a77','#415d54'][j])
    }
    box(0,.635,1,.365,'#638682')
    for(let j=0;j<530;j++){
      const x=r(),y=.646+.354*r()
      box(x,y,.002+r()*.023,.003+.005*r(),Math.abs(x-.706)<.009+r()*.036?'#f5c784b0':r()>.6?'#e2d7b241':'#2e554644')
    }
    // Breakwater, stilt houses, ice boat and pole masts at Alder Port.
    box(.13,.639,.37,.017,'#412d22')
    for(let i=0;i<29;i++)box(.132+i*.013,.656,.002,.109*r(),'#3b332d')
    for(let i=0;i<10;i++){
      const x=.142+i*.031,a=.04+r()*.066
      box(x,.631-a,.031,a,i%3?'#a76b48':'#ddbd90')
      path([[x-.003,.631-a],[x+.016,.56-a],[x+.033,.631-a]],i%3?'#384039':'#935035')
      box(x+.01,.57,.006,.06,'#483926')
    }
    box(.316,.28,.016,.336,'#f6e8cf')
    box(.316,.402,.016,.057,wine)
    box(.311,.274,.026,.027,'#43322a')
    box(.316,.232,.016,.042,vanilla)
    path([[.313,.233],[.324,.188],[.335,.233]],wine)
    for(let i=0;i<5;i++) {
      const x=.462+.094*i,y=.738+.071*Math.sin(5.7*i)
      path([[x-.021,y],[x+.018,y],[x+.014,y+.025],[x-.016,y+.026]],wine)
      box(x,y-.213,.001,.22,ink)
      path([[x-.002,y-.201],[x-.002,y-.022],[x-.026,y-.022]],i%2?paper:vanilla)
      path([[x+.002,y-.18],[x+.002,y-.048],[x+.012,y-.046]],'#cc8c64')
    }
    for(const s of [-1,1]){
      const x=s>0?.917:.054
      for(let t=0;t<14;t++){
        const u=x+.007*t*s,base=.811+r()*.181,m=.35+.49*r()
        box(u,base-m,.003,m,'#253d34')
        for(let j=0;j<=11;j++){
          const off=.002+j*.0027,b=base-m+j*.06*m
          path([[u,b],[u+off,b+m*.187],[u-off,b+m*.178]],j%2?'#2b473d':'#365448')
        }
      }
      path([[s>0?1:0,.726],[x-.084*s,1],[s>0?1:0,1]],'#3c4934')
    }
  }

  function bridal(i:number){
    // Photograph the actual fitted sample. The framing shop mounts an
    // enlarged waist detail, a full figure and the pearl-work study.
    const proof=id.startsWith('proof')
    const number=proof?i:[3,1,2][i]
    fill(proof?'#e3d9bc':'#362f29')
    c.drawImage(studio,number*256,0,256,304,.046*w,.041*h,.908*w,.771*h)
    if(i%2===0)box(.046,.041,.908,.771,'#c19d741b')
    if(proof){
      title('E S T E L L E',.863,.068,ink,.75)
      type('C – 41      19  •  0'+(i+1),.5,.939,.033,ink,.86,'bold','Courier New')
    }else{
      type('Estelle',.5,.88,.082,paper,.737,'italic')
      title('B R I D A L    •    1 9 9 4',.956,.019,vanilla)
    }
    border(.022,.003,proof?wine:vanilla)
  }

  function entree(n:number){
    const cx=.5
    oval(cx,.608,.276,.044,'#461e2336')
    if(n===0){
      oval(cx,.588,.263,.052,'#d2ac64')
      oval(cx,.548,.265,.045,'#583224')
      path([[.242,.525],[.5,.478],[.784,.524],[.66,.584],[.511,.545],[.412,.598]],'#e8a12d')
      oval(cx,.504,.257,.054,'#8b3721')
      for(let i=0;i<6;i++)oval(.274+.089*i,.462,.078,.037,i%2?'#7f8b45':'#74843f',.12)
      oval(cx,.403,.264,.129,'#d9a153')
      box(.235,.409,.53,.041,'#e1ac65')
      for(let i=0;i<23;i++)oval(.352+.29*r(),.325+.077*r(),.008,.005,vanilla,r()-.5)
    }else if(n===1){
      for(let i=0;i<19;i++) {
        const x=.34+.32*r(),y=.24+.129*r()
        path([[x,y],[x+.026,y-.009],[x+.022,.606],[x-.012,.61]],i%2?'#e1a53c':'#ecbb4d')
      }
      path([[.28,.398],[.72,.398],[.65,.632],[.35,.632]],'#a3422b')
      type('Bay',.5,.523,.097,paper,.35,'italic')
    }else if(n===2){
      oval(.5,.558,.319,.062,'#b59868')
      oval(.5,.546,.31,.057,paper)
      oval(.693,.437,.107,.077,'#fff7e1')
      oval(.701,.437,.061,.047,'#886d4c')
      oval(.48,.454,.201,.133,paper)
      box(.277,.361,.405,.082,paper)
      oval(.48,.361,.204,.042,vanilla)
      oval(.48,.359,.179,.031,'#422e25')
      box(.292,.422,.366,.018,pine)
      for(const j of [.392,.471,.558])path([[j,.313],[j+.022,.277],[j,.251],[j+.031,.206]],'#f3eddfac',.008)
    }else if(n===3){
      path([[.351,.392],[.65,.392],[.5,.647]],'#c58346')
      for(let i=0;i<7;i++)path([[.364+i*.033,.399],[.5+i*.018,.647-i*.036]],'#89552b',.007)
      oval(.5,.344,.161,.101,'#a5bf86')
      for(let i=0;i<15;i++)circle(.413+.17*r(),.282+.107*r(),.008,ink)
    }else if(n===4){
      oval(.5,.62,.139,.029,paper)
      box(.477,.475,.046,.161,paper)
      oval(.5,.419,.22,.093,'#a1d0c7')
      for(let i=0;i<4;i++)oval(.39+.079*i,.371,.099,.054,i%2?paper:'#e1a990')
      for(let i=0;i<5;i++)oval(.5+.024*Math.sin(i*4),.349-.019*i,.143-.022*i,.031,vanilla)
      circle(.534,.238,.036,'#a53629')
      path([[.533,.238],[.52,.201],[.56,.194]],ink,.006)
    }else{
      path([[.4,.332],[.606,.332],[.574,.631],[.441,.631]],vanilla)
      path([[.414,.372],[.592,.372],[.551,.603],[.46,.603]],'#b97535')
      path([[.49,.396],[.586,.236],[.653,.211]],'#dc6858',.017)
      oval(.5,.342,.135,.047,paper)
    }
  }

  if(id==='objective'){
    // Engraving on the front retaining ring of the studio lens.
    fill('#1e2020')
    c.save()
    c.translate(w*.5,h*.5)
    c.font='bold '+Math.round(.068*h)+'px Arial'
    c.textAlign='center'
    c.textBaseline='middle'
    for(const [side,word] of ['P O R T R A I T    1 : 4 . 5','1 8 0 m m    •    M C    0 7 2 1 6'].entries()){
      const step=(side?-1:1)*2.31/word.length
      for(let i=0;i<word.length;i++) {
        c.save()
        c.rotate((i-(word.length-1)*.5)*step)
        c.fillStyle=word[i]==='•'?gold:'#e6dcbe'
        c.fillText(word[i],0,(side?1:-1)*h*.443)
        c.restore()
      }
    }
    for(let i=0;i<48;i++){
      c.rotate(TAU/48)
      c.fillStyle=i%12===11?'#b3452a':'#a8a398'
      c.fillRect(-.002*w,-.493*h,.004*w,(i%12===11?.055:.013)*h)
    }
    c.restore()
  }else if(id==='clock'){
    circle(.5,.5,.497,'#e1cfa6')
    for(let i=1;i<=60;i++){
      const a=i*TAU/60,s=Math.sin(a),u=-Math.cos(a),t=i%5?.43:.39
      path([[.5+.467*s,.5+.467*u],[.5+t*s,.5+t*u]],ink,i%5?.006:.013)
      if(i%5===0)type(String(i/5),.5+.331*s,.5+.331*u,.083,ink,.177)
    }
    title('H A R B O U R',.315,.033,pine,.292)
    title('QUARTZ',.648,.028,wine,.261)
  }else if(id==='card'||/^roster\d+$/.test(id)||id==='tag'){
    const ticket=id==='tag',small=id.startsWith('roster')
    const n=small?parseInt(id.slice(6),10):3
    const surname=['R. WEBB','H. WALLACE','E. GREY','M. JAMES','W. QUINN','S. DRAKE','C. HILL','A. MARSH','J. LI'][n]
    fill(small&&n%2?vanilla:paper)
    if(ticket){
      type('Estelle',.5,.221,.132,wine,.889,'italic')
      title('A L T E R A T I O N S',.374,.051,ink,.889)
      title('No. 4191',.596,.098,pine)
      title('JUL   16    98',.826,.075,wine)
      border(.022,.007,wine)
    }else if(small){
      title(surname,.51,.413,ink,.944)
      box(.019,.829,.931,.044,wine)
    }else{
      title('18   JUL   1998',.116,.123,wine)
      for(let i=0;i<6;i++)box(.081,.247+i*.13,.838,.007,pine)
      for(let i=0;i<4;i++)box(.081+i*.281,.247,.007,.656,pine)
      for(let i=0;i<4;i++)type('08:0'+i,.211,.313+i*.13,.044,wine,.237)
    }
  }else if(id==='in'||id==='out'||id==='time'){
    fill(id==='time'?ink:id==='in'?pine:wine)
    title(id==='time'?'1 1   :   1 0':id.toUpperCase(),.515,.691,paper)
    border(.031,.016,gold)
  }else if(id.startsWith('price')){
    const n=Number(id.slice(5))
    fill(vanilla)
    title('$ '+entrees[n][1],.511,.714,wine)
    border(.041,.023,ink)
  }else if(id.startsWith('portrait')||id.startsWith('proof')){
    bridal(Number(id.at(-1)))
  }else if(id==='studio'||id==='album'){
    sky('#442931','#754047','#522c34')
    border(.047,.014,'#b68e6c')
    border(.075,.004,'#d9b98c')
    type('Estelle',.5,.42,.552,vanilla,.726,'italic')
    title('B R I D A L    •    S T U D I O',.792,.125,'#f0ccb9',.764)
    for(const t of [-1,1]) for(let j=0;j<3;j++)oval(.5+t*.35,.415+(j-1)*.062,.019,.024,gold,.5*t*(j-1))
  }else if(id==='mural'){
    dinerView()
  }else if(id.startsWith('dish')||id.startsWith('special')){
    const poster=id.startsWith('special')
    const i=Number(id.at(-1)),n=poster?[0,4,2][i]:i
    const [name,price,tags]=entrees[n]
    fill(n%2?vanilla:'#ead6ae')
    const base=n>2?pine:wine
    box(0,0,1,.176,base)
    title(n>2?'SUMMER ICE':'BAY GRILL',.092,poster?.067:.121,paper,.864)
    if(poster) {
      c.save();c.translate(-w*.269,h*.163);c.scale(1.542,.73)
      entree(n)
      c.restore()
    } else entree(n)
    type(name,.5,.736,.117,base,.88,'bold italic')
    title(tags,.823,.037,ink,.864)
    box(0,.862,1,.138,base)
    title('$ '+price,.934,.104,paper)
    border(.018,.006,gold)
  }else if(['food','ice','grill','soda','coffee'].includes(id)){
    const label:Record<string,string>={food:'T H E   F O O D   C O U R T',ice:'S U M M E R    I C E',grill:'B A Y    G R I L L',soda:'Cola • Lemon • Tea',coffee:'Filter Coffee'}
    fill(['ice','food','soda'].includes(id)?pine:wine)
    const compact=id==='soda'||id==='coffee'
    type(label[id],.5,.512,id==='food'?.563:.62,vanilla,compact?.71:.817,'bold')
    for(const u of compact?[.079,.921]:[.043,.957]){
      const x=Math.min(compact?.051:.032,h/w*.159)
      path([[u,.29],[u+x,.5],[u,.71],[u-x,.5]],gold)
    }
    for(const v of [.07,.912])box(0,v,1,.017,gold)
  }else if(id==='menu'||id==='roster'||receipts[id]){
    const work=id==='roster',receipt=receipts[id],base=work?pine:receipt?ink:wine
    fill(receipt?'#cdbf9c':paper)
    type(receipt?'TIDELINE':work?'KITCHEN':'Harbour View',.5,.103,.082,base,.878,work?'bold':'bold italic')
    title(receipt?'18 JUL 1998':work?'CLOSING DUTIES':'F A M I L Y   D I N I N G',.184,.033,base)
    box(.059,.218,.883,.003,base)
    const rows=work?['Walk-in','Hood filters','Cold store','Extractor','Dish rail','Rinse tank','Lock up']:
      receipt||['Clam chowder','Fried perch','Garden salad','Steak & fries','Coconut pie','Hot tea','Orange float']
    for(const [j,row] of rows.entries()){
      const v=.282+j*.084
      type(row,receipt?.5:.346,v,.046,ink,receipt?.8:.533,'normal',receipt?'Courier New':'Georgia')
      if(!receipt){
        if(work){
          c.strokeStyle=pine;c.strokeRect(.746*w,(v-.024)*h,.066*w,.048*h)
          if(j<4)path([[.749,v],[.782,v+.021],[.841,v-.041]],'#46545b',.004)
        }else type(['2.95','4.50','1.95','6.75','1.75','.70','1.20'][j],.787,v,.047,ink,.176)
        box(.079,v+.036,.831,.0015,'#967d58')
      }
    }
    title(receipt?'THANK YOU':work?'SHIFT    04   /   JUL':'DAILY    8:00 – 10:00',.906,.031,base)
    if(!receipt)border(.017,.004,base)
  }else if(/^tub[0-2]$/.test(id)){
    const i=Number(id.slice(-1)),col=i===1?wine:pine
    fill(vanilla)
    box(0,0,1,.238,col)
    title('BAY  •  PREP    02',.129,.144,paper)
    title(['FLOUR','PAPRIKA','SALT'][i],.5,.309,ink)
    type(['09 / 14','09 / 08','09 / 16'][i]+'    M. B.',.49,.804,.155,col,.78,'italic','Georgia')
  }else if(['lcd','temp','tempOff'].includes(id)){
    fill('#182823')
    type(id==='lcd'?'  0.00':id==='temp'?'03 °C':'– – –',.5,.523,.771,'#92deb5',.84,'bold','Courier New')
  }else{
    const tag:Record<string,string>={viewer:'COLOR • LAB   400',flash:'S T R O B E   6 0 0',film:'120',back:'6 × 7   SYSTEM',clean:'RINSE'}
    if(!tag[id])throw Error('Unknown M2 shop print '+id)
    fill(id==='film'?gold:id==='clean'?pine:ink)
    title(tag[id],id==='film'?.586:.532,.582,id==='film'?wine:vanilla)
    if(id==='film')title('COLOR    N E G A T I V E',.143,.127,ink)
    border(.044,.016,'#d6b789')
  }
  for(let j=0;j<w*h/164;j++){
    c.fillStyle=r()>.4?'#4d2d2019':'#f1e8b82a'
    c.fillRect(r()*w,r()*h,r()*2.1+.9,r()*1.5+.62)
  }
}
