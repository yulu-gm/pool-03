import { type Joinery,type V,k } from '../../../../galleria/kit.ts'
import { lockerHardware } from '../../concourse/hides.ts'
import type { Hide } from '../../plan.ts'
import { both, rounded, alloy, ivory, ink, coal, bone, rivet } from '../../concourse/hardware.ts'
import { prep } from './prep.ts'

// Each punched tab is still attached along its shoulders. The folded
// sheet, not the 39 mm deep return at the hinge, forms the sight line.
function vents(g:Joinery,low:number,high:number,paint:number) {
  const z=.018,th=.0015
  for(let row=0;row<6;row++){
    const y=low+(high-low)*(row+1)/6
    const slats=[
      [-.159,0],[-.155,.55],[-.148,.91],[-.137,1],[.137,1],[.148,.91],[.155,.55],[.159,0]
    ]
    for(let j=1;j<slats.length;j++){
      const p=(i:number,d:number):V[]=>{
        const [x,s]=slats[i]
        return [[x,y-.016+.002*s,z+.011*s+d],[x,y-.012+.002*s,z+.011*s+d],
          [x,y-.004,z+.002*s+d],[x,y,z+d]]
      }
      const a=p(j-1,0), b=p(j,0), c=p(j-1,-th), d=p(j,-th)
      for(let q=1;q<4;q++){
        g.panel(a[q-1],b[q-1],b[q],a[q],paint,k.enamel)
        g.panel(d[q-1],c[q-1],c[q],d[q],q===2?0x677566:paint,k.enamel)
      }
      g.panel(c[0],d[0],b[0],a[0],0x61665c,k.steel)
      if(row<5)g.panel(a[3],b[3],d[3],c[3],paint,k.enamel)
    }
  }
}

export function lockerLeaf(g:Joinery,t:number,id:string){
  const usher=id==='film-coat', paint=usher?0x729186:0x899884
  g.place(-t*.272,0,0,0,()=>{
    // Continuous stiles and folded back flanges with a separate stiffener
    // on the latch side. The front and rear skins meet at the slot ends.
    for(const q of both) {
      const x=q*.2135
      g.box(x,1.127,.01725,.109,1.942,.0015,paint,k.enamel)
      g.box(q*.267,1.127,-.0015,.002,1.942,.036,paint,k.enamel)
      g.box(q*.261,1.127,-.0185,.01,1.939,.002,paint,k.enamel)
      g.box(q*.224,1.123,.011,.018,1.888,.011,0x65786b,k.enamel)
      g.box(q*.224,1.123,.004,.013,1.888,.003,paint,k.enamel)
    }
    for(const [low,high] of [[.156,.331],[.514,1.61],[1.801,2.098]]){
      g.box(0,(low+high)*.5,.01725,.318,high-low,.0015,paint,k.enamel,51)
    }
    for(const y of [.157,2.097])g.box(0,y,-.0015,.532,.002,.036,paint,k.enamel)
    vents(g,.331,.514,paint)
    // Centre the third opening at the hidden eye (plinth + 1.531 m).
    vents(g,1.61,1.801,paint)
    // Spot-welded guide, folded catch and two sliding latch rods.
    const shaft=-t*.179
    g.box(shaft,1.132,.001,.068,.217,.03,0x525d55,k.enamel)
    g.box(shaft,1.132,-.015,.054,.19,.002,alloy,k.steel)
    for(const q of both){
      const a=1.132+q*.054,b=q<0?.159:2.093
      g.rod([shaft,a,-.002],[shaft,b,-.002],.005,alloy,k.steel,8)
      g.box(shaft,b-q*.094,.006,.032,.026,.021,paint,k.enamel)
    }
  })
  lockerHardware(g,t,usher?3:7,.018)
}

// Both tables preserve the clearance envelope of the original crawl rig.
// Food preparation uses bent stainless steel. The portrait studio fitted a
// fluorescent proof reader in the same bench section with a maple surround.
export function worktable(g:Joinery,h:Hide) {
  const proof=h.id==='proof-table'
  const metal=proof?0x766151:0x918f83
  const wood=proof?k.wood:k.stainless
  for(const q of both){
    const x=1.178*q
    for(const t of both){
      const z=t*.554
      g.box(x,.552,z,.114,.92,.106,metal,wood)
      g.box(x,.116,z,.125,.127,.118,0x4a4940,k.steel)
      g.rod([x,0,z],[x,.069,z],.061,ink,k.rubber,8,.055,true)
      g.rod([x,.341,z],[x-.535*q,.953,z],.031,metal,k.stainless,5)
      g.box(.838*q,.886,t*.58,.627,.203,.081,metal,wood)
      g.place(q*.813,.861,t*.6205,t<0?Math.PI:0,()=>{
        g.rod([0,0,0],[0,0,.003],.024,alloy,k.steel,14,.023,true)
        g.rod([0,0,.003],[0,0,.012],.017,alloy,k.stainless,6,.016,true)
        g.front(0,0,.0126,.021,.003,ink,k.steel)
      })
    }
    g.box(x,.361,0,.089,.057,1.058,metal,wood)
    g.box(x,.976,0,.122,.08,1.191,metal,wood)
    g.box(0,.957,q*.579,2.347,.107,.073,metal,wood)
    g.place(0,.949,.617*q,q<0?Math.PI:0,()=>{
      g.box(0,0,0,.272,.062,.009,ink,k.enamel)
      g.sign('f2:'+h.id,0,0,.006,.262,.048,219,46,k.print)
    })
  }
  rounded(g,0,1.058,0,2.476,.084,1.26,.027,proof?0xaa7c51:0xa4a392,wood,.006)
  if(proof){
    rounded(g,0,1.139,.044,1.128,.078,.789,.022,0x5a564a,k.steel)
    g.flat(-.524,.524,-.308,.396,1.18,0xf7e1b7,k.bulb,false,1.28)
    g.lamp(0,1.193,.046,0xffe6b9,.211,.277,0)
    // Two slides and a fixed stop hold the hinged print carrier.
    // The last 11 cm of the rail are over the maple front of the table.
    for(const sign of both){
      const t=sign*.313
      g.box(t,1.143,.451,.048,.086,.121,0x544e47,k.steel)
      g.box(t,1.188,.362,.052,.016,.309,alloy,k.stainless)
      g.box(t,1.197,.362,.016,.006,.306,coal,k.rubber)
      g.box(t,1.205,.51,.051,.027,.019,0x453e37,k.steel)
      rivet(g,t,1.153,.512,.006)
      g.box(t,1.191,-.146,.036,.026,.055,ink,k.rubber)
    }
    for(const q of both){
      g.box(.834*q,1.149,0,.398,.096,.597,q>0?0x743a32:0x4c6a69,k.vinyl)
      g.box(.834*q,1.204,0,.376,.024,.561,bone,k.paint)
      g.box(.832*q,1.225,0,.398,.018,.597,0x795544,k.wood)
    }
    for(const t of [-1,1]){
      const x=t*.836
      g.panel([x-.154,1.235,.197],[x+.154,1.235,.197],[x+.154,1.235,-.197],[x-.154,1.235,-.197],
        ivory,k.print,undefined,g.card('f2:album',224,286))
    }
    g.rod([-.454,1.18,.009],[-.454,1.215,.009],.063,coal,k.rubber,16,.051,true)
    g.rod([-.454,1.215,.009],[-.454,1.239,.009],.043,ink,k.rubber,16,.043,true)
  }else{
    prep(g)
  }
}

// Rotation axis through the hinge pins, local Y up the long edge of the
// cradle. When flat the entire back of the proof is over the diffuser.
export function proofCarrier(g:Joinery) {
  g.box(0,.237,-.001,.598,.465,.014,0x625f54,k.steel)
  g.box(0,.237,.007,.572,.444,.003,0xdecda4,k.paint)
  for(const q of both){
    const x=q*.296
    g.box(x,.237,.003,.012,.468,.022,alloy,k.stainless)
    g.box(0,.237+q*.227,.007,.586,.011,.013,alloy,k.stainless)
    g.rod([x-q*.013,0,0],[x+q*.026,0,0],.016,0x5f5445,k.brass,16,.016,true,true)
    g.rod([x+q*.026,0,0],[x+q*.033,0,0],.009,alloy,k.stainless,12,.008,true,true)
    for(const v of [.023,.452])rivet(g,q*.28,v,.011,.005)
    g.box(q*.271,.044,.011,.023,.013,.005,0x6c4535,k.enamel)
  }
  g.box(0,.476,0,.108,.032,.025,0x514639,k.rubber)
  for(let j=-3;j<=3;j++)g.box(j*.012,.48,.013,.004,.017,.005,0x77684d,k.rubber)
}
