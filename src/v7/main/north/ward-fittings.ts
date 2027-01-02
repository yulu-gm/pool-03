import type { Kit } from '../../shared/kit'
import { api as a, barrel, label, out, pi, round, side, small, screw } from '../craft/shop'
import { graphite, pale, mint } from './ceiling'
import { oxide, rub, socket } from './wear'

// Cable trunk below the window sill serves all three treatment positions.
// Each length has a slip cover at the butt, a duplex and a spare knockout.
function trunk(k:Kit,flip:number){
  const y=1.226
  k.box(0,y,.019,9.143,.139,.038,graphite)
  for(let i=0;i<3;i++){
    const x=(1-i)*3.38*flip
    const w=i===1?3.376:2.875
    const center=x-(i===1?0:Math.sign(x)*.25)
    k.box(center,y,.038,w,.133,.009,round(pale,.002))
    for(const s of side)k.box(center,y+s*.061,.043,w,.007,.006,small(mint))
    k.group(x+.483*flip,y,.042,0,q=>socket(q,false))
    const spare=x+.577*flip
    k.box(spare,y,.045,.089,.126,.007,pale)
    for(const s of side)screw(k,spare,y+.047*s,.0485,.0032)
    k.cyl(x+.516*flip,y+.049,.061,.0033,.002,a.lake,7,out)
  }
  for(const s of side){
    k.box(s*4.576,y,.021,.018,.143,.043,mint)
    k.box(s*1.69,y,.024,.033,.147,.049,pale)
    screw(k,s*1.69,y,.049,.0038)
  }
  const x=4.34*flip
  k.cyl(x,.648,.02,.012,1.058,a.steel,10)
  for(const h of [.176,.387,1.094,1.151]){
    k.cyl(x,h,.02,.017,.025,pale,9)
    if(h===.387||h===1.094)k.box(x,h,.009,.068,.019,.018,a.steel)
  }
}

export function bedServices(b:Kit){
  b.group(0,0,-7.65,0,q=>trunk(q,1))
  b.group(0,0,7.7,pi,q=>trunk(q,-1))
}

// Two former hospital leaves permanently sealed at the meeting stile.
// Flush cover plates replace the removed locksets. No usable handles.
export function wing(k:Kit){
  k.block(0,1.12,.023,1.97,2.24,.182,'sealed-wing')
  k.box(0,1.118,-.014,1.94,2.236,.153,graphite)
  k.box(0,2.213,.071,1.965,.071,.061,mint)
  for(const s of side){
    const x=.457*s
    k.box(.942*s,1.101,.071,.077,2.202,.061,mint)
    k.box(x,1.102,.075,.887,2.165,.031,round(pale,.002))
    for(const y of [.255,1.085,1.909])barrel(k,.902*s,y,.096,.122,.009)
    k.box(x,.175,.093,.831,.258,.005,a.steel)
    for(const u of side)for(const h of [.059,.289])screw(k,x+u*.402,h,.0955,.0042)
    k.box(.152*s,1.063,.094,.108,.247,.007,a.iron)
    k.box(.152*s,1.063,.098,.098,.239,.004,a.steel)
    for(const h of [.961,1.164])screw(k,.152*s,h,.1,.0046)
    if(s<0)rub(k,x+.171,.161,.096,.319,.183)
    else oxide(k,x-.098,.03,.096,.397,.043,2)
  }
  k.box(0,1.093,.093,.047,2.152,.009,a.iron)
  for(const y of [.346,.945,1.727,2.073])screw(k,0,y,.098,.0056)
  k.box(0,1.83,.103,.92,.26,.036,round(a.walnut,.005))
  k.print(0,1.83,.123,.891,.221,label('WARD CLOSED','','#873d30','#efe0ca',203,49))
  for(const s of side)screw(k,s*.412,1.83,.123,.005,a.brass)
  k.box(0,1.462,.101,.252,.252,.013,pale)
  k.box(0,1.462,.11,.205,.055,.007,a.red)
  k.box(0,1.462,.114,.055,.205,.007,a.red)
}
