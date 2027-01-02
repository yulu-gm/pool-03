import type { Kit } from '../../shared/kit'
import { graphic } from '../../../print'
import { gateScreen } from './gate'
import { sides, pi, ink, trim, ochre, cove, nickel, bronze, bronzeRail, putty, recess, bright, reveal, plate } from './finish'

const linen=ink('fabric',0xafa588,.88)
const patch=ink('fabric',0x9b9c86,.87)
const ladder=trim('fabric',0x948367,.82)
const pine=ink('wood',0x825636,.45)
const frame=trim('enamel',0x817c68,.47)
const brass=trim('brass',0xb3985c,.44)
const shutter={...ink('enamel',0xb5a98c,.61),density:5}
const dark=trim('enamel',0x453f35,.58)
const rail=trim('rubber',0x796049,.67)
const outlet=trim('plastic',0xcfbc98,.48)
const glass={...trim('glass',0x9aa39b,.24),shadow:false}

function socket(b:Kit,x:number,y:number,z:number){
  b.box(x,y,z+.005,.079,.122,.01,outlet)
  for(const s of sides){
    b.box(x,y+.024*s,z+.011,.033,.032,.006,putty)
    for(const t of sides)b.box(x+t*.007,y+.004+.024*s,z+.0145,.0025,.009,.001,recess)
    b.rod(x,y-.007+.024*s,z+.014,x,y-.007+.024*s,z+.015,.003,recess,6)
  }
  b.rod(x,y,z+.01,x,y,z+.012,.0027,nickel,6)
}

const notice=graphic('v7-enquiries-notice',165,221,(g,w,h)=>{
  g.fillStyle='#deceb0';g.fillRect(0,0,w,h)
  g.textAlign='center';g.fillStyle='#7e2920'
  g.font='bold 18px Arial';g.fillText('MEMORANDUM',w*.5,30)
  g.fillStyle='#24221e'
  g.font='bold 13px Courier';g.fillText('VISITOR RECORDS',w*.5,57)
  g.font='12px Courier'
  const text=['Form 614-A is due','at the close of each','shift.','', 'Return all duplicate','slips to the typing','pool by 4:30 P.M.']
  for(const [i,s] of text.entries())g.fillText(s,w*.5,86+i*13)
  g.font='bold 10px Arial';g.fillText('ADMINISTRATION    07 / 16 / 98',w*.5,201)
})

function pinboard(b:Kit,x:number){
  // Phenolic notice mount screwed back to the partition. Both pin shafts
  // pass through the posted duplicate and bite into the 12 mm board.
  b.box(x,1.62,.086,.371,.472,.012,ink('fabric',0x946e46))
  for(const s of sides){
    b.box(x+s*.181,1.62,.093,.009,.454,.004,bronze)
    b.box(x,1.62+s*.2315,.093,.371,.009,.004,bronze)
  }
  b.box(x,1.62,.093,.295,.397,.002,trim('paper',0xc9b699))
  b.print(x,1.62,.0946,.292,.394,notice)
  for(const s of sides){
    b.rod(x+s*.117,1.796,.087,x+s*.117,1.796,.097,.0013,nickel,5)
    b.rod(x+s*.117,1.796,.095,x+s*.117,1.796,.099,.007,s<0?brass:reveal,9)
  }
}

// The four shades are the same size with different lift and tilt. The
// unused leaves nest above the bottom rail. Measure the ladder tapes off
// the leaf edges and stop them at the rail, clear of the pane and sill.
function shade(b:Kit,x:number,index:number){
  const count=index===0?18:index===3?15:19
  const angle=index===0?.711:index===1?.938:index===3?.869:1.167
  const head=2.255,first=2.227,pitch=.04625,depth=.055,thick=.003
  const bottom=first-(count-1)*pitch-(depth*Math.sin(angle)+thick*Math.cos(angle))*.5
  const edge=(depth*Math.cos(angle)+thick*Math.sin(angle))*.5
  const stack=(19-count)*.004,low=bottom-stack
  b.box(x,head+.0265,-.052,1.881,.053,.065,frame)
  b.box(x+.801,head-.002,-.028,.068,.016,.028,bronze)
  for(let i=0;i<count;i++){
    const t=first-i*pitch
    b.box(x,t,-.052,1.855,thick,depth,shutter,[angle,0,0])
  }
  for(let i=0;i<19-count;i++)
    b.box(x,bottom-.002-i*.004,-.052,1.855,.0038,depth,shutter)
  b.box(x,low-.01,-.052,1.873,.02,.058,{...frame,bevel:.003})
  for(const s of sides){
    b.box(x+s*.939,1.826,-.0125,.018,.964,.016,bronze)
    for(const t of sides){
      // A little extra fullness over the raised stack until it reaches
      // the two slots in the bottom rail.
      const u=x+s*.66,z=-.052+t*(edge+.0009)
      const turn=stack?.017:0,level=bottom+turn
      b.box(u,(head+level)/2,z,.012,head-level,.0018,ladder)
      if(stack){
        const v=-.052+t*.0284
        b.box(u,bottom+turn/2,(z+v)/2,.012,Math.hypot(turn,z-v),.0018,ladder,[Math.atan2(z-v,turn),0,0])
        b.box(u,bottom-stack/2,v,.012,stack,.0018,ladder)
      }
    }
  }
}

// The writing ledge bears on a pair of folded angle brackets. Keep the
// returns against the jamb and bearing faces flush with the underside.
function screen(b:Kit,x:number,index:number){
  const w=1.896,h=.964,y=1.826
  b.box(x,y,0,w,h,.009,glass)
  for(const s of sides){
    b.box(x+s*(w/2+.031),y,0,.062,h+.108,.171,pine)
    b.box(x,y+s*(h/2+.027),0,w,.054,.171,pine)
    b.box(x+s*(w/2-.009),y,.041,.018,h,.073,bronze)
    b.box(x,y+s*(h/2-.008),.041,w-.036,.016,.073,bronze)
    b.box(x+s*.742,1.2105,.083,.032,.135,.006,bronze)
    b.box(x+s*.742,1.28125,.155,.032,.0065,.15,bronze)
  }
  b.box(x,1.306,.16525,w+.155,.043,.1595,{...pine,bevel:.003,contact:56})
  b.box(x,1.303,.25225,w+.162,.035,.0145,{...bronzeRail,bevel:.005})
  shade(b,x,index)
}

function column(b:Kit,x:number,z:number){
  // Stop plaster at the perimeter angle under the T grid, 6 mm below
  // the ceiling. The cut tile sits on its 27 mm horizontal leg.
  b.box(x,1.619,z,.47,2.998,.47,ochre)
  b.block(x,1.575,z,.47,3.15,.47,'desk:column')
  b.box(x,.056,z,.494,.112,.494,cove)
  b.box(x,.116,z,.501,.008,.501,bronze)
  b.box(x,3.134,z,.524,.02,.524,putty)
  b.box(x,3.121,z,.476,.006,.476,bronze)
  // Rolled guards have two folded edges and countersunk screws.
  // Four different worn corners face the two approaches from the door.
  for(let i=0;i<4;i++){
    const angle=i*pi/2
    b.group(x,0,z,angle,k=>{
      for(const s of sides){
        k.box(s*.216,.563,.237,.038,.886,.004,bronze)
        if(s===1)k.box(.237,.563,.237,.004,.886,.004,bronze)
        for(const y of [.186,.936]){
          k.cyl(s*.213,y,.23965,.0049,.0013,nickel,8,[pi/2,0,0])
          k.box(s*.213,y,.24044,.0073,.0012,.0003,recess,[0,0,.34*y+i*.78])
        }
        if((s===1)===(x> -12)&&(i===(z<1?0:2))){
          for(let j=0;j<6;j++){
            const y=.814+.009*Math.sin(4*j+x)
            k.box(s*(.226+.005*Math.cos(j)),y,.2394,.021-.0023*j,.0011,.0008,
              j%2?nickel:reveal,[0,0,.085*Math.cos(x+j)])
          }
        }
      }
    })
  }
  b.group(x,0,z,z<1?0:pi,k=>socket(k,0,.383,.235))
}

function suspendedSign(b:Kit,x:number,z:number,txt:string,tag:string){
  // Linen sits on a main runner. The typing sign falls between two, so a
  // short channel carries it between the adjacent 48-inch cross tees.
  const bridge=txt==='TYPING POOL',bearing=bridge?3.1316:3.144
  b.group(x,0,z,-pi/2,k=>{
    if(bridge)k.box(0,3.138,0,1.234,.0128,.023,putty)
    k.box(0,2.62,0,1.188,.239,.063,reveal)
    k.block(0,2.62,0,1.214,.259,.101,'hall:directory')
    for(const s of sides){
      const u=s*.476
      k.box(u,bearing-.007,0,.052,.014,.038,bronze)
      k.cyl(u,bearing-.021,0,.0105,.014,bright,6)
      k.rod(u,2.7725,0,u,bearing-.028,0,.0045,nickel,6)
      k.cyl(u,2.7665,0,.0095,.012,nickel,6)
      k.box(u,2.755,0,.046,.011,.055,bronze)
      // Framed double-faced directory, top and bottom close over the ends.
      k.box(s*.6005,2.62,0,.013,.239,.101,bronze)
      k.box(0,2.62+s*.1245,0,1.214,.01,.101,bronze)
      k.group(0,0,s*.0315,s===1?0:pi,p=>plate(p,0,2.62,0,1.187,.235,txt,'',s===1?tag:tag==='←'?'→':'←'))
    }
  })
}

// Modular tackable panels. A press-fit steel spine joins adjacent frames;
// the dark rebate under the oak is continuous through a T junction. Use
// the same section on the narrower returns, with an enamel top inboard.
function panels(k:Kit,len:number,n:number,run:number,back=false){
  const section=len/n,d=back?.136:.16,top=back?1.12:1.112
  const y=(.159+top-.013)/2,h=top-.013-.159
  for(let i=0;i<n;i++){
    const faded=!back&&((run===1&&i===2)||(run===4&&i===1))
    k.box((i+.5)*section-len/2,y,0,section-.028,h,d,faded?patch:linen)
  }
  for(let i=0;i<=n;i++){
    const end=i===0||i===n
    const x=-len/2+i*section+(i===0?.007:i===n?-.007:0)
    k.box(x,y,0,end?.014:.028,h,d+.012,frame)
    if(!end)k.box(x,y,0,.007,h,d+.015,bronze)
  }
  k.box(0,.066,0,len,.132,d+.019,cove)
  k.box(0,.143,0,len,.022,d+.022,frame)
  k.box(0,.1565,0,len,.005,d+.002,recess)
  k.box(0,top-.0065,0,len,.013,d+.012,dark)
}

// At each open end a folded corner guard closes the toe and both jambs.
// Stop the protective bumper against a separate ferrule at chair height.
function endPost(k:Kit,len:number,top:number,side:number){
  const H=top-.038,x=side*len/2
  k.box(x-side*.017,(H+.159)/2,0,.034,H-.159,.186,frame)
  k.box(x-side*.017,.0795,0,.034,.159,.187,cove)
  k.box(x+side*.001,top/2,0,.002,top-.004,.186,bronze)
  k.box(x+side*.0027,(H+.159)/2,0,.0014,H-.159,.138,frame)
  k.box(x-side*.005,.876,.106,.014,.101,.037,nickel)
  for(const y of [.224,H-.066])
    k.rod(x+side*.0034,y,0,x+side*.005,y,0,.0055,nickel,7)
}

// The night sorting recess has two recessed marker lamps. Build both
// faces from the INSIDE of the return. Circuit 7 is unswitched, so the
// active lenses follow the same reveal as the two jamb strips.
function sortingBumpers(b:Kit,start:number,span:number){
  const wall=(s:number)=>start+(s<0?.068:span-.068)
  const lens=trim('plastic',0x53352a,.43)
  for(const s of sides)b.group(wall(s),0,-1.62,-s*pi/2,k=>{
    k.box(0,.413,.01,3.066,.826,.02,rail)
    k.box(0,.835,.0125,3.066,.018,.025,nickel)
    // Cover the step where the transverse panel lands half a stud
    // behind the edge of the cashier front. No strip of paper in the hem.
    k.box(s*1.541,.061,-.018,.016,.122,.092,cove)
    k.box(s*1.541,1.367,-.019,.016,2.49,.09,frame)
    k.box(0,.061,.024,3.066,.122,.008,cove)
    k.box(0,.474,.022,.013,.704,.004,bronze)
    for(const t of sides)k.box(t*1.522,.474,.024,.022,.704,.008,bronze)
    const u=1.30*s
    k.box(u,.232,.0245,.224,.099,.009,{...reveal,bevel:.004})
    k.box(u,.232,.0305,.174,.052,.003,lens)
    for(const t of sides){
      k.box(u,.232+t*.023,.039,.174,.006,.02,bronze)
      k.box(u+t*.084,.232,.039,.006,.04,.02,bronze)
      k.rod(u+t*.10,.232,.029,u+t*.10,.232,.031,.004,nickel,7)
    }
  })
  // Amber has more green than the red jamb signal. Let the smoked lens
  // attenuate its luminance below the doorway, including in the DV view.
  b.motion({key:'ghosthall',show:true},m=>{
    for(const s of sides)m.box(wall(s)-s*.033,.232,-.32,.002,.029,.154,
      {mat:'led',color:0xe16635,circuit:7,emit:.8125,shadow:false,density:0})
  })
}

// Same six bays and three open fronts as rooms.js. The north row screens
// standing visitors. The south return is deliberately only 1.15 m high.
function bays(b:Kit){
  const span=26/6, first=-5.5
  for(const s of sides){
    const north=s<0, z=north?0:2.4, top=north?2.6145:1.15
    for(let i=0;i<=6;i++){
      const start=first+span*i
      const bayZ=z+s*1.78
      if(north){
        b.box(start,(top-.03)/2,bayZ,.136,top-.03,3.40,ochre)
        b.box(start,.064,bayZ,.151,.128,3.40,cove)
      }else b.group(start,0,bayZ,-pi/2,k=>panels(k,3.4,3,i,true))
      // The cross member butts the back of the front cap rather than
      // occupying its last 11.5 mm. A wall shoe takes the far end.
      b.box(start,top-.015,bayZ+s*.00575,.151,.03,3.3885,frame)
      if(!north)b.box(start,.575,z+3.49,.157,1.15,.02,bronze)
      b.block(start,top/2,bayZ,.136,top,3.40,'hall:return')
      if(i===6)continue
      if(north&&i===4){
        sortingBumpers(b,start,span)
        continue
      }
      const turn=(north&&i===2)||(!north&&i===3)
      const len=turn?span*.34:span
      const center=start+len/2
      b.block(center,top/2,z,len,.02+top,.16,'hall:front')
      b.group(center,0,z,north?0:pi,k=>{
        const H=top-.038
        if(north&&!turn){
          const wx=.55, y=1.826, W=2.02, H2=1.072
          const lo=wx-W/2, hi=wx+W/2
          for(const t of sides){
            const w=t<0?len/2+lo:len/2-hi
            k.box(t*(len-w)/2,H/2,0,w,H,.16,ochre)
          }
          k.box(wx,(y-H2/2)/2,0,W,y-H2/2,.16,ochre)
          k.box(wx,(H+y+H2/2)/2,0,W,H-y-H2/2,.16,ochre)
          screen(k,wx,i)
          if(i===0||i===3)pinboard(k,-1.24)
        }else if(north)k.box(0,H/2,0,len,H,.16,ochre)
        else panels(k,len,turn?1:3,i)
        k.box(0,top-.019,0,len,.038,.183,north?frame:{...pine,bevel:.005,density:11})
        k.box(0,.876,north?.095:.098,len,.10,north?.03:.024,{...rail,shadow:true,bevel:.005})
        k.box(0,.881,.1155,len,.046,.011,{...bronzeRail,bevel:.003})
        if(north){
          k.box(0,.073,0,len,.146,.182,cove)
          k.box(0,.151,.085,len,.01,.021,frame)
          const n=turn?1:3
          for(let j=0;j<=n;j++){
            const x=-len/2+.017+j*(len-.034)/n
            k.box(x,.491,.085,.023,.67,.01,frame)
            if(turn)k.box(x,(H+.926)/2,.085,.023,H-.926,.01,frame)
          }
        }else if(!turn)socket(k,-1.69,.32,.08)
        if(turn)endPost(k,len,top,-s)
        // The neighboring full-length panel also presents an open end.
        if(north?(i===3||i===5):i===4)endPost(k,len,top,s)
        if(north&&i===3)endPost(k,len,top,1)
      })
    }
    // The westernmost cross-wall meets the entrance frame. The remaining
    // 32 mm on the east side carry the covered cable chase.
    b.box(20.584,(top-.031)/2,z+s*1.79,.032,top-.031,3.42,dark)
  }
  suspendedSign(b,4.455,1.2,'LINEN STORES','←')
  suspendedSign(b,10.806,1.2,'TYPING POOL','→')
}

function vestibule(b:Kit,x:number){
  const tile=ink('paint',0xaba88f,.69)
  for(const s of sides){
    b.group(x+s*.48,0,1.2+s*2.15,s>0?pi:0,k=>{
      if(x>0){
        gateScreen(k,s>0)
        if(s>0)socket(k,1.764,.312,.098)
        return
      }
      k.box(0,1.09,0,4.83,2.18,.196,tile)
      k.block(0,1.11,0,4.89,2.22,.275,'stair:spandrel')
      k.box(0,2.2,0,4.91,.04,.235,putty)
      for(const edge of sides){
        k.box(edge*2.401,1.09,0,.042,2.18,.208,nickel)
        k.box(0,.093,edge*.105,4.815,.186,.014,cove)
        k.box(0,.83,edge*.112,4.811,.122,.028,reveal)
        k.box(0,.83,edge*.132,4.782,.087,.014,bronzeRail)
      }
      if(s<0)plate(k,0,1.57,.098,1.53,.329,'WEST STAIR','POOL LEVEL','A')
      if(s>0)socket(k,1.764,.312,.098)
    })
  }
}

// The old reinforced-concrete frame runs across the new suspended
// ceiling. Stop the plaster at the wrapped piers, carry the cut mineral
// boards on a metal perimeter angle and leave a shallow expansion joint
// under the escutcheon. All heights include the folded hems.
export function dropBeams(b:Kit){
  function crossing(x:number,start:number,end:number,desk:boolean){
    const z=(start+end)/2,L=end-start,cap=3.118
    const bottom=desk?2.718:2.688, width=desk?.416:.45
    const paint={...ink('paint',desk?0xc6bda2:0xc4beaa,.85),density:18,bevel:.004}
    b.box(x,(bottom+cap)/2,z,width,cap-bottom,L,paint)
    b.block(x,(bottom+cap)/2,z,width,cap-bottom,L,'ceiling:beam')
    const a=start===-3.5?.024:desk?.027:0,h=end===5.9?.024:desk?.027:0
    const run=L-h-a,q=z+(a-h)/2
    b.box(x,cap+.005,q,width-.012,.01,run,reveal)
    b.box(x,cap+.018,q,width+.034,.016,run,putty)
  }
  for(const side of sides){
    const x=-12.3+side*4.78
    crossing(x,-3.5,-1.635,true)
    crossing(x,-1.165,3.565,true)
    crossing(x,4.035,5.9,true)
    crossing(7.5+side*26/6,-3.5,5.9,false)
  }
}

export function office(b:Kit){
  dropBeams(b)
  for(const i of sides)for(const j of sides)column(b,-12.3+i*4.78,1.2+j*2.6)
  bays(b)
  vestibule(b,-24.9); vestibule(b,25.8)
}
