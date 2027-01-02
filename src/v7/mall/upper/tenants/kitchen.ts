import { k, PI, type Joinery } from '../../../../galleria/kit.ts'
import { type Fit, sides, black, buff, belt, chalk, steel, grey, sea, garnet } from '../../shops/millwork.ts'
import { cable } from '../../concourse/hardware.ts'
import { print, sheet } from './fixtures.ts'
import { hides } from '../plan.ts'

const casing=0x9c9e93, dark=0x494c48
function fridge(f:Fit,x:number,i:number){
  const {g}=f
  g.place(x,0,-7.763,PI,()=>{
    f.solid('chiller',0,.009,1.42,.904,2.078)
    for(const s of sides)for(const t of sides) {
      g.rod([s*.585,0,t*.352],[s*.585,.135,t*.352],.041,steel,k.steel,7)
      g.rod([s*.585,0,t*.352],[s*.585,.031,t*.352],.052,belt,k.rubber,8)
    }
    g.box(0,1.082,-.036,1.42,1.928,.796,casing,k.stainless)
    g.box(0,2.061,-.002,1.421,.034,.886,grey,k.steel)
    g.box(0,1.815,.371,1.417,.372,.083,dark,k.steel)
    g.box(0,1.846,.383,1.409,.386,.081,casing,k.stainless)
    for(let j=0;j<11;j++){
      const y=1.721+j*.024
      g.front(.16,y,.425,.934,.009,black,k.enamel)
      g.box(.16,y+.007,.431,.934,.009,.014,steel,k.steel)
    }
    g.box(-.51,1.838,.428,.258,.144,.023,belt,k.rubber)
    g.front(-.51,1.837,.441,.216,.102,0x292920,k.vitreous)
    print(g,i===3?'tempOff':'temp',-.51,1.837,.443,.204,.082,96,38,i===3?0:.44)
    for(const s of sides) {
      const u=s*.354
      g.box(u,.88,.367,.702,1.509,.041,black,k.rubber)
      g.box(u,.879,.409,.691,1.498,.065,i%3?0xa4a599:casing,k.stainless)
      for(const y of [.359,1.367])g.box(.689*s,y,.425,.035,.141,.086,grey,k.steel)
      g.box(.082*s,.943,.443,.079,.636,.012,dark,k.enamel)
      for(const t of sides)g.rod([.082*s,.941+t*.268,.446],[.082*s,.941+t*.268,.527],.018,mountColour(i),k.steel)
      g.rod([.082*s,.651,.529],[.082*s,1.235,.529],.02,mountColour(i),k.stainless,9,.02,true)
    }
    if(i===1){
      g.box(.386,1.206,.444,.233,.327,.007,buff,k.cloth)
      print(g,'roster',.386,1.205,.449,.227,.319,190,268)
      for(const t of sides) {
        const u=.386+t*.083
        g.rod([u,1.342,.449],[u,1.342,.467],.016,t===1?sea:garnet,k.resin,8,.016,true)
      }
    }
  })
}
const mountColour=(i:number)=>i===1?0x83775e:steel

function hood(g:Joinery,x:number,i:number){
  g.place(x,0,-10.85,0,()=>{
    g.box(0,3.2,0,.65,1.396,.59,casing,k.stainless,15)
    for(const y of [2.634,3.367,3.846]) {
      g.box(0,y,0,.672,.027,.617,grey,k.steel)
      for (const s of sides)for (const t of sides)g.rod([s*.302,y,t*.304],[s*.302,y,t*.313],.007,steel,k.steel,6,.006,true)
    }
    g.box(0,2.445,0,1.15,.228,1.042,casing,k.stainless,31)
    g.flat(-.573,.573,-.518,.518,2.33,dark,k.steel,true)
    for(const t of sides) {
      g.box(.556*t,2.247,0,.04,.16,1.042,casing,k.steel)
      g.box(0,2.246,t*.473,1.072,.161,.098,casing,k.stainless)
      g.box(0,2.214,t*.421,1.063,.043,.036,dark,k.steel)
      for(let j=0;j<13;j++)g.box(t*.252,2.316,-.342+.056*j,.47,.028,.027,0x726c5a,k.stainless)
    }
    g.box(0,2.301,0,.068,.061,.816,casing,k.stainless)
    g.box(0,2.228,.404,.997,.046,.09,grey,k.steel)
    g.flat(-.466,.466,.365,.44,2.204,0xffedc7,i===1?k.enamel:k.bulb,true,1.32)
    if(i!==1)g.lamp(0,2.193,.404,0xffdfb7,.42,.438,-2)
    if(i<2) {
      g.box(0,2.228,-.404,.997,.046,.09,grey,k.steel)
      g.flat(-.466,.466,-.44,-.365,2.204,0xe4f4ef,k.bulb,true,1.19)
      g.lamp(0,2.193,-.404,0xe0efed,.287,.438,-2)
    }
  })
}

// Folded stainless wall rack. Two slots carry the cleats, a returned
// front lip keeps the trays on the shelf above the wet cleaning zone.
function rack(f:Fit) {
  const {g}=f
  g.place(-24.1,0,-10.968,PI/2,()=>{
    f.solid('rack',0,.186,3.16,.372,2.225,1.338)
    // Keep all three support arms and stays clear of the light housings.
    for(const x of [-1.484,-.22,1.445]){
      g.box(x,1.797,.013,.061,.917,.026,grey,k.steel)
      for(const y of [1.387,1.724,2.214]){
        g.rod([x,y,.026],[x,y,.038],.013,steel,k.stainless,6,.013,true)
        g.front(x,y,.0385,.014,.002,black,k.steel)
      }
      g.box(x,1.622,.18725,.038,.033,.3265,steel,k.stainless,47)
      g.rod([x,1.439,.021],[x,1.624,.304],.018,grey,k.steel,6)
    }
    g.box(0,1.659,.191,3.144,.041,.359,casing,k.stainless)
    g.box(0,1.683,.367,3.151,.033,.014,steel,k.stainless)
    g.box(0,1.715,.034,3.139,.082,.014,steel,k.stainless)
    for(const x of [-.893,.817]){
      g.box(x,1.6115,.177,1.067,.054,.113,casing,k.enamel,47)
      g.flat(x-.494,x+.494,.134,.223,1.582,0xe7eadb,k.bulb,true,1.31)
      g.lamp(x,1.568,.177,0xe4ebe0,.276,.479,-2)
    }
    for(let i=0;i<3;++i){
      const x=-1.285+i*.316
      g.lathe(x,.202,[[1.68,.107],[1.696,.118],[1.965,.117],[1.976,.125],[1.983,.125],
        [1.985,.112],[1.985,.002]],i===1?0xbbb397:chalk,k.resin,16)
      g.rod([x,1.976,.202],[x,1.998,.202],.129,i===1?garnet:sea,k.enamel,16,.13,true)
      // Adhesive tape follows the same chords and taper as the tub.
      const uv=g.card('t2:tub'+i,148,64)
      const point=(j:number,y:number):[number,number,number]=>{
        const a=(j-2)*PI/8,r=.119-.001*(y-1.696)/.269
        return [x+r*Math.sin(a),y,.202+r*Math.cos(a)]
      }
      const u=(j:number)=>uv[0]+(uv[2]-uv[0])*j/4
      for(let j=0;j<4;j++)g.panel(point(j,1.812),point(j+1,1.812),point(j+1,1.892),point(j,1.892),
        0xffffff,k.print,undefined,[u(j),uv[1],u(j+1),uv[1],u(j+1),uv[5],u(j),uv[5]])
    }
    for(const [i,count] of [4,3].entries())for(let j=0;j<count;j++){
      const x=.097+i*.529, y=1.686+j*.044
      g.box(x,y,.19,.422,.017,.271,grey,k.steel)
      g.box(x,y+.02,.19,.461,.031,.293,casing,k.stainless)
      g.box(x,y+.036,.19,.472,.008,.302,steel,k.steel)
      g.flat(x-.216,x+.216,.061,.325,y+.041,0x575449,k.steel)
    }
    // Covered supply box and conduit, supported saddles every 800 mm.
    g.box(1.146,1.89,.067,.203,.34,.128,0x777972,k.enamel)
    g.box(1.146,1.89,.135,.185,.309,.018,steel,k.steel)
    g.box(1.146,1.946,.15,.118,.143,.019,belt,k.rubber)
    for(const t of sides)g.box(1.146+t*.027,1.94,.169,.035,.068,.022,garnet,k.enamel)
    g.rod([1.146,2.05,.046],[1.146,3.9,.046],.016,grey,k.steel,9)
    for(const h of [2.17,2.97,3.761])g.box(1.146,h,.032,.075,.027,.067,steel,k.stainless)
    g.box(1.119,1.734,.06,.022,.178,.018,belt,k.rubber)
  })
}

// Sink and spillboard share the scullery island. The rim is assembled
// around a real cavity rather than drawing a rectangle over a solid top.
function scullery(f:Fit) {
  const {g}=f
  const w=5.71, z=-13.94
  f.solid('wash',-20.628,z,w,.911,.96)
  g.place(-20.628,0,z,0,()=>{
    for (const x of [-2.733,-.736,.736,2.733])for(const t of sides){
      g.rod([x,.04,.388*t],[x,.911,.388*t],.028,steel,k.stainless,8)
      g.rod([x,0,.388*t],[x,.047,.388*t],.036,grey,k.rubber,8)
    }
    // Split the lower shelf around the two waste drops. The back and
    // front rails are continuous, with clearance for the union nuts.
    g.box(0,.186,.106,5.54,.048,.511,steel,k.stainless,61)
    g.box(0,.186,-.332,5.54,.048,.059,steel,k.stainless,62)
    g.box(0,.186,-.226,.806,.048,.153,steel,k.stainless,60)
    for(const s of sides)g.box(s*1.66,.186,-.226,2.22,.048,.153,steel,k.stainless,60)
    g.box(0,.919,.398,w,.082,.115,casing,k.stainless)
    g.box(0,.919,-.369,w,.082,.173,casing,k.stainless)
    for (const s of sides) {
      g.box(s*1.782,.919,.029,2.146,.082,.623,casing,k.stainless)
      g.box(.683*s,.786,.029,.052,.344,.619,steel,k.stainless)
      g.box(.338*s,.601,.029,.655,.034,.595,0x72746a,k.stainless)
      g.rod([.34*s,.618,.029],[.34*s,.621,.029],.065,dark,k.steel,10,.065,true)
      g.rod([.34*s,.621,.029],[.34*s,.625,.029],.051,steel,k.steel,10,.051,true)
      g.box(.346*s,.742,-.272,.654,.267,.021,steel,k.stainless)
      g.box(.346*s,.742,.329,.654,.267,.023,steel,k.stainless)
      // Bottle strainer, slip joints and 55 mm waste with a swept trap.
      // The exposed heel is kept clear of the bottom shelf for cleaning.
      const x=.34*s,u=.477*s
      g.lathe(x,.031,[[.507,.029],[.524,.046],[.565,.055],[.565,.066],[.584,.066]],steel,k.stainless,10)
      cable(g,[[x,.517,.031],[x,.379,.031],[s*.345,.348,.031],[s*.36,.328,.031],
        [s*.383,.313,.031],[s*.41,.308,.031],[s*.435,.313,.031],[s*.457,.328,.031],
        [s*.472,.349,.031],[u,.379,.031],[u,.405,.031],[u,.427,.023],
        [u,.441,.004],[u,.445,-.02],[u,.445,-.166],[u,.44,-.19],[u,.429,-.209],
        [u,.409,-.222],[u,.388,-.226],[u,0,-.226]],.0275,0x8f8c7d,k.stainless,9)
      for(const [a,h,z] of [[x,.488,.031],[u,.391,.031],[u,.319,-.226]]){
        g.lathe(a,z,[[h-.013,.027],[h-.011,.035],[h+.011,.035],[h+.014,.027]],grey,k.steel,8)
      }
      g.lathe(u,-.226,[[0,.064],[.012,.064],[.018,.038],[.038,.034],[.041,.027]],dark,k.steel,10)
      for(let j=0;j<11;j++) g.box(s*(.774+.047*j),.965,.024,.016,.01,.558,casing,k.stainless)
    }
    g.box(0,.786,.029,.038,.344,.62,steel,k.stainless)
    g.box(0,.741,.366,1.386,.28,.041,casing,k.steel)
    g.box(0,.741,-.346,1.386,.28,.041,casing,k.steel)
    f.solid('tap',0,-.158,.29,.461,1.531,.96)
    g.rod([0,.961,-.335],[0,1.021,-.335],.053,steel,k.stainless,10,.047,true)
    for(const t of sides){
      g.rod([0,.992,-.335],[.147*t,.992,-.335],.023,steel,k.stainless)
      g.rod([.122*t,.994,-.335],[.122*t,1.057,-.335],.023,steel,k.stainless,8,.024,true)
      g.rod([.122*t,1.056,-.335],[.122*t,1.061,-.335],.022,t>0?0x425974:garnet,k.enamel,8,.022,true)
    }
    cable(g,[[0,1.008,-.335],[0,1.406,-.335],[0,1.468,-.318],[0,1.508,-.276],[0,1.531,-.215],[0,1.521,-.146],[0,1.487,-.108],[0,1.429,-.083],[0,1.385,-.081]],.017,steel,k.stainless,10)
    g.rod([0,1.401,-.081],[0,1.355,-.081],.028,steel,k.stainless)
    for(let i=0;i<2;i++){
      const x=1.593+i*.533
      for(let j=0;j<4+i;j++)g.lathe(x,.014,[[.96+j*.028,.076],[.972+j*.028,.077],[.998+j*.028,.128],[.994+j*.028,.131],[.985+j*.028,.117],[.976+j*.028,.067],[.976+j*.028,0]],chalk,k.resin,13)
    }
    for(let i=0;i<4;i++){
      g.box(-1.835,.97+i*.027,.028,.642,.02,.42,i%2?dark:sea,k.enamel)
      g.box(-1.835,.9835+i*.027,.028,.617,.007,.396,0x647d78,k.enamel)
    }
    g.box(2.481,1.032,.034,.264,.144,.448,grey,k.steel)
    for(let j=0;j<7;j++)g.rod([2.417+(j%3)*.059,1.076,.102-j*.022],[2.423+(j%3)*.068,1.191+j*.004,.129-j*.043],.01,steel,k.stainless,6,.012,true)
    for(let i=0;i<3;i++){
      const x=-1.34-.487*i
      g.lathe(x,0,[[.211,.165],[.427,.164],[.434,.176],[.449,.172],[.455,.12],[.459,.02]],casing,k.stainless,12)
      for(const s of sides)g.box(x+.182*s,.387,0,.056,.016,.124,grey,k.steel)
    }
    g.box(-2.541,1.059,.018,.148,.198,.098,buff,k.resin)
    g.box(-2.541,1.188,.018,.086,.06,.076,sea,k.resin)
    print(g,'clean',-2.541,1.054,.069,.114,.143,80,100)
    sheet(g,'grillSlip',1.542,.961,.291,.075,.09,80,96)
  })
}

export function* kitchen(f:Fit) {
  const table=hides.find(h=>h.id==='kitchen-prep')!
  f.solid('griddle',table.x-.762,table.z-.02,.691,.904,1.417,1.10)
  for(let j=0;j<4;j++)fridge(f,-23.182+j*1.481,j)
  yield
  for(let j=0;j<3;j++)hood(f.g,-21.62+j*1.17,j)
  scullery(f)
  rack(f)
  yield
}
