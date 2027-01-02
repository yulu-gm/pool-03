import * as T from 'three'
import {brass,camera,casework,finger,lens,metal,pi,rubber,skin,tally,webbing,type Tailor,type Vec} from './tailor'

const charcoal=0x323434,seal=0x171919,gunmetal=0x4e504e,nickel=0x888981
const {sin,cos}=Math

export function recorder(g:Tailor){
  g.set(camera)
  const {box,oval,loops,low,put}=g
  // All dimensions relative to the centre of the front element. The
  // viewfinder ends 25 cm behind it. A battery sits below the eyecup.
  box([-.002,-.004,.149],[.142,.119,.164],charcoal,casework,.011)
  box([.009,-.012,.235],[.083,.088,.035],seal,rubber,.007)
  box([-.071,.003,.149],[.021,.098,.151],gunmetal,casework,.006)
  box([-.083,.002,.147],[.006,.076,.123],0x242826,casework)
  box([-.073,-.015,.071],[.014,.065,.005],0x545855,metal)
  box([-.074,.028,.068],[.017,.014,.012],seal,rubber)
  box([.062,-.008,.145],[.034,.108,.14],0x212324,rubber,.009)
  box([.066,.03,.166],[.019,.026,.046],seal,rubber,.004)
  box([.068,.014,.218],[.013,.012,.006],0x872b1e,casework)
  // Folded carrying handle, shoe, tape door, tally and return window.
  box([-.015,.077,.142],[.032,.018,.131],0x2f3335,casework,.005)
  for(const z of [.086,.2])box([-.015,.061,z],[.028,.023,.018],charcoal)
  box([-.014,.085,.098],[.036,.006,.03],gunmetal,metal)
  box([.044,.033,.067],[.029,.035,.012],gunmetal,casework,.004)
  box([.052,.039,.061],[.018,.019,.003],seal)
  box([-.054,.035,.065],[.037,.028,.014],0x131819,casework,.004)
  box([-.058,.039,.056],[.018,.008,.005],0xb14e32,tally)
  box([-.056,.028,.057],[.011,.004,.002],0x515e5f,metal)
  box([-.064,-.047,.065],[.019,.009,.006],0x9f967a,brass)
  for(let i=0;i<3;i++)box([-.066,-.026+.005*i,.066],[.009,.002,.003],seal,rubber)
  box([-.012,.015,.232],[.04,.042,.03],seal,rubber,.005)
  const turn:Vec=[pi/2,0,0]
  for(const [z,r,h] of [[.241,.021,.038],[.258,.028,.017]]){
    put(new T.CylinderGeometry(r,r,h,low?10:16),seal,rubber,[-.006,.016,z],turn)
  }
  // Foam-covered mono microphone on a short resilient saddle.
  box([.031,.056,.113],[.015,.026,.029],charcoal)
  put(new T.CylinderGeometry(.014,.015,.092,low?9:14),gunmetal,casework,[.027,.069,.086],turn)
  oval([.027,.069,.035],[.019,.018,.035],seal,webbing)
  box([.026,.068,.08],[.005,.023,.008],nickel,metal)
  for(const s of [-1,1])for(const y of [-.049,.048]){
    const x=s<0?-.049:.048
    put(new T.CylinderGeometry(.002,.002,.002,6),nickel,metal,[x,y,.0664],turn)
  }

  // Cross-section in millimetres, seen along -Z. The front element is
  // behind a three-step baffle and the knurled manual focusing collar.
  function ring(rows:Vec[],kind:number,tint:number,sides=low?21:36){
    loops(rows.length,sides,tint,kind,(i,t,v)=>{
      const [r,z,occ]=rows[i]
      v.set(r*sin(t)*.001,-r*cos(t)*.001,z*.001)
      return occ
    },false)
  }
  ring([[37,5,.72],[39,-.5,.55],[44,-.5,.95],[45,-1,.96],[46,-1,1],[46.2,25,.7],[41,35,.85]],casework,gunmetal)
  ring([[40,-.45,.57],[40.5,-1,1],[41,-1.4,1],[41.7,-1.4,.86],[42,1,.73]],metal,nickel)
  ring([[42,8,.58],[43.5,-4,.39],[45,-7,.49],[48,-8,.72],[49.7,-8,.91],[51.2,-6.9,.98],[51.2,-5,1],[49.7,1,.87],[49.7,39,.92],[47,41,1],[47,72,.77]],rubber,seal)
  if(!low){
    for(const z of [7,14,22,40])ring([[48,z-2,.58],[50,z-.5,1],[50.1,z,1],[48,z+2,.57]],casework,charcoal,26)
    ring([[49,26,.79],[50,26,1],[50,28,.82]],brass,0xa2885e)
    box([-.049,.012,.048],[.012,.014,.011],gunmetal,casework)
    for(let i=0;i<17;i++){
      const t=i*.051-.408
      box([.047*sin(t),.047*cos(t),-.0078],[.00072,i%4?.0013:.0023,.0006],i%4?0x8a8b80:nickel,metal,0,[0,0,-t])
    }
    for(let i=0;i<3;i++)box([-.071,-.034+i*.004,.0662],[.007,.0015,.002],gunmetal,metal)
    for(let i=0;i<7;i++)box([-.014,.071+i*.0016,.076],[.023,.00091,.002],0x555652,metal)
    ring([[48,53,.84],[50,54,1],[50,57,1],[48,58,.64]],casework,gunmetal,26)
  }
  put(new T.CircleGeometry(.039,low?22:39),0x262829,lens,[0,0,.003],[0,pi,0])
  grip(g)
}

type Ring=[number,number,number,number,number?,number?]
function grip(g:Tailor){
  const {sweep,low,box}=g
  const tan=0xb58973,palm=0xb88b71
  // Each finger follows its metacarpal into the grip, with a shallow
  // crease at the proximal and distal bends. The nail covers only the
  // outward half of the distal segment. Dimensions here are millimetres.
  function hand(rows:Ring[],out:Vec,tint:number,digit:boolean|'cradle'=false){
    for(const r of rows){
      for(let j=0;j<4;j++)r[j]!*=.001
      if(r[4])r[4]*=.001
    }
    const sides=digit===true?(low?6:10):(low?8:13)
    sweep(rows,out,tint,digit?finger:skin,sides,(i,t,c)=>{
      if(!digit)return
      const fromTip=rows.length-1-i
      if(fromTip<3)c.multiplyScalar(1.035)
      if(fromTip===4||fromTip===7)c.multiplyScalar(.81)
      if(cos(t)<-.4)c.multiplyScalar(.69)
    })
  }
  // Left hand cradles the barrel. The index finger supports the front
  // ring while the thumb braces the folded viewfinder side.
  // The hollow at the base of the thumb flows into the index knuckle.
  // Keep this whole silhouette in a single loft, including the finger
  // that curls under the front of the lens.
  hand([[-108,-115,128,23,21,.53],[-105,-109,124,26,24,.73],[-99,-102,116,29,23,.85],
    [-91,-95,108,32,23,.91],[-80,-87,98,34,21],[-69,-81,88,37,20],[-61,-79,82,38,18.6],
    [-53,-77,77,38,16],[-48,-76,73,37,14.6,.96],[-41,-75.5,68,36,14.1,.92],
    [-34,-75,62,34,14.4,.97],[-29,-74,57.5,31,14.7],[-24,-72,52.5,27,14.3,.98],
    [-19,-69,47,22,13.1,.93],[-14,-65,41,16,11.9,.96],[-9,-61,35,10,11],
    [-3,-60,32,10,10],[5,-59.5,30,9.6,9.7],[12,-58,29,9.4,9.1],[18,-56,28,9.3,9],
    [24,-54,28,9.6,9.2],[31,-50,28,8.9,8.7],[36,-45.6,29,8.7,8.2],
    [41,-41,30,8.2,8.1],[45,-36.2,31,8.1,7.9],[48.7,-31,32,7.9,7.7],
    [51,-26,33,7.5,7.1],[52,-22,34,6,5.5],[52,-19,35,3,3]],[.42,-1,-.16],palm,'cradle')
  hand([[-83,-84,97,18,17,.74],[-84,-74,91,19,18],[-86,-66,83,18,16,.92],
    [-88,-55,79,16,14],[-89,-47,74,14,12],[-89,-41,69,13,11],[-89,-38,67,12,11,.78],
    [-87,-33,65,12,11],[-85,-27,63,11,10],[-83,-20,60,10,10],[-80,-14,59,10,10],
    [-76,-10,59,9,9],[-73,-7,60,5,6]],[-1,0,-.63],tan,true)

  // The first two fingers curl under the focusing collar. Their tips
  // follow its 51 mm radius. The remaining fingers bear on the flat
  // underside of the recorder, behind the front edge of the cassette.
  hand([[-42,-75,79,11,10,.7],[-29,-73,66,11,11],[-17,-70,57,10,10],
    [-4,-62,51,9.4,10],[12,-59,49,9.1,9.1,.91],[25,-54,48,9,8.6],
    [37,-46,47,8.6,8.2],[43,-39,48,8.2,8.4],[47,-34,49,8,8],
    [50,-28,49,7,7],[51,-25,49,4.4,4]],[.5,-1,-.11],tan,true)
  for(const i of [0,1]){
    const z=68+i*16.8,r=8.65-.92*i,k=i*11
    hand([[-44,-75,z+18,r+2,10,.81],[-26,-75,z+8,r+2,11],[-9,-74,z+4,r+1,10,.91],
      [2,-73,z+2,r+1,10],[17,-73,z+1,r,r,.9],[28-k*.3,-73,z,r*.95,r],
      [37-k*.45,-72,z,r*.93,r*.9,1],[45-k*.7,-71,z,r*.88,r*.87,.95],
      [51-k,-70,z-1,r*.85,r*.88],[55-k,-69,z-1,r*.76,r*.76],
      [58-k,-68,z-2,r*.48,r*.45]],[.22,-1,-.11],i?tan:palm,true)
  }
  // Right palm is cinched against the side grip. The thumb rests on
  // the record switch, the four fingertips wrap over the front corner.
  hand([[98,-78,193,19,20,.44],[97,-62,181,26,22,.78],[96,-47,159,34,20],
    [95,-32,148,38,16],[94,-12,136,42,13,.76],[93,13,130,36,13,.69],[91,31,123,26,11,.65]], [1,.1,.1],tan)
  hand([[99,-36,177,19,14,.52],[98,-23,191,17,12],[94,-14,203,14,11],
    [86,-2,214,12,11],[78,6,221,11,9],[71,11,224,11,9],[64,15,224,9,7],[59,18,224,5,4]],[.76,0,1],tan,true)
  for(let i=0;i<4;i++){
    const y=28-i*17.42,r=9.6-i*.38,z=i===3?6:0
    const end=[5,-2,.9,10][i],bend=[4,1,-1,-4][i]
    hand([[93,y-3,138,r+5,12,.44],[95,y-1,115,r+2,11,.8],[97,y,100,r+1,11],
      [97,y+1,87+z,r+.7,r],[95,y+2,78+z,r,r*.97],[90,y+3,69+z,r,r],
      [84+end*.3,y+2+bend*.34,66+z,r*.94,r*.91,.94],[76+end*.5,y+2+bend*.55,63+z,r*.88,r*.89],
      [69+end*.66,y+2+bend*.78,60+z,r*.85,r*.84],[62+end,y+2+bend,59+z,r*.79,r*.75],
      [58+end,y+1+bend,59+z,r*.59,r*.59],[56+end,y+1+bend,60+z,r*.31,r*.32]],[.94,.03,-1],i%2?tan:palm,true)
  }
  const turn:Vec=[.18,.047,-.04]
  box([.112,-.007,.154],[.013,.042,.124],seal,rubber,.004,turn)
  box([.119,-.009,.155],[.006,.031,.083],gunmetal,webbing,0,turn)
  for(const z of [.096,.21])box([.095,-.006,z],[.039,.027,.009],seal,rubber,0,[0,z<.1?-.33:.41,.13])
}
