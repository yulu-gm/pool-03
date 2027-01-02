import { type Joinery, k, random, type V, TAU } from '../../../../galleria/kit.ts'
import { type Survey } from '../../../shared/space.ts'
import { solid } from '../../shell/fabric.ts'
import { both, rounded, rivet, bronze, alloy, ivory, ink, coal, bone } from '../../concourse/hardware.ts'
import { stampedFace } from './pressed.ts'
import { brass,plum,ruby,patina,bench,pillar,register,casework,advert } from './furnish.ts'

// Neither light baffle may extend out to the return wall. The short
// breaks on the inside flank preserve the two bends in the whitebox.
function baffle(g:Joinery,s:Survey,x:number,z:number,w:number,d:number,h:number,tint:number){
  g.place(x,0,z,0,()=>{
    solid(g,s,'cinema:baffle',0,0,w,d,0,h)
    // The timber cap and kickboard close both the cloth core and its
    // upright ends. Stop the uprights on their seats, with no double cap.
    const top=h-.068,base=.15
    g.box(0,(top+base)/2,0,w,top-base,d,tint,k.cloth,15)
    g.box(0,.075,0,w+.034,.15,d+.038,0x47372f,k.wood,31)
    g.box(0,h-.027,0,w+.042,.082,d+.038,0x6f5338,k.wood)
    g.box(0,h-.097,0,w+.009,.016,d+.011,bronze,k.brass,15)
    const n=Math.ceil(w/.533)
    for(const q of both) {
      g.box(q*(w/2-.018),(top+base)/2,0,.048,top-base,d+.028,0x674431,k.wood,15)
      for(let i=1;i<n;i++){
        const u=(i/n-.5)*w
        g.box(u,h/2,q*(d/2+.003),.021,h-.204,.009,i%4===0?bronze:0x423331,i%4===0?k.brass:k.wood,15)
      }
      g.place(0,0,q*(d*.5+.014),q>0?0:Math.PI,()=>{
        // Extend the rail and footlight housings to the cloth face,
        // 14 mm behind the outer edge of the end trim.
        g.box(0,.866,.012,w-.04,.094,.055,0x7c5036,k.wood,61)
        g.box(0,.874,.038,w-.086,.019,.009,brass,k.brass)
        for(const t of both){
          const u=t*(w*.5-.233)
          g.box(u,.346,.019,.193,.253,.068,0x5d4930,k.brass,61)
          g.front(u,.346,.054,.151,.187,0xfeb85e,k.backup)
          for(let i=0;i<4;i++)g.box(u,.253+i*.05,.061,.174,.027,.022,bronze,k.brass)
          g.lamp(u,.294,.079,0xffbc73,.059,.085,3)
        }
      })
    }
  })
}

function direction(g:Joinery,id:string,x:number,y:number,z:number,w:number,h:number,turn=0){
  g.place(x,y,z,turn,()=>{
    g.box(0,0,.021,w+.069,h+.055,.046,bronze,k.steel)
    g.box(0,0,.045,w+.035,h+.022,.011,brass,k.brass)
    g.sign('f2:'+id,0,0,.052,w,h,id==='auditorium'?639:594,id==='auditorium'?92:75,
      k.neon,id==='auditorium'?0xffdda6:0xffebce,.74)
    for(const q of both)for(const t of both)rivet(g,q*(w/2+.009),t*h*.41,.051,.004)
  })
}
function admission(g:Joinery,s:Survey) {
  g.group('upper:lightTrap')
  baffle(g,s,-12.433,-9.155,4.197,.224,2.91,0x613435)
  baffle(g,s,-10.477,-7.718,2.717,.177,2.91,0x353c3b)
  direction(g,'auditorium',-12.4,1.565,-9.043,2.861,.335)
  for(const [j,z] of [-13.79,-10.67].entries())
    casework(g,s,-14.548,z,Math.PI/2,j?'signal':'lowwater',1.12,1.714,1.532,j===0)
  g.place(-13.1,0,-11.986,0,()=>{
    solid(g,s,'usher-counter',0,0,2.092,.915,0,.96)
    g.box(0,.088,0,1.93,.176,.707,plum,k.enamel)
    g.box(0,.535,0,1.986,.738,.784,0x795541,k.wood)
    g.box(0,.519,.4,1.847,.611,.038,0x684337,k.wood)
    g.sign('f2:stubbox',0,.521,.422,1.062,.172,320,58,k.print)
    rounded(g,0,.914,0,2.094,.092,.91,.035,0x9b805c,k.wood,.01)
    g.place(.384,.96,-.028,.089,()=>register(g,1))
    g.box(-.417,1.003,0,.521,.086,.474,0x433630,k.enamel)
    g.box(-.417,1.055,0,.47,.018,.421,0x312928,k.rubber)
    // The three stub stacks start on the tray, staggered within each
    // stack so every ticket rests on the one below.
    for(let i=0;i<10;i++){
      const row=i%3-1,u=-.417+.061*row+.023*Math.sin(i*4.1)
      g.place(u,1.0648+Math.floor(i/3)*.0016,row*.12,Math.sin(i*2)*.315,()=>{
        g.box(0,0,0,.153,.0016,.052,0xb98c53,k.paint)
        g.panel([-.074,.0011,.025],[.074,.0011,.025],[.074,.0011,-.025],[-.074,.0011,-.025],
          ivory,k.print,undefined,g.card('f2:ticket',300,106))
      })
    }
    g.rod([.853,.957,.012],[.853,1.46,.012],.016,bronze,k.brass,8)
    g.box(.853,1.494,.012,.341,.212,.05,alloy,k.brass)
    g.sign('f2:row',.853,1.494,.039,.32,.189,252,146,k.print)
  })
}
function exit(g:Joinery,s:Survey){
  g.group('upper:filmExit')
  baffle(g,s,12.163,-9.476,6.106,.213,3.077,0x54413d)
  direction(g,'exit',12.38,1.64,-9.3695,2.487,.283)
  direction(g,'out',12.26,1.64,-9.5825,2.465,.309,Math.PI)
  // The coat locker occupies the first frame's old mounting points.
  for(const [j,z] of [-7.16,-4.077,-2.37,1.91].entries()){
    casework(g,s,9.103,z,Math.PI/2,['check','blind','shore','orbit'][j],1.14,1.713,1.581,j!==2)
  }
  for(const x of [11.75,14.27])bench(g,s,x,-6.807,2.39,0,0x6f4b39)
  bench(g,s,14.66,1.198,5.142,0,0x7b4935)
  g.box(14.66,1.46,.733,4.92,1.55,.126,0x5b4736,k.wood)
  g.box(14.66,2.215,.735,4.987,.072,.182,brass,k.brass)
  for(const t of both)g.box(14.66+t*2.405,.631,.724,.081,1.262,.113,0x57473c,k.wood)
  for(const [j,x] of [13.298,14.66,16.022].entries()){
    g.sign('f2:poster-'+['lowwater','signal','orbit'][j],x,1.555,.7975,.767,1.118,398,588,k.print)
    for(const t of both)g.box(x+t*.398,1.555,.811,.025,1.166,.031,brass,k.brass,61)
    for(const t of both)g.box(x,1.555+t*.57,.811,.771,.026,.031,brass,k.brass,49)
  }
  g.place(14.66,1.596,.66,Math.PI,()=>{
    g.box(0,0,-.006,3.876,.864,.01,bronze,k.brass,61)
    g.sign('f2:reentry',0,0,0,3.84,.831,613,132,k.print)
    for(const q of both)for(const t of both)rivet(g,q*1.929,t*.404,-.001,.005)
  })
  solid(g,s,'display-back',14.66,.729,4.926,.18,0,2.251)
}
function publicWay(g:Joinery,s:Survey) {
  g.group('upper:promenade')
  for(const [j,x] of [-24.35,-13.09,4.80,12.27].entries()){
    bench(g,s,x,6.326,2.9,Math.PI,j%2?0x4b6761:0x4e6058)
  }
  for(const x of [-10.93,5.30,10.76,16.85])pillar(g,s,x,3.90)
  for(const [j,z] of [-5.73,-3.96,1.4].entries()){
    casework(g,s,17.452,z,Math.PI/2,['orbit','signal','shore'][j],1.117,1.729,1.578,j!==0)
  }
}
// Galvanised film vault shelving with screwed cross-braces, lipped
// shelves, shallow drawn cans and numbered inspection bands.
function rack(g:Joinery,s:Survey,x:number,j:number) {
  const seed=random(5726+j)
  g.place(x,0,-18.365,0,()=>{
    solid(g,s,'film-rack',0,0,.698,2.61,0,2.132)
    for(const q of both){
      for(const t of both){
        const u=t*.304,v=q*1.244
        g.box(u,1.067,v,.048,2.134,.053,0x827d6e,k.steel,31)
        g.box(u,.024,v,.079,.048,.079,0x64554a,k.steel)
        g.box(u,1.058,v+q*.029,.026,2.016,.012,0x656451,k.steel)
        g.place(u,0,v+.035*q,q>0?0:Math.PI,()=>{
          for(let h=0;h<5;h++)rivet(g,0,.157+h*.472,0,.008)
        })
      }
      g.rod([-.304,.183,1.245*q],[.304,2.041,1.245*q],.011,bronze,k.steel,5)
      g.rod([.304,.183,1.216*q],[-.304,2.041,1.216*q],.011,alloy,k.steel,5)
      g.place(0,1.944,1.287*q,q>0?0:Math.PI,()=>{
        g.box(0,0,0,.434,.156,.028,coal,k.enamel)
        g.sign('f2:rack'+j,0,0,.015,.411,.137,218,78,k.print)
        // Two steel tabs join the edge of the upper shelf. The
        // sign sits ahead of both diagonals, clear of the can lids.
        for(const t of both) {
          g.box(t*.17,.067,-.022,.036,.046,.02,alloy,k.steel)
          rivet(g,t*.17,.073,.014,.0038)
        }
      })
    }
    for(let m=0;m<5;m++){
      const y=.145+m*.472
      g.box(0,y,0,.677,.052,2.513,0x847e73,k.steel)
      for(const q of both)g.box(q*.334,y-.006,0,.027,.067,2.542,0x6f675a,k.steel)
      if(m===4)break
      for(let n=0;n<4;n++){
        const v=(n-1.5)*.559+.031*(seed()-.5),u=(seed()-.5)*.104
        const tint=[0x8e9282,0x556f6b,0x8e614a,0x6f675c][Math.floor(seed()*4)]
        const z=y+.026,r=.201+.027*seed()
        for(let i=0,count=seed()<.23?1:2;i<count;i++) {
          const b=z+i*.14
          // The base rests on either the shelf or the previous lid.
          g.lathe(u,v,[[b,r],[b+.107,r]],tint,k.enamel,14)
          g.lathe(u,v,[[b+.107,r],[b+.107,r+.004],[b+.14,r+.003]],alloy,k.steel,14)
          g.detail(10,()=>stampedFace(g,u,b+.14,v,r+.003,14,alloy,k.steel))
          for(const q of both){
            g.place(u+r*.983*q,b+.062,v,q*Math.PI/2,()=>{
              g.box(0,0,0,.144,.06,.012,bone,k.paint)
              g.sign('f2:tag'+((j+m+n+i)%4),0,0,.008,.131,.051,90,36,k.print)
            })
          }
        }
      }
    }
  })
}
const stockZ=.022, stockWidth=.035
// Punched flanges, spun rim and a knurled locking collar. The empty
// apertures show the edge of the plastic film stock wound on the hub.
function reel(g:Joinery,x:number,phase:number) {
  const y=1.263
  // Half a millimetre of side play on either side of the 35 mm web.
  // Shouldered spacers take up the distance to the stand and collar.
  const half=stockWidth/2,side=half+.0005,flange=.011
  g.rod([x,y,-.069],[x,y,.13],.0215,alloy,k.stainless,12,.015,true)
  g.rod([x,y,-.067],[x,y,stockZ-side-flange],.049,alloy,k.steel,14,.038,false,true)
  g.rod([x,y,stockZ+side+flange],[x,y,.076],.038,alloy,k.steel,14,.038,false,true)
  g.rod([x,y,stockZ-half],[x,y,stockZ+half],.17,0x392f2a,k.rubber,36,.17,true,true)
  for(const z of [stockZ-side-flange,stockZ+side]){
    const point=(i:number,r:number,d:number):V=>{
      const a=i*TAU/42+phase*.159
      return [x+r*Math.cos(a),y+r*Math.sin(a),z+d]
    }
    for(let i=0;i<42;i++) {
      const gap=i%7<5
      for(const [r,t] of [[.022,.067],[.157,.194],...gap?[]:[[.067,.157]]]) {
        const a=point(i,r,0),b=point(i,t,0),c=point(i+1,t,0),d=point(i+1,r,0)
        const e=point(i,r,flange),f=point(i,t,flange),h=point(i+1,t,flange),j=point(i+1,r,flange)
        const n:V=[0,0,1],back:V=[0,0,-1]
        g.panel(e,f,h,j,alloy,k.stainless,[n,n,n,n])
        g.panel(a,d,c,b,alloy,k.steel,[back,back,back,back])
        if(t===.194 || gap)g.panel(b,c,h,f,0x988d77,k.steel)
        if(r===.022 || gap)g.panel(a,e,j,d,0x938977,k.steel)
        if(r===.067) {
          if(i%7===5)g.panel(a,b,f,e,alloy,k.steel)
          if(i%7===6)g.panel(c,d,j,h,alloy,k.steel)
        }
      }
    }
  }
  g.rod([x,y,.076],[x,y,.096],.045,bronze,k.brass,14,.041,true,true)
  g.rod([x,y,.084],[x,y,.131],.028,ink,k.rubber,12,.024,true,true)
  for(let j=0;j<16;j++){
    const t=j*TAU/16
    g.rod([x+.026*Math.cos(t),y+.026*Math.sin(t),.095],
      [x+.025*Math.cos(t),y+.025*Math.sin(t),.129],.0021,0x534d41,k.rubber,5)
  }
  g.rod([x,y,.13],[x,y,.135],.016,brass,k.brass,12,.015,true,true)
}
function editBench(g:Joinery,s:Survey) {
  g.group('upper:rewinder')
  g.place(11.91,0,-23.71,0,()=>{
    solid(g,s,'splicing-bench',0,0,4.126,.91,0,.962)
    g.box(0,.508,0,3.984,.808,.792,0x577068,k.enamel)
    g.box(0,.072,0,3.779,.144,.702,ink,k.rubber,31)
    for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
      const x=i*.777,y=.263+.244*j
      g.box(x,y,.4,.761,.236,.025,0x6f7e6f,k.enamel)
      g.box(x,y+.067,.441,.19,.012,.021,alloy,k.stainless)
      for(const q of both)g.box(x+q*.091,y+.067,.422,.014,.017,.039,alloy,k.steel)
      g.front(x,y,.414,.114,.047,bone,k.paint)
    }
    rounded(g,0,.923,0,4.126,.078,.91,.026,0x998566,k.wood)
    for(const [j,x] of [-1.53,-.967,-.404,.159].entries()){
      const height=.124+(j===0?.108:0)
      g.lathe(x,0,[[.962,.232],[.962+height-.036,.232],[.962+height-.031,.246],[.962+height,.246],[.962+height,.001]],
        j===1?0x855e4b:0x8d8a77,k.steel,20)
      g.place(x,.963+height,0,j*.088,()=>{
        g.panel([-.113,0,.083],[.113,0,.083],[.113,0,-.083],[-.113,0,-.083],
          ivory,k.print,undefined,g.card('f2:leader'+j,227,166))
      })
    }
    g.box(1.137,1.004,0,1.039,.084,.527,patina,k.enamel)
    for(const q of both){
      const x=1.137+.344*q
      g.box(x,1.188,-.125,.141,.3,.116,0x6c8b83,k.enamel)
      g.box(x,1.062,-.125,.223,.032,.192,0x7f9692,k.steel)
      for(const b of both)g.rod([x+.093*b,1.075,-.123],[x+.093*b,1.091,-.123],.011,bronze,k.brass,6,.011,true)
      reel(g,x,q)
    }
    // 35 mm stock threaded over the two tension rollers, complete with
    // a pair of perforated edges and one white tape splice.
    g.box(1.137,1.434,stockZ,.688,.002,stockWidth,0x664735,k.vinyl)
    g.box(1.192,1.4355,stockZ,.029,.0007,stockWidth,bone,k.paint)
    for(const q of both){
      g.box(1.137+q*.109,1.073,.127,.028,.067,.14,ink,k.steel)
      g.rod([1.137+q*.109,1.106,.127],[1.137+q*.109,1.112,.127],.01,alloy,k.steel,6,.009,true)
      for(let i=0;i<144;i++)g.box(1.137+(i-71.5)*.00475,1.4353,stockZ+q*.0147,.00198,.0004,.0028,0xbc986e,k.paint,16)
    }
    g.box(1.137,1.063,.106,.191,.034,.247,0x9e4b34,k.enamel)
    g.box(1.137,1.087,.106,.186,.014,.22,0x847967,k.stainless)
    for(const q of both)g.box(1.137+q*.072,1.098,.106,.011,.021,.185,bronze,k.brass)
    // Pin the cutting arm above the splice gate; the front rubber grip
    // stays clear of the blade bed when the lever is at rest.
    for(const q of both)g.box(1.137+q*.026,1.105,.044,.014,.022,.039,alloy,k.steel)
    g.rod([1.101,1.111,.044],[1.173,1.111,.044],.006,bronze,k.brass,8,.006,true)
    g.box(1.137,1.111,.113,.034,.016,.179,brass,k.brass)
    g.rod([1.137,1.137,.199],[1.137,1.137,.253],.024,plum,k.rubber,12,.024,true)
    g.sign('f2:danger',1.137,1.005,.266,.385,.058,242,46,k.print)
    for(const q of both)advert(g,-.1+q*.248,1.642,-1.1715,.381,.494,'f2:sheet'+q)
  })
}
export function* passages(g:Joinery,s:Survey) {
  publicWay(g,s)
  yield
  admission(g,s)
  yield
  exit(g,s)
  yield
  for(const [j,x] of [9.73,11.90,14.35,16.58].entries()){
    g.group('upper:archive:'+j)
    g.detail(5,()=>rack(g,s,x,j))
    yield
  }
  editBench(g,s)
  yield
}
