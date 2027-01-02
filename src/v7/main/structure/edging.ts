import {BufferGeometry,Float32BufferAttribute} from 'three'
import type {Kit} from '../../shared/kit'
import {pi,sides,trim,bronzeRail,recess} from './finish'

const cushion=trim('rubber',0x755d47,.682)
const nickel=trim('steel',0x938c7e,.386)
const brass=trim('brass',0xa28655,.357)
const feet=trim('enamel',0x655239,.542)
const oak={mat:'wood',color:0x795234,rough:.441,bevel:.0048,density:11} as const
const rebate=.008

// The rail stops in the cap, not behind the end plate. The square-edged
// channels carry the oak as a replaceable strip. Their faces are 110 mm
// forward of the partition datum on both the high and low screen.
export function chairRail(k:Kit,len:number,north:boolean,ends:number[]){
  const x=ends.reduce((sum,v)=>sum-v*rebate*.5,0),L=len-ends.length*rebate
  k.box(x,.876,north?.095:.098,L,.10,north?.03:.024,{...cushion,shadow:true,bevel:.0041})
  k.box(x,.881,.1155,L,.046,.011,{...bronzeRail,bevel:.0027,density:7})
}

function head(k:Kit,x:number,y:number,z:number,finish=brass,angle=.8){
  k.cyl(x,y,z+.00058,.0048,.0012,finish,9,[pi/2,0,0])
  k.box(x,y,z+.00124,.0065,.00114,.00025,recess,[0,0,angle])
}

// Sheet bends over a 4 mm die at the end of the repair. The rear
// rim and lower fold are darker where the brass is seldom touched.
// Small values are in millimetres relative to the top of the board.
function foldedShoe(k:Kit,end:number){
  const profile=[[-3.5,-39,.36],[-3.5,-37,.69],[-3.5,-31,.71],[-3.5,-15,.78],[-3.5,-4,.74],
    [-3.19,-1.56,.92],[-2.04,.07,1],[-.71,1.04,1],[1.76,1.46,.92],[6,1.5,.82],[17,1.5,.74],
    [34,1.48,.69],[40,1.47,.59],[41,1.11,.86],[41,-.06,.53],[41,-39,.27]]
  const across=[[-93,.66],[-91.7,.96],[-81,1],[-44,.93],[-26,.81],[24,.78],[63,.92],[91.7,.85],[93,.56]]
  const p:number[]=[],c:number[]=[],ix:number[]=[],n=across.length
  function point(x:number,y:number,z:number,light:number){
    p.push(.001*x,.001*y,.001*z)
    c.push(light,light*.95+.039,light*.94+.044)
  }
  for(const [x,y,v] of profile.slice(0,-1)){
    const row=p.length/3
    for(const [z,h] of across){
      const a=p.length/3
      point(x,y,z,v*h)
      if(row&&a>row)ix.push(a-n-1,a-n,a-1,a-1,a-n,a)
    }
  }
  // Both cheeks are folded into the end, with a closed lower hem.
  for(const s of sides){
    const base=p.length/3
    point(19,-15,93*s,.78)
    for(const [x,y,v] of profile)point(x,y,93*s,v*.84)
    for(let i=0;i<profile.length;i++){
      const a=base+1+i,b=base+1+(i+1)%profile.length
      if(s>0)ix.push(base,b,a)
      else ix.push(base,a,b)
    }
  }
  // Return the lower edge underneath the board. Passers crouching
  // under the rail can see this hem from inside the typing approach.
  const hem=p.length/3
  for(const [x,y] of [[-3.5,-39],[41,-39],[41,-37.8]]){
    for(const s of sides)point(x,y,s*93,.35)
  }
  ix.push(hem,hem+2,hem+1,hem+1,hem+2,hem+3,hem+2,hem+4,hem+3,hem+3,hem+4,hem+5)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setAttribute('color',new Float32BufferAttribute(c,3))
  g.setIndex(ix)
  g.computeVertexNormals()
  k.mesh(g,end,1.15,0,brass)
}

// The typing-room turn has a short end replacement cut back to good
// timber. The old and new grains stop at a dark adhesive line. Both
// pieces are screwed down to the steel spine below the timber.
export function woodCap(k:Kit,len:number,i:number){
  if(i!==3){
    k.box(0,1.131,0,len,.038,.183,i===0?{...oak,color:0x714828}:i===4?{...oak,color:0x865d3c}:oak)
    return
  }
  const end=-len*.5,patch=.263,kerf=.0013
  k.box((patch+kerf)*.5,1.131,0,len-patch-kerf,.038,.183,{...oak,bevel:.0025})
  k.box(end+patch+kerf*.5,1.1306,0,kerf,.0372,.182,trim('wood',0x3f2e21,.813))
  k.box(end+patch*.5,1.131,0,patch,.038,.183,{...oak,color:0x8d5736,bevel:.003,density:24})
  for(const u of [.226,.303]){
    // A pair of flush-grain plugs seals the recessed screw heads.
    for(const s of sides){
      k.cyl(end+u,1.14964,.051*s,.0061,.001,recess,12)
      k.cyl(end+u,1.14958,.051*s,.0058,.00132,
        trim('wood',u<patch?0x774825:0x64472e,.404),12)
    }
  }
  foldedShoe(k,end)
  for(const side of sides){
    k.group(end+.019,1.15147,.052*side,0,b=>{
      b.cyl(0,.00003,0,.0056,.00023,feet,10)
      b.cyl(0,.00019,0,.0048,.00037,brass,11)
      b.box(0,.00042,0,.0067,.0002,.001,recess,side*.741)
    })
  }
}

// Folded, enamelled shoes at the linen and typing entrances. The
// rubber base is recessed by a different amount on each screen. Bridge
// that small return with a separate fold so the shoe never floats.
function toe(k:Kit,x:number,d:number,north:boolean){
  const seat=north?.091:.0895,len=north?.144:.188
  const metal=north?{...feet,color:0x545044}:feet
  const mid=x-d*(len+.034)*.5
  k.box(x+d*.0027,.072,0,.00145,.114,.19,metal)
  for(const s of sides){
    k.box(x-d*.016,.072,s*.09421,.036,.114,.00154,metal)
    k.box(x-d*.03471,.072,s*(.095+seat)*.5,.00142,.114,.095-seat,metal)
  }
  k.box(mid-d*.00071,.072,seat+.00072,len-.03542,.114,.00151,metal)
  k.box(mid-d*.00071,.1267,seat+.002,len-.03542,.0047,.00111,nickel)
  // Scuffs follow this return in occupation/hall.ts.
  head(k,x-d*(len-.021),.093,seat+.00148,nickel,north?.4:-.55)
  k.group(x+d*.00342,0,0,d*pi/2,b=>head(b,d*.053,.094,0,nickel,d*.9))
}

export function endFitting(k:Kit,len:number,d:number,impact:boolean,north:boolean){
  const x=d*len*.5,metal=impact?brass:nickel,L=impact?.044:.026
  k.box(x-d*.003,.876,.106,.01,.101,.036,{...metal,bevel:.0025})
  k.box(x-d*(.008+L*.5),.881,.12213,L,.05,.00232,{...metal,bevel:.0006})
  for(const s of sides){
    k.box(x-d*(.008+L*.5),.881+s*.024,.1155,L,.0021,.0113,metal)
  }
  head(k,x-d*(.008+.53*L),.881,.12327,impact?nickel:metal,d*.75+.23)
  if(impact)toe(k,x,d,north)
}
