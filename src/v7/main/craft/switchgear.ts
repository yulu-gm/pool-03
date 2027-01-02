// East lobby, south wall. Physical labels and meter faces occupy one shared
// print atlas. The original three blocker boxes and handle envelope are fixed.
import type { Kit, Surface } from '../../shared/kit'
import { graphic, fill, type, line, border, stain, serviceLabel } from '../../../print'
import { api as a, out, side, pi, round, small, paint, label, screw, barrel, nicks, danger, bail, lock, skin } from './shop'

const edge=small(a.steel), shadow=small(a.rim), back=small(a.ink)
const mint=paint('enamel',0x9ca28f,.42)
const steel=paint('enamel',0x747c72,.49)
const strip=small(paint('steel',0x756657,.53))
const base=-.968,span=1.936,zero=108
const scale=graphic('gate:150VAC',188,121,(g,w,h)=>{
  const p='#282828',red='#92331f'
  fill(g,'#e8e0c5',0,0,w,h)
  const at=(i:number,r:number)=>{
    const angle=base+i*span/30
    return [94+r*Math.sin(angle),zero-r*Math.cos(angle)]
  }
  // Moving iron movement with a hairline scale and a red over-range mark.
  for(let i=0;i<=30;i++){
    const c=i>25?red:p
    line(g,c,i%5===0?2:1,...at(i,96),...at(i,i%5===0?82:i%2===0?87:91))
    if(i>0)line(g,c,.75,...at(i,96),...at(i-1,96))
    if(i%5===0)type(g,String(i*5),at(i,73)[0],at(i,73)[1],11,c,24,'bold serif')
  }
  type(g,'A.C. VOLTS',94,72,14,p,91,'bold serif')
  type(g,'60  Hz',94,86,10,p,61,'serif')
  type(g,'M  73',30,107,9,p,36,'bold monospace')
  type(g,'± 2 %',154,107,9,p,35,'monospace')
  stain(g,w,h,.139)
})
const testLog=graphic('gate:inspection',145,159,(g,w,h)=>{
  const ink='#3e403a',pen='#1f3b64'
  fill(g,'#d7c39f',0,0,w,h)
  border(g,ink,4,4,w-8,h-8,1.5)
  type(g,'SERVICE LOG',72,18,14,ink,116)
  line(g,ink,1,4,28,141,28)
  for(const [i,s] of ['5/12/95','10/7/96','1/31/97','7/17/98',''].entries()){
    const y=42+i*25
    if(!s)continue
    line(g,ink,.8,4,y+11,141,y+11)
    type(g,s,43,y,16,pen,68,'pen:service'+i)
    type(g,i===1?'R H':'J M',111,y,16,pen,44,'pen:service'+(i+4))
  }
  line(g,ink,.75,85,28,85,155)
  stain(g,w,h,.19)
})
const names=['LIGHTING   LP-1','MECHANICAL   C','RISER   D']
const volts=[[119,121,120],[122,119,120],[119,118,120]]
function meter(k:Kit,x:number,row:number,phase:number){
  const y=1.738,fh=.111,w=.176,pivot=y-(zero/121-.5)*fh
  // Cushion, rolled Bakelite bezel and recessed cover. Do not bury the
  // printed dial or intersect the needle with either face of the glass.
  k.box(x,y,.403,.214,.15,.012,back)
  k.box(x,y,.426,.205,.143,.048,round(a.blacktop,.006))
  skin(k,[x,y,.449],[
    [.205,.143,.006,0],[.205,.143,.006,.008],[.2,.138,.005,.02],
    [.176,.111,.004,.02],[.176,.111,.004,.002]
  ],shadow,0,1,false)
  k.print(x,y,.4513,w,fh,scale)
  k.box(x,y,.465,.176,.111,.003,small(a.glass))
  k.cyl(x,pivot,.4562,.007,.0085,back,11,out)
  k.cyl(x,pivot,.461,.004,.002,edge,8,out)
  function needle(m:Kit,v:number){
    const a=base+v*span/150
    const u=Math.sin(a)*.085,t=Math.cos(a)*.085
    m.rod(x-u*.062,pivot-t*.062,.456,x+u,pivot+t,.456,.00114,back,5)
    m.rod(x+u*.512,pivot+t*.512,.456,x+u,pivot+t,.456,.00123,small(paint('enamel',0x962312)),5)
  }
  // The lighting switch isolates LP-1. The upper riser is energised at
  // the video panel; C's physical key never energises or resets a circuit.
  if(row===1)needle(k,volts[row][phase])
  else k.motion({key:row===0?'fuse':'D',pivot:[x,pivot,.456],turn:[0,0,-span*volts[row][phase]/150]},m=>needle(m,0))
  for(const s of side)screw(k,x+.092*s,y-.063,.469,.0031)
  k.box(x,1.624,.404,.103,.039,.009,shadow)
  k.print(x,1.624,.41,.098,.034,label('ABC'[phase]+' – N','','#403d31','#ded6bb',72,25))
}

function riser(k:Kit,x:number,i:number){
  // Centre each riser on a cut mineral tile, leaving the T runs clear
  // of its flange. Carry the load on the bolted switchboard adaptor.
  const cover=i===2?small(mint):edge
  k.box(x,2.671,-.122,.29,.949,.217,steel)
  k.box(x,2.672,-.011,.283,.938,.009,cover)
  for(const y of [2.228,2.891,3.127]){
    k.box(x,y,-.12,.339,.045,.249,edge)
    k.box(x,y-.018,-.12,.341,.006,.251,shadow)
    for(const t of side)screw(k,x+t*.137,y,.0045,.006)
  }
  k.box(x,3.144,-.12,.381,.012,.302,shadow)
  k.box(x,2.207,-.12,.409,.014,.335,strip)
  for(const u of side)for(const v of side)k.cyl(x+u*.184,2.221,-.12+v*.143,.011,.018,edge,6)
}
function endCover(k:Kit,t:number){
  // Blind panels; neither end of the lineup presents a fourth door.
  k.group(1.7*t,0,0,t*pi/2,m=>{
    m.box(0,1.15,.003,.697,1.956,.006,steel)
    for(const s of side){
      m.box(s*.336,1.15,.007,.016,1.945,.005,edge)
      for(const y of [.206,.823,1.466,2.088])screw(m,s*.336,y,.01,.005)
    }
    m.box(0,1.962,.009,.646,.009,.009,shadow)
    m.box(0,.488,.009,.646,.009,.009,shadow)
    if(t>0){
      m.print(0,1.507,.008,.195,.116,danger('480 V FEED'))
      m.print(-.049,1.377,.008,.111,.056,serviceLabel('P-198','MAIN FEED','1989'))
      nicks(m,-.261,.824,.006,.125,143,edge)
    }
  })
}
function front(k:Kit,x:number,i:number,face:Surface){
  const hinge=x-.537,grip=x+.396
  k.box(x,1.14,.367,1.096,2.004,.016,back)
  k.box(x,1.14,.387,1.074,1.987,.025,round(face,.006))
  for(const s of [-1,0,1]){
    const y=1.117+.727*s
    barrel(k,hinge,y,.407,.137,.012)
    k.box(hinge+.027,y,.402,.047,.087,.005,edge)
    for(const t of side)screw(k,hinge+.032,y+t*.028,.405,.004)
    k.box(hinge-.015,y,.389,.015,.04,.036,edge)
  }
  k.box(grip,1.076,.403,.066,.489,.008,{...edge,bevel:.003})
  bail(k,grip,1.05,.407,.267,true)
  lock(k,grip,1.271,.407)
  for(const t of side)screw(k,grip,1.075+.22*t,.407,.0045)
  nicks(k,grip-.023,.943,.408,.042,149+i,strip)
  k.box(x,2.018,.403,.662,.133,.008,shadow)
  k.print(x,2.018,.408,.632,.114,label(names[i],'','#29413e','#e9d4ac',341,64))
  for(const t of side)screw(k,x+.323*t,2.018,.408,.004)
  k.print(x,.988,.401,.264,.149,danger())
  k.print(x+.219,.713,.402,.176,.088,serviceLabel('PA-23'+i,'SWITCHBOARD','1989'))
  if(i===1){
    k.print(x-.287,1.211,.401,.183,.202,testLog,[0,0,-.024])
    k.box(x-.29,1.311,.402,.084,.021,.0015,small(a.manila),[0,0,.072])
  }
  // A die-cut return around each downward-facing exhaust slot.
  k.box(x,.357,.402,.702,.189,.006,back)
  for(let j=0;j<9;j++){
    const y=.278+j*.021
    k.box(x,y,.414,.695,.006,.026,small(face),[.394,0,0])
    k.box(x,y-.009,.425,.693,.009,.003,i===1?edge:small(face))
  }
  for(const t of side)k.box(x+t*.348,.357,.411,.012,.198,.023,small(face))
  for(let j=0;j<3;j++)meter(k,x+(j-1)*.259,i,j)
}

export function gate(b:Kit){
  b.group(27.38,0,5.267,pi,k=>{
    const faces=[a.shell,mint,paint('enamel',0xada993,.57)]
    for(let i=0;i<3;i++){
      const x=(i-1)*1.15
      k.block(x,1.1,.046,1.128,2.2,.851,'electrical')
      k.box(x,.063,0,1.09,.126,.655,a.rim)
      k.box(x,.017,0,1.118,.034,.73,shadow)
      k.box(x,1.14,0,1.099,2.051,.738,a.iron)
      k.box(x,2.126,.383,1.115,.018,.023,edge)
      k.box(x,2.175,0,1.139,.054,.798,i===1?steel:a.sage)
      k.box(x,2.159,.399,1.137,.014,.011,edge)
      for(const t of side)k.cyl(x+t*.505,.039,.35,.012,.015,edge,6)
      k.group(x-.249,0,.098,0,m=>riser(m,0,i))
      front(k,x,i,faces[i])
    }
    for(const s of side){
      k.box(s*.575,1.146,.336,.058,2.011,.057,shadow)
      // Paired wall ties run back across the 264 mm service gap, not
      // through the painted plaster on the tea room side.
      const u=1.581*s
      k.box(u,1.936,-.625,.188,.131,.016,edge)
      k.box(u,1.936,-.49,.052,.062,.261,steel)
      k.box(u,1.936,-.374,.135,.128,.012,edge)
      for(const i of side)k.cyl(u+i*.067,1.936,-.607,.015,.021,strip,6,out)
      endCover(k,s)
    }
  })
}
