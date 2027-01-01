import { type Joinery, PI, k, random } from '../../../galleria/kit.ts'
import { cable } from '../concourse/hardware.ts'
import { art, belt, black, brass, bronze, buff, chalk, garnet, grey, label, sea, sides, steel, walnut, type Fit } from './millwork.ts'

// Timber backing, mitred moulding and brass slip around an inset print.
// The local origin sits on the finished wall rather than the structural axis.
function framed(g:Joinery, key:string, w:number,h:number,px:number,py:number,colour=walnut) {
  g.box(0,0,.017,w+.092,h+.092,.034,colour,k.wood,61)
  g.front(0,0,.035,w+.028,h+.028,brass,k.brass)
  art(g,key,0,0,.036,w,h,px,py)
  for (const s of sides) {
    g.box(s*(w*.5+.03),0,.039,.032,h+.092,.018,colour,k.wood,61)
    g.box(0,s*(h*.5+.03),.039,w+.028,.032,.018,colour,k.wood,61)
  }
}

// Power drops inside the cash wrap rather than trailing through the aisle.
// Both clerks face south, so the back of each machine faces the customer.
function tillFlex(g:Joinery,x:number,y:number,z:number) {
  g.place(x,y,z,0,()=>{
    g.rod([.278,.001,.028],[.278,.008,.028],.023,grey,k.steel,10,.022,true)
    g.box(.219,.121,.096,.028,.026,.033,black,k.rubber)
    cable(g,[[.228,.121,.096],[.255,.122,.098],[.284,.115,.106],[.305,.096,.124],
      [.309,.069,.143],[.303,.038,.148],[.285,.02,.129],[.275,.014,.083],[.278,.008,.028]],.004,black,k.rubber,5)
  })
}

export function optician(f:Fit) {
  const {g,room}=f
  tillFlex(g,2.438,1.046,-2.42)
  const back=-room.d/2+.1
  g.place(.584,1.796,back,0,()=>framed(g,'eye',.747,.945,240,304,0x566362))
  // Numbered trays for uncut lens blanks on metal wall standards. Vary
  // the projection of the partly closed drawers, not the spacing of the case.
  g.place(2.488,1.582,back,0,()=>{
    const r=random(385), w=2.14,h=1.237
    // Keep all thirty-five stock codes together to avoid paying for a
    // separate atlas gutter around each two-centimetre typed label.
    const card=g.card('shops:dioptres',238,55)
    const u=(x:number)=>card[0]+x*(card[2]-card[0])/237
    const v=(y:number)=>card[7]+y*(card[1]-card[7])/54
    f.solid('lens-stock',0,.111,w,.222,h*.5,-h*.5)
    for(const s of sides) {
      g.box(s*.887,0,.014,.052,h+.16,.028,steel,k.steel,61)
      g.box(0,s*(h*.5-.016),.115,w,.032,.186,0x527071,k.enamel)
    }
    g.box(0,0,.107,w-.01,h-.059,.159,0x374348,k.enamel,15)
    for(let i=0;i<7;i++)for(let j=0;j<5;j++) {
      const x=(i-3)*.299, y=(j-2)*.23, z=.196+(i===1&&j===2?.016:.004*r())
      g.box(x,y,z-.011,.292,.222,.026,r()<.11?buff:0xb8b69f,k.enamel,61)
      g.front(x,y+.031,z+.003,.112,.045,bronze,k.brass)
      const l=u(i*34+1),a=u(i*34+32),top=v((4-j)*11),b=v((4-j)*11+10)
      g.panel([x-.048,y+.015,z+.004],[x+.048,y+.015,z+.004],
        [x+.048,y+.047,z+.004],[x-.048,y+.047,z+.004],
        r()<.12?0xe5c8a1:0xffffff,k.print,undefined,[l,b,a,b,a,top,l,top])
      g.box(x,y-.032,z+.011,.111,.02,.021,steel,k.stainless,61)
    }
  })
  // Forehead rest, traverse marks, interpupillary-distance scale and
  // paired rubber eyecups on the original benchtop measuring instrument.
  g.place(1.102,1.046,-2.338,0,()=>{
    for (const s of sides) {
      const x=s*.078
      g.rod([x,.303,.155],[x,.303,.19],.058,belt,k.rubber,16,.062)
      g.rod([x,.303,.19],[x,.303,.2],.062,black,k.rubber,16,.058)
      g.rod([x,.303,.2],[x,.303,.201],.058,belt,k.rubber,16,.043)
      g.rod([x,.303,.201],[x,.303,.189],.043,black,k.rubber,16,.039)
      g.rod([s*.115,.374,.097],[s*.115,.434,.147],.008,steel,k.stainless,8)
      g.rod([x,.303,-.135],[x,.303,-.158],.034,grey,k.enamel,12,.044,true)
      g.rod([x,.303,-.158],[x,.303,-.16],.031,0x364f54,k.mirror,14,.031,true)
    }
    g.box(0,.435,.143,.274,.037,.04,0x594b3d,k.rubber)
    g.front(0,.22,.136,.271,.027,grey,k.enamel)
    for(let i=-14;i<=14;i++)g.front(i*.009,.223,.137,.0017,i%5?.009:.016,chalk,k.enamel)
    g.front(.027,.22,.138,.003,.024,garnet,k.enamel)
    g.rod([-.126,.081,-.103],[-.126,.102,-.103],.019,black,k.rubber,9,.016,true)
    g.rod([.14,.029,-.166],[.14,.029,-.198],.009,black,k.rubber,7)
    g.rod([.274,0,-.184],[.274,.008,-.184],.019,grey,k.steel,10,.019,true)
    cable(g,[[.14,.029,-.191],[.144,.024,-.234],[.155,.012,-.268],[.185,.006,-.293],
      [.226,.005,-.294],[.258,.007,-.269],[.272,.014,-.226],[.274,.007,-.184]],.004,grey,k.rubber,6)
  })
}

// Four steel spindles hold 30-inch rolls. The free end of the printed
// paper reappears on the counter under the tape cutter.
export function wrapping(f:Fit) {
  const {g,room}=f
  tillFlex(g,-2.59,1,-1.76)
  g.place(-room.w/2+.1,0,-1.524,PI/2,()=>{
    f.solid('wrapping',0,.096,1.182,.192,2.301,.8)
    g.box(0,1.55,.022,1.182,1.502,.044,0x714931,k.wood,61)
    for (const s of sides) g.box(s*.44,1.55,.065,.054,1.437,.043,bronze,k.steel,61)
    const paper=[0x9a6049,0xa69352,0x355855,0xe0c693]
    for (let i=0;i<4;i++) {
      const y=1.179+i*.321, r=[.065,.038,.059,.048][i]
      for (const s of sides) g.box(s*.442,y,.113,.036,.066,.117,brass,k.brass,61)
      g.rod([-.481,y,.124],[.481,y,.124],.015,steel,k.steel,8,.015,true)
      g.rod([-.381,y,.124],[.381,y,.124],r,paper[i],k.cloth,16,r,true)
      const z=.124+r
      g.front(0,y-.112,z,.762,.226,paper[i],k.cloth)
      if (i===2) art(g,'wrap',0,y-.112,z+.001,.762,.226,228,76)
      else for (const s of sides) for(const q of [0,1])
        g.front(s*(.33+q*.015),y-.112,z+.001,.006,.226,i%2?garnet:buff,k.cloth)
      g.box(0,y-.19,z+.006,.903,.018,.013,bronze,k.brass)
      for (const s of sides) g.box(s*.441,y-.19,(.086+z)/2,.018,.022,z-.084,grey,k.steel)
    }
    // Slotted pigeonholes with postcard editions of the three large prints.
    g.place(-1.214,0,0,0,()=>{
      f.solid('cards',0,.05,1.128,.1,2.163,.9)
      g.box(0,1.532,.018,1.128,1.264,.036,walnut,k.wood,61)
      for (let i=0;i<4;i++){
        const y=.949+i*.293
        for(let j=0;j<5;j++){
          const x=(j-2)*.212
          if((3*i+j)%7===1)continue
          g.box(x,y+.117,.055,.171,.234,.041,buff,k.cloth,29)
          art(g,'shell'+(j+2*i)%3,x,y+.117,.077,.171,.233,160,220)
        }
        g.box(0,y-.012,.06,1.079,.024,.094,bronze,k.brass)
        g.box(0,y+.041,.103,1.079,.083,.011,0x845b38,k.wood,55)
      }
    })
  })
  g.place(-1.631,1,-1.78,-.083,()=>{
    label(g,'wrap',0,.001,0,.742,.247,228,76)
    g.box(.245,.024,.011,.194,.044,.072,sea,k.enamel,31)
    g.box(.32,.053,.011,.034,.087,.063,sea,k.enamel,15)
    for(const s of sides) g.box(.196,.057,.011+s*.033,.089,.059,.009,sea,k.enamel,15)
    g.rod([.196,.081,-.017],[.196,.081,.039],.04,0xd8c39a,k.laminate,15,.04,true)
    g.rod([.196,.081,-.029],[.196,.081,.05],.015,steel,k.steel,9,.015,true)
    g.box(.321,.099,.011,.014,.013,.058,steel,k.stainless)
    g.panel([.196,.122,.024],[.32,.106,.024],[.32,.106,-.002],[.196,.122,-.002],0xddd3b7,k.laminate)
  })
  // A small run of souvenir prints, mounted to the wall just over the stock.
  for(const s of [-1,0,1]) g.place(-2.227+s*1.164,2.796,-room.d/2+.1,0,
    ()=>framed(g,'shell'+(s+1),.804,1.106,160,220,0x55685c))
}

export function bookstore(f:Fit) {
  const {g,room}=f, back=-room.d/2+.1
  g.place(-4.634,2.504,back,0,()=>{
    framed(g,'harbour',4.176,1.827,512,224)
    // Two hooded picture lamps on small metal outriggers.
    for (const s of sides) {
      const x=s*1.064
      g.box(x,1.084,.024,.121,.114,.048,bronze,k.brass,61)
      g.rod([x,1.084,.041],[x,1.082,.394],.014,brass,k.brass,8)
      g.box(x,1.072,.419,.641,.092,.113,bronze,k.brass)
      g.flat(x-.286,x+.286,.372,.462,1.025,0xffe2b4,k.bulb,true,1.28)
      g.lamp(x,1.002,.395,0xffe2b4,.188,.153,1)
    }
  })
  // Books at the rear are face-out, on narrow wall-mounted ledges.
  g.place(4.521,0,back,0,()=>{
    f.solid('shelf',0,.074,4.22,.148,2.537,.891)
    for(const s of [-1,0,1])g.box(s*1.987,1.703,.018,.054,1.638,.036,bronze,k.steel,61)
    for(let j=0;j<3;j++){
      const y=.926+.541*j
      g.box(0,y-.019,.08,4.22,.038,.122,walnut,k.wood)
      for(const s of [-1,0,1])
        g.rod([s*1.987,y-.097,.019],[s*1.987,y-.037,.122],.011,steel,k.steel,6)
      for(let i=0;i<11;i++){
        const u=(i-5)*.367
        const id=[0,2,1,5,6,3,7,4][(Math.floor((i+j)*.6)+2*j)%8]
        if ((3*i+j)%11===5 || (j===2 && i===8))continue
        if((i+3*j)%6===2){
          // A sample stack turned spine-out on each shelf.
          for(let q=0;q<3+((i+j)%3);q++){
            const x=u+.009*Math.sin(6*i+q*1.5),h=y+q*.049
            g.box(x,h+.0245,.083,.275,.049,.075,0xd9caac,k.cloth,28)
            g.flat(x-.141,x+.141,.044,.122,h+.049,0x715136,k.cloth)
            const uv=g.card('shops:spine'+id,32,176)
            g.panel([x-.141,h,.122],[x+.141,h,.122],
              [x+.141,h+.049,.122],[x-.141,h+.049,.122],
              0xffffff,k.print,undefined,[uv[0],uv[7],uv[0],uv[1],uv[2],uv[1],uv[2],uv[7]])
          }
          continue
        }
        const width=[.243,.216,.27,.246,.267,.294,.237,.266][id]
        const height=width*1.361
        g.box(u,y+height/2,.07,width,height,.075,0x845a3a,k.cloth,28)
        art(g,'cover'+id,u,y+height/2,.109,width,height,144,196)
      }
      g.box(0,y+.008,.137,4.219,.054,.013,bronze,k.brass)
    }
  })
}
