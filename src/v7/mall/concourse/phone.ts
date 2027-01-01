import { Joinery, k, type V } from '../../../galleria/kit.ts'
import { obstacle, type Survey } from '../../shared/space.ts'
import { alloy,both,bronze,cable,coal,enamel,ink,ivory,rivet,rounded } from './hardware.ts'

export const phone = { x:-35.45, z:-5.45 }

function directory(g:Joinery) {
  // Offset signatures and a dog-eared, sun-bleached paper cover. All
  // strips sample a single impression, including the curl by the spine.
  g.box(0,.001,0,.233,.002,.309,0x846237,k.paint)
  for(let i=0;i<9;i++) {
    const d=.001*Math.sin(2*i)
    g.box(d-.001,.00358+i*.00321,-d,.23+d,.00321,.304+d,i%3?0xbca57a:0xab986c,k.paint)
  }
  g.box(-.114,.017,0,.014,.035,.313,0x9b6731,k.vinyl)
  g.box(-.105,.033,0,.005,.003,.31,0xbf812e,k.paint)
  const [a,d,b,,,,,c]=g.card('tel:book',320,416)
  const strips:[[number,number],...[number,number][]]=[[-.104,.035],[-.081,.039],[-.033,.033],[.087,.032],[.109,.033],[.117,.036]]
  const u=(x:number)=>a+(b-a)*(x+.104)/.221
  for(let i=1;i<strips.length;i++){
    const [x,l]=strips[i-1],[y,r]=strips[i]
    const corner=i===strips.length-1?.009:0
    g.panel([x,l,.154],[y,r+corner,.154],[y,r,-.154],[x,l,-.154],ivory,k.print,undefined,
      [u(x),d,u(y),d,u(y),c,u(x),c])
    g.panel([x,l-.0019,.154],[y,r+corner-.0019,.154],[y,r+corner,.154],[x,l,.154],0xc29749,k.paint)
  }
}

// Suspended booth on a bolted steel plinth. The box isn't connected to
// the wall. Its severed incoming lead and junction box are on the rear.
export function payphone(g:Joinery,s:Survey) {
  g.group('phone:booth')
  s.block(obstacle('payphone',phone.x,phone.z+.32,1.64,1.02,2.29))
  g.place(phone.x,0,phone.z,0,()=>{
    const blue=0x28516a, nickel=0xb0aea1, dark=0x202326
    g.box(0,.042,0,1.61,.084,.316,coal,k.steel)
    g.box(0,1.125,0,1.56,2.09,.21,0x6a6c65,k.laminate)
    g.box(0,1.11,-.119,1.498,1.983,.028,0x3e4b51,k.enamel)
    for(const sign of both) {
      const x=sign*.754
      g.box(x,1.108,0,.086,2.17,.263,alloy,k.steel)
      g.box(x,1.528,.437,.028,1.3,.672,0x7fa2a2,k.glass)
      s.block({...obstacle('hood',phone.x+x,phone.z+.433,.065,.704,2.18,.85),transparent:true})
      g.box(x,1.526,.78,.049,1.32,.047,nickel,k.steel)
      g.box(x,1.434,.449,.031,.073,.647,blue,k.enamel)
      g.box(x,.869,.443,.052,.038,.736,nickel,k.steel)
      for(const z of [-.116,.116]) {
        g.rod([x,.084,z],[x,.107,z],.022,bronze,k.steel,6,.021,true)
      }
      for(const y of [.176,.67,1.173,1.845]) rivet(g,x,y,.132)
      g.rod([x*.80,.585,.103],[x*.80,.85,.613],.018,nickel,k.steel,9)
      g.box(x*.80,.593,.124,.058,.119,.028,alloy,k.steel)
      for(const y of [.554,.636]) rivet(g,x*.8,y,.139)
    }
    g.box(0,2.231,.332,1.692,.145,1.03,0xa3a19a,k.enamel)
    g.box(0,2.176,.85,1.684,.085,.023,blue,k.enamel)
    g.box(0,2.142,.524,1.302,.051,.211,coal,k.steel)
    g.flat(-.624,.624,.446,.606,2.115,0xffe6b8,k.bulb,true,3.6)
    g.lamp(0,2.095,.519,0xffdfae,.29,.14,1)
    g.box(0,2.006,.126,1.44,.242,.042,blue,k.enamel)
    g.sign('tel:header',0,2.006,.15,1.418,.224,768,128,k.print)
    rounded(g,0,.87,.456,1.435,.06,.674,.032,0x777871,k.steel)
    g.box(0,.837,.459,1.395,.015,.612,dark,k.rubber)
    g.box(0,1.371,.239,.537,.852,.258,0x2e3536,k.enamel)
    g.box(0,1.491,.377,.516,.57,.037,nickel,k.stainless)
    g.box(0,1.071,.379,.51,.222,.038,0x424342,k.enamel)
    g.detail(28,()=>{
      for(const x of [-.236,.236]) for(const y of [.993,1.154,1.226,1.754]) rivet(g,x,y,.399,.0067)
      g.box(.077,1.37,.411,.188,.243,.03,dark,k.rubber)
      g.group('phone:keypad')
      for(let i=0;i<12;i++) {
        const x=.077+(i%3-1)*.052, y=1.45-Math.floor(i/3)*.052
        g.box(x,y,.433,.044,.043,.022,0xc6bfae,k.steel)
        g.front(x,y-.02,.4444,.04,.0027,alloy,k.steel)
        g.sign('tel:key'+i,x,y,.445,.039,.037,72,70,k.ink)
      }
      g.group('phone:fittings')
      g.sign('tel:line',.078,1.568,.3967,.254,.115,448,202,k.print)
      g.box(.168,1.698,.419,.082,.114,.043,alloy,k.stainless)
      g.box(.168,1.701,.443,.019,.086,.008,0x66665f,k.steel)
      g.box(.168,1.701,.4476,.01,.082,.003,ink,k.rubber)
      g.rod([-.005,1.698,.394],[-.005,1.698,.427],.052,alloy,k.stainless,18,.047,true,true)
      g.box(.023,1.68,.439,.124,.018,.032,nickel,k.steel)
      g.box(-.164,1.456,.421,.115,.41,.066,coal,k.rubber)
      // Two cradles seat the flared ends of the handset from below.
      for (const y of [1.240,1.584]) {
        for (const u of both) {
          const x=-.164+u*.032
          g.box(x,y+.007,.484,.028,.018,.094,alloy,k.stainless)
          g.box(x,y+.018,.535,.028,.039,.012,alloy,k.stainless)
          g.rod([x-.014,y+.036,.535],[x+.014,y+.036,.535],.006,alloy,k.stainless,9,.006,true,true)
        }
      }
      g.box(-.164,1.624,.455,.055,.08,.005,ink,k.rubber)
      g.box(-.164,1.622,.457,.019,.073,.004,0x0b0e0f,k.enamel)
      g.box(.107,1.063,.405,.14,.127,.027,ink,k.rubber)
      g.box(.107,1.076,.422,.125,.087,.019,0x858579,k.steel)
      g.front(.107,1.058,.432,.1,.006,coal,k.steel)
      g.rod([-.162,1.047,.398],[-.162,1.047,.416],.032,alloy,k.steel,12,.03,true)
      g.front(-.162,1.047,.417,.005,.033,ink)
      g.box(-.491,1.493,.121,.334,.595,.025,0x898277,k.steel)
      g.sign('tel:rates',-.491,1.493,.136,.309,.57,288,524,k.print)
      g.box(.481,1.402,.126,.299,.468,.04,0x534d44,k.wood)
      g.sign('tel:stub',.482,1.389,.148,.265,.443,384,640,k.print)
      g.box(.477,1.613,.154,.118,.029,.012,alloy,k.steel)
      g.rod([.421,1.601,.161],[.532,1.601,.161],.0045,nickel,k.stainless,10,.0045,true,true)
      for (const x of [.433,.521]) rivet(g,x,1.617,.16,.005)
      // Shelf directory and a short pencil worn flat on the bottom.
      g.place(.411,.9,.513,-.114,()=>directory(g))
      g.rod([.257,.909,.7],[.482,.909,.731],.006,enamel,k.enamel,7,.007,true)
      g.rod([.239,.909,.698],[.259,.909,.7],.0015,alloy,k.steel,7,.006)
      // Swivel at the fixed end of the receiver cord.
      g.rod([-.082,1.113,.397],[-.082,1.113,.419],.024,nickel,k.stainless,12,.02,true)
      g.rod([-.082,1.113,.417],[-.082,1.113,.446],.014,dark,k.rubber,12,.009,true)
    })
    g.place(0,0,-.134,Math.PI,()=>{
      g.box(0,1.302,.051,.282,.44,.101,enamel,k.enamel)
      for (const x of [-.12,.12]) for (const y of [1.106,1.491]) rivet(g,x,y,.103)
      g.sign('tel:cut',0,1.31,.103,.222,.126,320,184,k.print)
      g.rod([0,.13,.051],[0,1.077,.051],.021,alloy,k.steel,10)
      g.rod([0,1.521,.051],[0,1.549,.051],.028,alloy,k.steel,6,.028,true)
      g.rod([0,1.549,.051],[0,1.588,.051],.021,ink,k.rubber,16,.013,true)
      const lead:V[]=[]
      for(let i=0;i<=22;i++){
        const t=i/22,u=1-t
        lead.push([.915*u*t*t+.32*t*t*t,1.576*u*u*u+5.429*u*u*t+5.305*u*t*t+1.177*t*t*t,.051+.14*t])
      }
      cable(g,lead,.011,ink,k.rubber,10)
      for (const u of both) {
        const tip:V=[.321+u*.017,1.14+.006*u,.19+u*.007]
        cable(g,[[.32+.005*u,1.177,.191],[.32+.007*u,1.16,.19],tip],.0034,u===1?0x924736:0x737566,k.enamel)
        g.rod(tip,[tip[0]+u*.004,tip[1]-.008,tip[2]],.0015,0xb2764a,k.brass,5,.0014,true)
      }
    })
  })
}
