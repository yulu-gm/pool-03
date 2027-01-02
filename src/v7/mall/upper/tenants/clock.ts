import { k, PI, sin, cos, TAU } from '../../../../galleria/kit.ts'
import { type Fit, sides, brass, black, buff, belt, chalk, steel, grey } from '../../shops/millwork.ts'
import { cable } from '../../concourse/hardware.ts'
import { print } from './fixtures.ts'

// Clock-in cards for the two service shifts. Each card is in one of the
// two pockets, depending on whether that worker is on duty.
export function timeCards(f:Fit) {
  const {g}=f
  g.place(-24.3,0,-11,-PI/2,()=>{
    f.solid('time-clock',0,.14,.563,.28,2.116,1.152)
    const blue=0x526a66
    g.box(0,1.54,.035,.565,.827,.056,0x77563c,k.wood,61)
    g.box(0,1.557,.12,.502,.759,.134,belt,k.steel)
    g.box(0,1.554,.184,.479,.716,.063,blue,k.enamel)
    g.box(0,1.305,.217,.453,.197,.082,0x51605f,k.enamel)
    g.box(0,1.385,.258,.441,.018,.055,brass,k.brass)
    g.box(0,1.31,.263,.205,.086,.018,grey,k.steel)
    print(g,'time',0,1.312,.274,.186,.071,164,64)
    g.box(0,1.413,.241,.211,.017,.033,black,k.rubber)
    g.box(.018,1.487,.24,.133,.153,.007,buff,k.cloth)
    print(g,'card',.018,1.484,.245,.129,.142,128,144)
    for(const s of sides) {
      g.box(s*.101,1.433,.238,.034,.054,.037,steel,k.stainless)
      g.rod([s*.168,1.31,.257],[s*.168,1.31,.273],.023,steel,k.stainless,12,.021,true)
      g.rod([s*.168,1.31,.274],[s*.168,1.31,.279],.014,s>0?0x9b5137:0x313e32,k.enamel,10,.014,true)
    }
    g.rod([0,1.732,.206],[0,1.732,.245],.17,black,k.enamel,28,.167,true,true)
    g.rod([0,1.732,.246],[0,1.732,.251],.157,steel,k.stainless,28,.157,true,true)
    print(g,'clock',0,1.732,.253,.307,.307,188,188)
    for(let j=0;j<2;j++) {
      const a=j===0?TAU/6:-TAU*5/72
      const len=j===0?.107:.072
      g.rod([0,1.732,.254],[sin(a)*len,1.732+cos(a)*len,.254],j===0?.0036:.006,0x272d28,k.enamel,5)
    }
    g.rod([0,1.732,.253],[0,1.732,.264],.009,brass,k.brass,8,.007,true)
    g.rod([0,1.732,.263],[0,1.732,.267],.151,0xc8d5d2,k.glass,32,.151,true)
    g.box(.105,1.109,.041,.104,.166,.08,steel,k.steel)
    cable(g,[[.102,1.12,.042],[.102,1.058,.061],[.138,1.028,.079],[.256,1.025,.079],
      [.296,1.085,.082],[.296,1.233,.085],[.274,1.277,.095],[.227,1.292,.094]],.008,black,k.rubber)
    // Twin steel pockets. Folded top edges keep every card visible above the next.
    for(const side of sides) {
      const x=side*.532
      f.solid('pockets',x,.081,.345,.162,2.183,.89)
      g.box(x,1.528,.029,.356,1.374,.058,grey,k.steel)
      for(const t of sides)g.box(x+t*.172,1.528,.077,.022,1.38,.11,blue,k.steel)
      g.box(x,2.123,.062,.313,.126,.019,blue,k.enamel)
      print(g,side>0?'in':'out',x,2.132,.073,.239,.088,156,58)
      for(let j=0;j<9;j++){
        const y=1.901-.115*j
        g.box(x,y,.091,.316,.089,.068,blue,k.enamel)
        g.box(x,y+.038,.124,.318,.018,.026,steel,k.stainless)
        g.box(x-.102,y-.006,.131,.082,.048,.016,brass,k.brass)
        g.front(x-.102,y-.006,.14,.067,.029,buff,k.paint)
        g.front(x-.102,y-.006,.141,.033,.006,grey,k.enamel)
        const used=(j%3===1||j===3||j===8)?1:-1
        if (side!==used)continue
        const raised=j===0?.019:0
        g.box(x+.047,y+.065+raised,.104,.153,.108,.006,j%2?chalk:buff,k.paint)
        print(g,'roster'+j,x+.047,y+.078+raised,.108,.147,.047,112,36)
      }
    }
  })
}
