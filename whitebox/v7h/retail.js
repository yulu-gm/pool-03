// Tideline, level M1. Local survey in metres from the NW corner of the old
// plate. Keep the fountain, basement stairs and the two upper landings fixed.
const rooms=[
  ['phone','西门电话',0,11.9,13.3,28],
  ['foam','喷泉大厅',13.3,11.9,35,28],
  ['store','白浪百货',48.3,11.9,15.4,28],
  ['east','东天井展厅',63.7,11.9,18.2,28],
  ['phoneLink','职员侧廊',8.8,2,4.5,9.9],
  ['courtLink','展厅补货廊',63.7,2,4.5,9.9],
  ['prom','中庭内街',13.3,8,50.4,3.9],
  ['lab','冲印店',13.3,0,8,8],
  ['optics','眼镜店',21.3,0,8,8],
  ['gifts','礼品店',29.3,0,9,8],
  ['disc','唱片行',38.3,0,10,8],
  ['westCut','钟表西巷',48.3,-3,3.7,11],
  ['watch','钟表行',52,-3,7.3,11],
  ['eastCut','钟表东巷',59.3,-3,4.4,11],
  ['alley','送货后巷',13.3,-3,35,3],
  ['northWalk','北街',13.3,-8,50.4,5],
  ['arcade','游艺厅',13.3,-17.1,16.8,9.1],
  ['books','滨海书店',30.1,-17.1,15.2,9.1],
  ['electro','家电行',45.3,-17.1,18.4,9.1],
  ['stockRun','库房通廊',13.3,-20.1,50.4,3]
].map(([key,name,...dim])=>[key,name,...dim.map(v=>v/7)])
const edges=[['phone','foam'],['foam','store'],['store','east']]
const gates={}
function link(a,b,x,z,w){
  edges.push([a,b])
  gates[a+b]=[x-40.95,z-19.95,w]
}
link('phone','phoneLink',10.15,11.9,1.99)
link('phoneLink','lab',13.3,3.85,1.84)
link('east','courtLink',65.6,11.9,2.11)
link('courtLink','eastCut',63.7,4.65,2.25)
link('foam','prom',30.8,11.9,2.4)
link('prom','store',56,11.9,3.2)
// Three public frontages open out onto two different streets. The other
// four have a small offset staff door in the return wall.
for(const [id,x,w,back] of [
  ['lab',17.3,2.66,17.3],['optics',25.3,2.6,23.2],
  ['gifts',33.8,3.65,36.6],['disc',43.3,3.6,43.3]
]){
  link('prom',id,x,8,w)
  link(id,'alley',back,0,1.94)
}
link('alley','westCut',48.3,-1.5,2.22)
link('alley','northWalk',15.35,-3,2.45)
for(const [id,x,w] of [['westCut',50.15,3.22],['watch',55.65,2.75],['eastCut',61.5,3.9]]){
  link('prom',id,x,8,w)
  link(id,'northWalk',x,-3,id==='watch'?2.03:w)
}
for(const [id,x,back] of [['arcade',21.7,17.1],['books',37.7,37.7],['electro',54.5,60.1]]){
  link('northWalk',id,x,-8,4.05)
  link(id,'stockRun',back,-17.1,2.22)
}

export const retail={rooms,edges,gates,decorate}
function decorate(r,b){
  if(['phone','foam','store','east'].includes(r.id))return false
  const {box,cyl,rod}=b,X=r.w*.5,Z=r.d*.5,side=[-1,1]
  const pale='chalk',milk='white',slate='steel',cool='glass',deep='dark',stone='stone'
  const oak=0xcfb798,teal=0x477873,blue=0x82a3b6,ochre=0xd69455
  // Intervals and colours are specific to trading units. The wall generator
  // leaves a gap exactly between the fascia's two centre posts.
  function fascia(col,lights){
    const door=r.doors.find(d=>d.s==='S'),w=door.width/2
    box(0,2.86,Z+.164,r.w-.26,.69,.086,col)
    box(0,2.509,Z+.235,r.w-.26,.049,.225,slate)
    box(0,3.222,Z+.235,r.w-.26,.049,.225,milk)
    for(let i=0;i<lights;i++){
      box((i-(lights-1)/2)*.28,2.856,Z+.223,.183,i===0?.326:.231,.03,pale)
    }
    for(const s of side){
      const width=X-w-.28,mid=s*(X+w-.14)/2
      box(mid,.233,Z+.155,width,.459,.107,slate)
      box(mid,1.454,Z+.143,width,1.96,.067,cool)
      for(const height of [.496,2.09,2.414])box(mid,height,Z+.194,width,.044,.065,milk)
      const panels=Math.max(2,Math.round(width/1.45))
      for(let i=0;i<=panels;i++)box(mid-width/2+width*i/panels,1.456,Z+.187,.052,1.977,.066,slate)
      for(let i=0;i<panels;i++){
        const x=mid+width*((i+.5)/panels-.5)
        box(x,.7,Z+.189,width*.56/panels,.29,.022,milk)
        if(i%2===0)box(x,.903,Z+.189,.248,.106,.023,col)
      }
      box(s*(w+.105),1.239,Z+.198,.144,2.478,.115,col)
    }
  }
  function till(x,z,h=1){
    box(x,h+.056,z,.46,.11,.39,slate)
    box(x,h+.271,z-.055,.388,.307,.215,milk)
    box(x,h+.264,z+.063,.305,.201,.023,deep)
    box(x+.034,h+.123,z+.115,.347,.03,.144,pale)
  }
  function stand(x,z,w,d,h=1){
    box(x,.084,z,w-.082,.166,d-.073,slate)
    box(x,h/2+.042,z,w-.034,h-.173,d-.047,stone)
    box(x,h-.054,z,w,.108,d,pale)
  }
  function bays(x,z,width,h,count=4){
    box(x,h/2,z,width,h,.47,stone)
    for(let j=0;j<=count;j++)box(x,.162+j*(h-.203)/count,z+.047,width,.065,.559,milk)
    for(const s of side)box(x+s*(width/2-.038),h/2,z+.114,.075,h,.489,milk)
    box(x,.095,z,width,.191,.484,slate)
  }
  function cartons(x,z,n,base=0){
    for(let i=0;i<n;i++){
      box(x,base+.244+i*.491,z,.76,.485,.531,oak)
      box(x,base+.246+i*.491,z+.267,.05,.484,.011,milk)
      box(x-.15,base+.295+i*.491,z+.273,.182,.126,.015,pale)
    }
  }
  function seats(x,z,w,s){
    box(x,.22,z,w-.32,.42,.58,stone)
    box(x,.447,z,w,.083,.63,oak)
    box(x,.729,z+s*.277,w,.466,.087,oak)
    for(const q of side)box(x+q*(w*.5-.101),.521,z,.071,.26,.652,slate)
  }

  switch(r.id){
    case 'prom':case 'northWalk':{
      for(const s of side)box(0,.015,s*(Z-.527),r.w-.26,.009,.065,oak)
      for(let i=1;i<r.w/2.8;i++)box(-X+i*2.8,.009,0,.015,.007,r.d-.61,stone)
      const north=r.id==='northWalk'
      if(north){
        for(const [x,s] of [[-21.95,-1],[-7.08,-1],[7.02,-1],[20.1,-1]]){
          seats(x,s*1.832,2.81,s)
          for(const j of side){
            box(x+j*1.871,.383,s*1.83,.745,.755,.8,milk)
            box(x+j*1.871,.778,s*1.83,.669,.04,.719,teal)
          }
        }
      }else{
        for(const x of [-19,1,9.58,23.3])seats(x,1.255,2.71,1)
      }
      break
    }
    case 'alley':case 'stockRun':{
      const upper=r.id==='stockRun'
      // Short doglegs around cages interrupt sightlines down the long backs.
      for(const [x,s] of upper?[[-15.43,1],[-6.35,-1],[7.8,1],[14.55,-1]]:[[-10.49,1],[-1.07,-1],[8.98,1]]){
        const pinch=x===-1.07||x===7.8
        const z=s*(pinch ? .17 : .94)
        if(pinch)for(const q of side)cartons(x+q*.465,s*.925,3)
        box(x,.129,z,2.21,.174,.7,slate)
        box(x,1.012,z-s*.28,2.177,1.643,.064,slate)
        for(const q of side){
          box(x+q*1.074,1.02,z,.055,1.658,.69,slate)
          cartons(x+q*.457,z,2+(q>0),.216)
        }
      }
      break
    }
    case 'phoneLink':case 'courtLink':{
      const west=r.id==='phoneLink'
      // Loading dockets and one staggered pallet form an L-turn into the
      // service door, with a sight break right before the public foyer.
      for(let j=0;j<3;j++){
        box(-1.18+j*.98,.52,-4.297,.91,1.031,.68,stone)
        box(-1.18+j*.98,1.793,-4.56,.886,1.324,.071,slate)
        box(-1.18+j*.98,1.793,-4.526,.735,1.185,.032,milk)
      }
      const sideX=west?1.462:1.405
      for(const z of [.18,.799,1.418]){
        cartons(sideX,z,z>.4?3:2)
      }
      for(const y of [.168,.79])box(west?-2.03:2.04,y,0,.096,.172,9.39,slate)
      break
    }
    case 'westCut':case 'eastCut':{
      const s=r.id==='westCut'?1:-1
      for(const z of r.id==='eastCut'?[-2.56,-.048]:[-1.97,1.95]){
        box(-s*(X-.176),1.347,z,.067,1.937,1.123,slate)
        box(-s*(X-.226),1.35,z,.043,1.813,1.029,pale)
        box(-s*(X-.253),1.583,z,.033,.785,.855,z>0?teal:oak)
      }
      for(const h of [.26,.96])box(s*(X-.166),h,0,.105,.071,10.7,slate)
      break
    }
    case 'lab':{
      fascia(teal,5)
      // Dark room on the west, enlarger with a baseboard and negative tray.
      box(-1.34,1.336,-2.55,.138,2.67,2.63,slate)
      box(-2.007,1.336,-1.24,1.47,2.67,.14,slate)
      for(let i=0;i<4;i++)box(-3.692+.27*i,2.22,-1.247,.25,.866,.095,i%2?deep:teal)
      stand(-2.693,-3.218,1.997,.842,.929)
      box(-2.421,1.482,-3.444,.115,1.116,.111,deep)
      box(-2.421,1.835,-3.205,.408,.371,.496,milk)
      cyl(-2.421,1.529,-3.112,.127,.241,deep,12)
      box(-2.421,.963,-3.11,.533,.055,.452,pale)
      stand(-2.405,1.821,2.546,.795)
      till(-1.653,1.777)
      box(-2.921,1.272,1.821,.88,.545,.594,milk)
      box(-2.921,1.277,2.126,.725,.067,.024,deep)
      for(let i=0;i<3;i++){
        const x=1.642+.779*i
        bays(x,-3.5,.775,1.98,5)
        for(let j=0;j<4;j++)box(x, .31+j*.363,-3.247,.597,.167,.078,j%2?oak:milk)
      }
      break
    }
    case 'optics':{
      fascia(blue,4)
      stand(1.86,-2.42,2.64,.94,1.046)
      till(2.438,-2.42,1.046)
      for(const s of side){
        const x=s*2.189
        stand(x,1.01,2.114,.768,.681)
        box(x,.86,1.01,2.045,.343,.704,cool)
        box(x,1.05,1.01,2.115,.043,.748,milk)
        for(let i=0;i<6;i++)for(const a of side)rod(x+.296*(i-2.5)+a*.05,.866,1.378,x+.296*(i-2.5)+a*.05,.866,1.422,.046,slate)
      }
      for(let j=0;j<5;j++)box(3.655,.695+.269*j,-.78,.45,.056,2.18,milk)
      break
    }
    case 'gifts':{
      fascia(ochre,5)
      for(const s of side){
        const x=s*2.307
        stand(x,.53,2.216,1.264,.768)
        for(let i=-1;i<2;i++){
          const u=x+i*.618,t=i===0?.773:.483
          box(u,.768+t/2,.53,.519,t,.55,i===0?oak:stone)
          box(u,.772+t,.53,.07,.012,.55,milk)
          box(u,.772+t/2,.814,.07,t,.011,milk)
        }
      }
      bays(-2.227,-3.503,3.45,2.03)
      stand(-1.69,-1.788,3.083,.697)
      till(-2.59,-1.76)
      break
    }
    case 'disc':{
      fascia(deep,8)
      for(const x of [-2.686,2.43]){
        bays(x,-3.53,3.45,2.165)
        for(const z of [-1.302,1.718]){
          stand(x,z,2.61,1.01,.814)
          for(let j=0;j<6;j++){
            const u=x+(j-2.5)*.407
            box(u,.984,z,.36,.343,.681,j%2===0?cool:stone)
            box(u,.991,z+.353,.313,.301,.026,milk)
            rod(u,.994,z+.369,u,.994,z+.391,.119,j%2===0?teal:slate)
          }
        }
      }
      stand(-4.326,.08,.713,1.522,.911)
      cyl(-4.326,.964,.23,.276,.102,deep,18)
      cyl(-4.326,1.025,.23,.093,.03,ochre,12)
      break
    }
    case 'watch':{
      fascia(oak,6)
      for(const s of side){
        stand(s*2.18,.713,1.028,4.631,.705)
        box(s*2.18,.876,.713,.982,.342,4.543,cool)
        box(s*2.18,1.062,.713,1.001,.034,4.573,milk)
        for(let j=0;j<5;j++){
          const z=-1.66+j*1.21
          rod(s*3.557,1.949,z,s*3.28,1.949,z,.446,deep)
          rod(s*3.294,1.949,z,s*3.25,1.949,z,.392,pale)
          rod(s*3.235,1.949,z,s*3.235,2.17,z+j*.033,.024,deep)
          rod(s*3.235,1.949,z,s*3.235,1.82,z+.257,.016,teal)
        }
      }
      stand(2.21,-3.71,1.79,.997,1)
      till(2.25,-3.72)
      break
    }
    case 'arcade':{
      fascia(ochre,7)
      // Back-to-back cabinet banks have a slot across the central aisle
      // lining up with the side hiding recess and the staff exit.
      function cabinet(x,z,s,j){
        box(x,.427,z,.824,.836,1.031,slate)
        box(x,1.29,z-s*.211,.824,1.064,.601,teal)
        box(x,1.297,z+s*.104,.709,.599,.111,deep)
        box(x,.906,z+s*.326,.824,.124,.489,stone)
        rod(x-.17,1.057,z+s*.293,x-.17,.958,z+s*.293,.032,deep)
        cyl(x-.17,1.078,z+s*.293,.055,.061,ochre,10)
        box(x,1.895,z-s*.024,.839,.286,.986,slate)
        box(x,1.884,z+s*.477,.751,.171,.032,j%2?pale:ochre)
      }
      for(const s of side)for(const start of [-5.84,1.86])for(let j=0;j<5;j++)
        cabinet(start+j*.976,s*1.922,s,j)
      stand(7.198,.37,1.28,3.11)
      till(7.198,.895)
      break
    }
    case 'books':{
      fascia(teal,5)
      for(const x of [-5.433,-2.05,5.61])for(const z of [-2.146,2.146]){
        box(x,.998,z,.753,1.995,2.711,slate)
        for(let j=0;j<5;j++)box(x,.195+.438*j,z,.888,.053,2.726,pale)
        for(const s of side)box(x+s*.386,.963,z,.037,1.296,2.45,oak)
      }
      for(const z of [-3.499,3.499])stand(2.227,z,2.81,.985,.768)
      break
    }
    case 'electro':{
      fascia(blue,7)
      for(const s of side){
        for(const z of [-1.71,1.71]){
          stand(s*3.62,z,4.442,1.324,.47)
          for(let i=-1;i<=1;i++){
            const x=s*3.62+i*1.459
            box(x,1.007,z,1.312,1.071,.974,milk)
            box(x,1.023,z+.498,1.24,.886,.051,slate)
            box(x-.083,1.023,z+.534,1.012,.731,.056,deep)
            for(let j=0;j<2;j++)box(x+.54,.93+.16*j,z+.538,.069,.06,.046,pale)
          }
        }
        for(let i=0;i<4;i++){
          box(s*8.342,.973,-2.02+i*1.22,1.024,1.941,1.085,stone)
          box(s*7.806,.699,-2.02+i*1.22,.054,1.297,1.06,milk)
          box(s*7.806,1.652,-2.02+i*1.22,.054,.553,1.06,milk)
        }
      }
      break
    }
    default:return false
  }
  return true
}
