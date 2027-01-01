import { type Joinery, type V, k, cross, sub, unit, plus, scale, TAU } from '../../../galleria/kit.ts'
import { both, cable } from '../concourse/hardware.ts'

// Elliptical sections, in metres. A little longitudinal twist stops the
// heavy fabric from reading as a solid cylinder, even in backlight.
type Row=[y:number, xRadius:number, zRadius:number, forward?:number, crease?:number, offsetX?:number, slope?:number]
export function skin(g:Joinery, rows:Row[], colour:number, finish:number, slices=20, folds=0) {
  const points=rows.map(([y,w,d,z=0,p=0,x=0,slope=0])=>Array.from({length:slices},(_,i):V=>{
    const a=i*TAU/slices
    const b=a*folds+.29*Math.sin(y*4.2)+.18*Math.sin(a*3.56)
    const wrinkle=folds?p*(.64*Math.sin(b)+.29*Math.sin(b*2.01)+.31*Math.cos(5*a-y)):0
    return [x+(w+wrinkle)*Math.sin(a),y+slope*Math.sin(a),z+(d+wrinkle)*Math.cos(a)]
  }))
  stitch(g,points,colour,finish)
  return points
}

// An unbroken surface across all rows, including bends and cuff bindings.
// Retain the same vertex normals on both sides of a change of cloth.
export function stitch(g:Joinery,points:V[][],colour:number,finish:number,
    detail?:(row:number,slice:number)=>[number,number]|undefined) {
  const slices=points[0].length
  const normals=points.map((ring,j)=>ring.map((_,i)=>unit(cross(
    sub(ring[(i+1)%slices],ring[(i+slices-1)%slices]),
    sub(points[Math.min(points.length-1,j+1)][i],points[Math.max(j-1,0)][i])
  ))))
  for(let j=1;j<points.length;j++)for(let i=0;i<slices;i++){
    const next=(i+1)%slices
    const [a,b]=[points[j-1],points[j]], [c,d]=[normals[j-1],normals[j]]
    const cloth=detail?.(j-1,i)
    g.panel(a[i],a[next],b[next],b[i],cloth?.[0]??colour,cloth?.[1]??finish,[c[i],c[next],d[next],d[i]])
  }
}

// A shallow gouge cut beside a wider crest on the decorated face. The
// rear of each lock stays flat enough to bed into the paper beneath it.
const flute=[
  [0,.86],[.25,1],[.72,.76],[1,.11],[.75,-.67],[0,-.96],
  [-.8,-.57],[-1,.1],[-.74,.79],[-.48,.89],[-.27,.61]
]
const round=Array.from({length:8},(_,i)=>[Math.sin(i*TAU/8),Math.cos(i*TAU/8)])
type Section=[x:number,y:number,z:number,width:number,depth:number]
export function carving(g:Joinery,rows:Section[],col:number,m:number=k.vinyl,up?:V){
  const points=rows.map(([x,y,z]):V=>[x,y,z])
  const profile=up?round:flute
  const rings=points.map((p,j)=>{
    const axis=unit(sub(points[Math.min(rows.length-1,j+1)],points[Math.max(0,j-1)]))
    const side=unit(cross(axis,up??[0,0,1])),front=cross(side,axis)
    return profile.map(([a,b])=>plus(p,plus(scale(side,rows[j][3]*a),scale(front,rows[j][4]*b))))
  })
  stitch(g,rings,col,m,up?undefined:(_,i)=>i===9?[0x202829,m]:undefined)
}

export function oval(g:Joinery,at:V,x:number,y:number,z:number,colour:number,m:number,n=12){
  const rows:Row[]=[]
  for(let i=0;i<=n/2;i++){
    const a=(i*2/n-.5)*Math.PI,w=Math.max(.0008,Math.cos(a))
    rows.push([at[1]+Math.sin(a)*y,x*w,z*w])
  }
  g.place(at[0],0,at[2],0,()=>skin(g,rows,colour,m,n))
}

const resin=0xc9ac83,raw=0xae7d5d,black=0x181715, salt=0x82715a
// A moulded processional mask. Recessed black glass pan eyes, the ridged
// seam at the ear and the joins behind the chin remain visible up close.
export function mask(g:Joinery,beard:boolean) {
  const pigment=beard?resin:0xded6bc
  const hair=beard?0x2d3b3a:0x2c2720
  oval(g,[0,.016,-.096],beard?.402:.338,.439,.348,hair,k.vinyl,beard?16:24)
  const contours:Row[]=[
    [-.334,.003,.003,.147],[-.317,.121,.09,.167],[-.271,.18,.153,.148],[-.157,.266,.223,.104],
    [-.063,.316,.252,.079],[.006,.323,.243,.073],[.074,.329,.234,.069],[.118,.337,.274,.058],
    [.199,.322,.269,.037],[.297,.262,.218,.018],[.366,.124,.132,.006],[.381,.002,.002,0]
  ]
  skin(g,contours,pigment,k.face,40)
  for(const s of both){
    oval(g,[.321*s,-.018,.046],.047,.084,.062,raw,k.resin)
    oval(g,[.351*s,-.022,.086],.016,.047,.018,salt,k.rubber)
    g.rod([.311*s,-.077,.09],[.361*s,-.077,.09],.016,0xa68555,k.brass,8,.017,true)
    if(!beard){
      g.place(s*.131,.053+s*.003,.282,s*.37,()=>{
        // Charred cloth behind an open eye slit. No specular pupils.
        oval(g,[0,.003,-.008],.104,.062,.022,0x524637,k.twill,20)
        oval(g,[0,0,.006],.093,.047,.026,0x080807,k.twill,20)
        const lower:V[]=[],upper:V[]=[]
        for(let j=0;j<=12;j++){
          const x=(j-6)/6, outer=Math.sqrt(1-x*x)
          lower.push([.096*x,-.039*outer+.004*x*s,.01-.013*x*x])
          upper.push([.097*x,.042*outer+.004*x*s,.023-.016*x*x])
        }
        cable(g,lower,.008,0xa4957f,k.face,7)
        cable(g,upper,.01,pigment,k.face,7)
      })
      // Bolt holes in the chin, with the threaded strap tucked into
      // the join behind the porcelain. The left fastening is missing.
      for(let i=0;i<3;i++){
        const z=.229-i*.009
        g.rod([s*.211,-.114-.033*i,z-.02],[s*.211,-.114-.033*i,z+.017],.008,black,k.vinyl,8,.011,true)
      }
      continue
    }
    // Set the glass in its own soldered socket. A tiny chip in each
    // eye catches the same room probe as the enamel on the brow.
    g.place(s*.132,.047,.281,s*.364,()=>{
      oval(g,[0,0,-.012],.109,.089,.026,0x6f513a,k.rubber,16)
      oval(g,[0,.003,.002],.091,.071,.035,black,k.rubber,16)
      oval(g,[-.012,.002,.022],.059,.061,.032,0x101612,k.enamel,16)
      oval(g,[-.029,.023,.05],.006,.008,.005,0xd8d0b9,k.glaze,8)
      const rim:V[]=[]
      for(let j=0;j<=8;j++){
        const x=j/4-1
        rim.push([x*.103,.003-.061*Math.sqrt(1-x*x)+s*x*.01,.01-.026*x*x])
      }
      cable(g,rim,.0115,pigment,k.resin,6)
      carving(g,[[-.106*s,.082,.012,.006,.007],[-.083*s,.102,.022,.032,.025],
        [-.033*s,.126,.027,.032,.023],[.018*s,.135,.026,.027,.022],
        [.073*s,.131,.019,.023,.017],[.108*s,.114,.004,.014,.012],[.126*s,.092,-.005,.001,.001]],hair)
    })
  }
  skin(g,[[-.123,.021,.018,.311],[-.107,.061,.069,.325],[-.072,.056,.077,.345],
    [.011,.037,.05,.314],[.128,.023,.027,.314]],beard?0xc5956c:pigment,k.face,18)
  for(const s of both)oval(g,[s*.044,-.103,.356],.014,.007,.015,beard?0x65422c:0x846e55,k.twill,10)
  const lip:V[]=[], mouth:V[]=[]
  for(let j=-6;j<=6;j++){
    const x=j/6
    if(beard) {
      lip.push([.119*x,-.217-.004*x*x,.321-.029*x*x])
      mouth.push([.117*x,-.189-.018*x*x,.331-.028*x*x])
    }else{
      lip.push([.101*x,-.209+.008*x,.309-.024*x*x])
      mouth.push([.098*x,-.192+.005*x+.002*Math.sin(x*5),.318-.019*x*x])
    }
  }
  cable(g,lip,beard?.025:.009,beard?0x84412b:0xc4b7a0,k.face)
  cable(g,mouth,beard?.014:.006,beard?0x46382f:0x211e1a,k.twill)
  if(!beard) {
    oval(g,[.007,-.192,.313],.088,.008,.009,0x221e18,k.twill,18)
    // Inventory tag, straps and seam along the back of the smaller head.
    g.box(0,-.06,-.434,.196,.132,.017,0x887559,k.brass)
    g.box(0,-.066,-.445,.142,.067,.009,0x33322d,k.rubber)
    for(const t of both){
      g.rod([t*.31,.107,.034],[t*.351,.107,.034],.026,0x756d53,k.steel,8,.024,true)
      cable(g,[[t*.32,.093,.032],[t*.348,.083,-.084],[t*.329,.078,-.24],
        [t*.233,.045,-.346],[t*.052,.003,-.431]],.029,0x302b20,k.vinyl,8)
    }
    return
  }
  // The paper overlaps like shingles at the temple, widening under the
  // ears, then turning in different directions as it meets the collar.
  g.place(0,0,0,Math.PI,()=>{
    // Approaching from the freight door, the crown and nape are the
    // most visible part of the cast. Comb the locks over the rear join.
    for(let j=-2;j<=2;j++){
      const x=.142*j,q=x*x,turn=j%2?.029:-.016
      carving(g,[
        [x*.135,.428,.178,.034,.027],[x*.426,.362,.312-.49*q,.065,.041],
        [x*.787+.012,.225,.402-.673*q,.097,.05],[x+.02,.036,.437-.825*q,.102,.057],
        [x*1.05+turn,-.126,.423-.862*q,.103,.058],[x*1.022,-.247,.372-.717*q,.095,.069],
        [x*.962-.014,-.357,.332-.51*q,.078,.062],[x*.878+turn,-.452+.4*q,.281-.56*q,.045,.041],
        [x*.808+turn,-.512+.55*q,.24-.38*q,.003,.003]
      ],j%2?0x303e3d:0x263634)
    }
  })
  for(const t of both){
    for(let j=0;j<4;j++){
      const x=.268+j*.033, z=.169-j*.094
      const turn=j%2===0?1:-1, hem=-.635+.043*j+.023*turn*t
      carving(g,[
        [t*(x-.075),.292,z-.123,.035,.039],[t*(x-.011),.149,z-.043,.068,.063],
        [t*(x+.035),-.014,z,.068,.078],[t*(x+.037),-.131,z+.019,.057,.066],
        [t*(x+.028),-.229,z+.026,.073,.074],[t*(x+.052),-.316,z+.039,.085,.084],
        [t*(x+.096),hem+.097,z+.078,.062,.081],[t*(x+.082+.035*turn),hem+.023,z+.092,.034,.054],
        [t*(x+.049+.061*turn),hem-.03,z+.08,.003,.003]
      ],j%2===1?0x303d3b:0x253432)
    }
    carving(g,[
      [-.008*t,-.124,.351,.021,.026],[t*.046,-.136,.365,.037,.038],
      [t*.109,-.142,.355,.041,.043],[t*.182,-.171,.322,.048,.046],
      [t*.246,-.192,.295,.042,.037],[t*.298,-.177,.275,.031,.031],
      [t*.321,-.132,.264,.021,.021],[t*.312,-.099,.259,.011,.013],
      [t*.294,-.081,.259,.002,.002]
    ],hair)
  }
}
