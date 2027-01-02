import { type Joinery, type V, k } from '../../../../galleria/kit.ts'
import type { Survey } from '../../../shared/space.ts'
import { cable, rivet } from '../../concourse/hardware.ts'
import { brass, bronze, dark, ivory, rubber, sides, solid, steel } from '../../shell/fabric.ts'

export const access = { x:9.6,z:6 }

// A single open ceiling bay above the fire riser. The remaining mineral
// fibre insert has been lifted and slid over the next tile, exposing the
// trapeze, drop wires, flex tails, conduit and wet branch.
export function accessPanel(g:Joinery,y:number) {
  g.place(access.x,y,access.z,0,()=>{
    g.flat(-.605,.605,-.305,.305,.396,0x727063,k.cement,true)
    for(const t of sides){
      g.box(.602*t,.212,0,.019,.424,.611,0x615e57,k.cement,15)
      g.box(0,.212,.304*t,1.212,.424,.018,0x6e7063,k.cement,15)
      g.box(0,.027,.284*t,1.182,.084,.018,steel,k.steel,35)
      g.box(.576*t,.027,0,.018,.084,.55,steel,k.steel,44)
      g.box(0,-.012,.298*t,1.203,.011,.048,0xaca99b,k.enamel,47)
      g.box(.594*t,-.013,0,.052,.013,.548,ivory,k.enamel,47)
      g.box(t*.462,.183,0,.04,.026,.432,steel,k.steel)
      for (const a of sides) {
        g.rod([t*.462,.15,a*.193],[t*.462,.39,a*.193],.009,steel,k.steel,7)
        g.box(t*.462,.162,a*.193,.024,.021,.024,bronze,k.steel)
        g.box(t*.44,.369,a*.199,.123,.06,.065,steel,k.steel)
        g.rod([t*.573,.071,a*.246],[t*.432,.36,a*.222],.004,0x5a5449,k.steel,5)
      }
    }
    g.rod([-.592,.243,.083],[.595,.243,.083],.046,0x783b2c,k.steel,10)
    g.rod([-.601,.22,-.118],[.596,.22,-.118],.022,steel,k.steel,7)
    g.rod([.199,.243,.083],[.338,.243,.083],.056,0x53342a,k.steel,9,.056,true)
    for(const t of sides) {
      const x=.268+t*.066
      g.rod([x-.006,.243,.083],[x+.006,.243,.083],.066,bronze,k.steel,10,.066,true)
      g.rod([t*.452,.213,-.118],[t*.472,.213,-.118],.031,bronze,k.steel,8,.03,true)
    }
    g.box(-.345,.238,-.084,.186,.159,.183,0x66645c,k.steel)
    g.box(-.348,.147,-.082,.207,.026,.205,0x85806e,k.steel)
    g.rod([-.289,.098,-.019],[-.289,.143,-.019],.024,bronze,k.steel,8,.024,true)
    for(const t of sides) {
      const path:V[]=[]
      for (let j=0;j<=15;j++) {
        const u=j/15
        path.push([-.289+.576*u,.113-u*(1-u)*(.76+.073*t),-.022-u*.096+t*.009])
      }
      cable(g,path,.008,t>0?rubber:0x8a7642,k.rubber,6)
    }
    g.rod([.287,.105,-.118],[.287,.22,-.118],.021,bronze,k.steel,8,.021,true)
    g.box(.457,.043,-.008,.22,.048,.537,0xbeb196,k.render)
    g.box(.345,.043,-.008,.011,.032,.534,0x948c76,k.cement,15)
  })
}

// Semi-recessed pendant sprinkler, with a stamped escutcheon against
// the ceiling tile. The central bulb is held by a pair of brass arms.
export function sprinkler(g:Joinery,x:number,h:number,z:number,service:boolean) {
  g.place(x,h,z,0,()=>{
    const ring=service?steel:0xb1aa98
    g.lathe(0,0,[[-.021,.015],[-.02,.04],[-.014,.066],[0,.072]],ring,k.enamel,9)
    g.rod([0,-.047,0],[0,-.018,0],.016,bronze,k.brass,6,.024,true)
    for(const t of sides) {
      g.rod([t*.013,-.042,0],[t*.008,-.078,0],.004,bronze,k.brass,4)
      g.rod([t*.008,-.078,0],[0,-.082,0],.004,bronze,k.brass,4)
    }
    g.rod([0,-.078,0],[0,-.045,0],.005,0x922d23,k.resin,5)
    g.rod([0,-.089,0],[0,-.082,0],.024,brass,k.brass,8,.02,true)
  })
}

// A wall-mounted test loop on the service side of the dining corridor.
// Centreline dimensions join exactly at tangencies, including the two
// sweeps into the drained drop and the tap to the pressure gauge.
export function riser(g:Joinery,s:Survey) {
  const red=0x864233, trim=0x6d6356
  // Include the outside of the valve wheel and the stop nut.
  solid(g,s,'pantry:riser',-.009,.183,.612,.298,0,2.078)
  solid(g,s,'pantry:pipe',-.197,.131,.167,.182,2.078,3.895)
  g.rod([-.197,.037,.132],[-.197,3.9,.132],.06,red,k.steel,12)
  g.rod([.213,.012,.132],[.213,1.717,.132],.035,0x9a6743,k.steel,10)
  const bend:V[] = [[-.197,1.849,.132],[.081,1.849,.132]]
  for(let j=1;j<=10;j++) {
    const u=j*Math.PI/20
    bend.push([.081+.132*Math.sin(u),1.717+.132*Math.cos(u),.132])
  }
  bend.push([.213,1.593,.132])
  cable(g,bend,.037,red,k.steel,9)
  for(const y of [.034,.793,1.118,1.842,2.739,3.843]){
    g.rod([-.197,y-.032,.132],[-.197,y+.032,.132],.078,trim,k.steel,12,.078,true)
    for(const t of sides) {
      g.rod([-.197,y+t*.025,.132],[-.197,y+t*.035,.132],.083,bronze,k.steel,12,.083,true)
    }
  }
  for(const y of [.301,1.57,3.42]){
    g.box(-.197,y,.044,.217,.052,.089,steel,k.steel)
    g.rod([-.197,y-.014,.132],[-.197,y+.014,.132],.069,steel,k.steel,12,.069,true)
    for(const t of sides)rivet(g,-.197+.088*t,y,.09,.009)
    if(y<2){
      g.box(.213,y,.049,.164,.051,.097,steel,k.steel)
      g.rod([.213,y-.018,.132],[.213,y+.018,.132],.043,bronze,k.steel,9,.043,true)
    }
  }
  g.rod([-.19,.995,.132],[-.19,.995,.302],.029,steel,k.steel,9,.022,true)
  g.rod([-.19,.995,.294],[-.19,.995,.331],.026,brass,k.brass,6,.023,true)
  const wheel=(i:number):V=>{
    const a=i*Math.PI/12
    return [-.19+.112*Math.cos(a),.995+.112*Math.sin(a),.302]
  }
  for(let i=0;i<24;i++){
    g.rod(wheel(i),wheel(i+1),.012,red,k.enamel,7)
    if(i%6===0) g.rod([-.19,.995,.303],wheel(i),.009,red,k.enamel,5)
  }
  g.rod([.036,1.849,.13],[.036,1.849,.229],.015,brass,k.brass,7,.015,true)
  g.rod([.036,1.849,.183],[.036,1.849,.234],.073,dark,k.steel,16,.076,true)
  g.rod([.036,1.849,.234],[.036,1.849,.239],.067,ivory,k.enamel,16,.067,true)
  for(let j=-6;j<=6;j++){
    const a=j*.382
    g.rod([.036+.057*Math.sin(a),1.849+.057*Math.cos(a),.241],
      [.036+.047*Math.sin(a),1.849+.047*Math.cos(a),.241],.0017,dark,k.steel,4)
  }
  g.rod([.036,1.849,.242],[.021,1.881,.242],.0021,red,k.steel,5,.001,true)
  g.front(.036,1.849,.244,.008,.008,dark,k.steel)
  g.box(.213,.072,.132,.109,.144,.119,trim,k.steel)
  g.rod([-.197,1.437,.189],[-.083,1.411,.273],.003,bronze,k.steel,5)
  g.box(-.08,1.327,.273,.093,.166,.003,0xb19e75,k.paint)
  g.sign('u2:inspect',-.08,1.327,.276,.091,.16,118,198,k.print)
}
