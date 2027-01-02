import { PlaneGeometry } from 'three'
import type { Kit } from '../../shared/kit'
import { api as a, paint, side, pi, small, screw, out, turned, rng, label } from './shop'
import { memo, drape, stockForm } from './paper'
import { moved, rub, glaze, tape } from './occupation/wear'

function tack(k:Kit,x:number,y:number,z:number,i:number){
  const col=[a.brass,a.red,a.lake,a.key][i%4]
  k.cyl(x,y,z-.002,.00135,.016,small(a.iron),6,out)
  turned(k,[x,y,z],[[.008,.0002],[.008,.0022],[.0042,.0043],[.0042,.0098],[.0076,.011],[.0076,.013],[.0063,.014],[0,.0141]],small(col),10,out)
}

function returns(k:Kit){
  // A manila wallet of tear-offs. One carbon copy protrudes; the top
  // fold is taped over the last receipt, the torn end curling out.
  const x=1.381,y=1.447,z=.197
  const gum=small(paint('paper',0xbb9967,.76))
  k.box(x,y+.048,z+.001,.336,.375,.0018,a.manila)
  k.box(x,y+.153,z+.0042,.285,.32,.004,a.paper)
  const slip=new PlaneGeometry(.283,.174)
  const uv=slip.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setY(j,1-(1-uv.getY(j))*.174/.319)
  k.mesh(slip,x,y+.225,z+.0067,{...a.paper,color:0xffffff,mark:stockForm(1),shadow:false,density:0})
  k.box(x,y,z+.0075,.332,.28,.0015,a.manila)
  k.box(x,y+.134,z+.0087,.336,.019,.0014,gum)
  k.print(x,y+.039,z+.009,.157,.051,label('CITY PARKS','','#d9d1ae','#3f4136',91,29))
  for(const s of side){
    k.box(x+s*.163,y,z+.004,.004,.277,.006,gum)
    k.box(x+s*.158,y-.007,z+.0087,.009,.263,.0014,gum)
    tack(k,x+s*.145,y+.201,z+.0021,2)
  }
  k.box(x,y+.141,z+.0092,.062,.098,.002,gum,[0,0,-.018])
  k.box(x+.002,y+.085,z+.012,.061,.018,.0018,gum,[.286,0,-.018])
  k.box(x+.002,y+.073,z+.017,.058,.012,.0016,gum,[.59,0,-.018])
}

// Local +Z faces the player immediately after an unexplained return
// on stair E. The six postings keep their whitebox order. The transfer
// memo and the signal pilot can both be read from the same side.
export function postings(b:Kit){
  b.group(-.12,0,9.067,0,k=>{
    const iron=small(a.iron)
    for(const s of side){
      k.box(0,1.531+s*.464,.189,3.671,.029,.022,small(a.oak))
      k.box(0,1.531+s*.446,.196,3.608,.005,.009,iron)
      k.box(1.821*s,1.531,.189,.029,.899,.022,small(a.oak))
      k.box(1.805*s,1.531,.196,.006,.886,.009,iron)
      for(const t of side)screw(k,1.82*s,1.531+t*.421,.2,.0056,a.brass)
      k.box(s*2.508,1.24,-.1183,.015,2.178,.0034,iron)
      k.box(s*2.543,1.247,0,.007,2.182,.222,small(a.stone))
      for(const y of [.222,1.024,2.174])k.group(s*2.5465,y,0,s*pi/2,q=>screw(q,0,0,0,.0061))
      // Floor brackets return around the cove instead of projecting
      // beyond the original footprint of the panel.
      for(const t of side){
        k.group(0,0,t*.1295,t>0?0:pi,q=>{
          q.box(2.406*s,.069,.0018,.172,.106,.0036,iron)
          for(const j of side)screw(q,2.406*s+j*.062,.059,.0036,.0073,a.steel)
        })
      }
    }
    // Trim broken at the oak rail and corkboard. The veneer sheets
    // have creep gaps along the same panel lines on the opposite side.
    for(const s of side)for(const [lo,hi]of [[.154,.7665],[.8355,1.049],[2.013,2.3415]]){
      k.box(s*.774,(lo+hi)/2,.1176,.0028,hi-lo,.0014,small(a.stone))
    }
    const face=.197
    // The fasteners pierce each sheet at an offset in the rotated
    // paper frame. Keep the pins outside the headings on the old memo.
    const notices=[
      [stockForm(0),-1.398,1.61,.306,.398,-.041],
      [stockForm(1),-.891,1.493,.35,.452,.018],
      [memo,-.3,1.602,.367,.469,-.018],
      [stockForm(3),.189,1.447,.285,.373,.062],
      [stockForm(2),.734,1.612,.321,.407,-.012]
    ] as const
    const rand=rng(8712)
    k.print(.407,1.622,face+.0005,.099,.261,moved,0,glaze)
    k.print(1.342,1.765,face+.0005,.297,.152,tape,0,glaze)
    for(const [i,[mark,x,y,w,h,angle]]of notices.entries()){
      drape(k,[x,y,face+.00135],w,h,mark,[0,0,angle],.009+rand()*.012,true)
      for(const s of side){
        const dx=(w*.5-.022)*s,dy=h*.5-.018
        tack(k,x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle),face+.00157,i?i:3)
      }
    }
    returns(k)
    for(const [i,x]of [-1.253,-.911,-.627,-.281,.129,.774,1.119,1.536].entries())
      tack(k,x,i%3===0?1.133+rand()*.047:1.902+rand()*.027,face+.00026,i+3)
    // One set of staple scars where a schedule was recently moved.
    k.group(0,0,-.117,pi,q=>{
      q.print(.984,1.62,.0009,.562,.744,tape,0,glaze)
      q.print(-1.637,.832,.0191,.43,.028,rub[0],0,glaze)
      for(const s of side)q.box(.774*s,1.275,.0008,.003,2.097,.0024,small(a.stone))
    })
  })
}
