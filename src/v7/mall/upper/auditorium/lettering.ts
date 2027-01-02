import { random } from '../../../../galleria/kit.ts'

// Local artwork for the screen, aisle endplates and the projector castings.
export function paintAuditorium(c:CanvasRenderingContext2D,key:string,w:number,h:number) {
  const [,kind,n]=key.split(':'), amber='#dec292', bone='#efe1bc', ink='#302b29', blue='#263a3c'
  const paper=(base:string,border:string)=>{
    c.fillStyle=base
    c.fillRect(0,0,w,h)
    c.strokeStyle=border
    c.lineWidth=Math.max(1,h*.013)
    c.strokeRect(h*.048,h*.048,w-.096*h,h*.904)
  }
  const text=(label:string,y:number,size:number,tint:string,font='Arial',x=.5,span=.89)=>{
    c.font='bold '+(size*h)+'px '+font
    c.textBaseline='middle'
    c.textAlign='center'
    c.fillStyle=tint
    c.fillText(label,x*w,h*y,w*span)
  }
  if(kind==='windings') {
    // The exposed edge of the wound print shows pressure bands,
    // layers of acetate and a few pale streaks at cemented splices.
    const r=random(11287)
    c.fillStyle='#382c2a'
    c.fillRect(0,0,w,h)
    c.lineWidth=.82
    for(let i=24;i<w/2;i++){
      c.strokeStyle=r()>.13?'rgba(204,143,92,'+(.039+r()*.218)+')':'#291f21'
      c.beginPath()
      c.arc(w/2,h/2,i,0,Math.PI*2)
      c.stroke()
    }
    for(let i=0;i<7;i++){
      const a=r()*Math.PI*2
      c.strokeStyle='rgba(249,213,168,.44)'
      c.beginPath()
      c.arc(w/2,h/2,w*(.31+r()*.18),a,a+.049+r()*.183)
      c.stroke()
    }
    return
  }
  if(kind==='stock'){
    // Tiny successive exposures of the pier, between an amber edge
    // code and the narrow variable-area optical sound track.
    const r=random(1713)
    c.fillStyle='#be8e53'
    c.fillRect(0,0,w,h)
    c.fillStyle='#362725'
    c.fillRect(0,1,w,h-3)
    for(let x=0;x<w;x+=24) {
      c.fillStyle='#a6b7a0'
      c.fillRect(x+1,4,22,26)
      c.fillStyle='#545f59'
      c.fillRect(x+13,4,10,26)
      c.fillStyle='#4e3931'
      const y=14+x/w*5
      c.fillRect(x+6,y,16,6)
      c.fillRect(x+10,y-5,2,18)
      c.fillStyle='#ffe7a7'
      c.fillRect(x+8,y+1,1,4)
      for(let j=0;j<24;j++)c.fillRect(x+j,1,1,r()*2+.48)
    }
    return
  }
  if (kind==='seat') {
    paper('#392f2b',amber)
    text(String(+n).padStart(2,'0'),.55,.762,'#fff5d7','Georgia')
  } else if(kind==='row') {
    paper('#403539',amber)
    text('ROW',.232,.18,amber)
    text(String.fromCharCode(65+Number(n)),.625,.666,bone,'Georgia')
  } else if(kind==='booth') {
    paper('#243030',amber)
    text('T I D E L I N E',.216,.15,amber,'Georgia')
    text('PROJECTION',.563,.325,bone)
    text('SCREEN   1',.796,.131,amber)
  } else if (kind==='sonic') {
    paper(ink,amber)
    text('A  L  D  E  R',.512,.63,bone)
  } else if(kind==='bank') {
    paper(blue,bone)
    text('N°  0'+(+n+1),.515,.53,bone,'Georgia')
  } else if(kind==='fire') {
    paper('#903328',bone)
    text('FIRE SHUTTER',.354,.359,bone)
    text('KEEP THIS PORT CLEAR',.74,.199,bone)
  } else if(kind==='timing') {
    paper(ink,bone)
    text('35 mm     •     SPEED   24    /    25',.306,.266,amber)
    for(let i=0;i<=30;i++)c.fillRect(w*(.073+i*.028),h*.59,1,h*(i%5===0?.268:.152))
  } else if(kind==='stub') {
    paper('#e9b780','#862d2c')
    text('TIDELINE  •  ALDER PORT',.212,.178,'#862d2c','Georgia')
    text('ADMIT ONE',.514,.287,ink,'Georgia')
    text('16 JUL 98    23.10',.795,.157,ink,'Courier New')
  } else if(kind==='private') {
    paper(blue,amber)
    text('PRIVATE',.396,.343,bone)
    text('EMPLOYEES ONLY',.736,.155,amber)
  } else if(kind==='warning') {
    paper('#dfcea4',ink)
    c.fillStyle='#952b29'
    c.fillRect(.044*w,.081*h,.912*w,.349*h)
    text('DANGER',.255,.278,bone)
    text('HIGH VOLTAGE',.602,.18,ink)
    text('ISOLATE BEFORE OPENING',.796,.107,ink)
  } else if(kind==='machine') {
    paper('#253137',amber)
    text('N O R T H    S O U N D',.286,.22,bone,'Georgia')
    text('35  ·  SERIES  IV',.648,.288,amber)
  } else throw Error('Missing auditorium plate '+key)
  const rnd=random(w*523+h*31+(Number(n)||0))
  for(let i=0;i<w*h/106;i++) {
    c.fillStyle=rnd()>.36?'rgba(43,34,24,.193)':'rgba(236,211,168,.21)'
    c.fillRect(rnd()*w,rnd()*h,rnd()*2+.83,rnd()+.67)
  }
}
