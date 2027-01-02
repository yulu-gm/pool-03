import { type Joinery,type V,k } from '../../../galleria/kit'
import { DynamicDrawUsage, Mesh, type Group } from 'three'
import { both, bronze, coal, cable, rivet } from '../concourse/hardware'
import { carving, oval, skin } from './carving'

const coat=0x475650, boot=0x241e1a, cuff=0x233331, seam=0x726145

// Sew the shoulder board into the static yoke. The sleeve turns under its
// free end, so it never carries a separate spherical cap round the pivot.
function shoulder(g:Joinery,s:number){
  const board=[
    [.074,.545,.041],[.129,.529,.052],[.183,.505,.058],[.224,.48,.061],[.247,.451,.053]
  ]
  const edge=(i:number,t:number,h=0):V=>{
    const [x,y,w]=board[i]
    return [s*x,y+h,.008+w*t]
  }
  const inset=(i:number,t:number):V=>{
    const [x,y,w]=board[i]
    return [s*x*.69,y-.06,.008+w*t*.86]
  }
  for(let j=1;j<board.length;j++){
    g.panel(edge(j-1,s),edge(j,s),edge(j,-s),edge(j-1,-s),0x394940,k.twill)
    for(const t of both){
      const a=t*s>0?j-1:j,b=t*s>0?j:j-1
      g.panel(edge(a,t,-.014),edge(b,t,-.014),edge(b,t),edge(a,t),0x263932,k.twill)
      g.panel(inset(a,t),inset(b,t),edge(b,t,-.014),edge(a,t,-.014),coat,k.twill)
    }
  }
  const last=board.length-1
  g.panel(edge(last,s,-.014),edge(last,-s,-.014),edge(last,-s),edge(last,s),cuff,k.twill)
  g.panel(inset(last,s),inset(last,-s),edge(last,-s,-.014),edge(last,s,-.014),coat,k.twill)
  g.rod([s*.137,.519,.025],[s*.14,.529,.025],.011,bronze,k.brass,9,.009,true)
}

function lapel(g:Joinery,s:number){
  // Follow the convex chest with short runs. Return the outer edge into
  // the jacket so neither the facing nor the raised piping floats free.
  const inner:V[]=[[.012,.333,.178],[.011,.38,.178],[.012,.43,.169],[.018,.477,.151],[.057,.527,.119]]
  const outer:V[]=[[.018,.333,.176],[.042,.38,.176],[.067,.43,.168],[.083,.476,.154],[.102,.526,.09]]
  const face=inner.map(([x,y,z]):V=>[s*x,y,z])
  const turn=outer.map(([x,y,z]):V=>[s*x,y,z])
  const lining=turn.map(([x,y,z]):V=>[x+s*.004,y,z-.038])
  for(let j=1;j<face.length;j++){
    const a=s>0?j-1:j,b=s>0?j:j-1
    g.panel(face[a],turn[a],turn[b],face[b],0x283b34,k.twill)
    g.panel(turn[a],lining[a],lining[b],turn[b],cuff,k.twill)
  }
  cable(g,turn,.003,0x687259,k.cloth,6)
}

export function smock(g:Joinery){
  // +Z is forward. The origin sits between the hip pivots.
  skin(g,[[.053,.183,.122,0,.011],[.117,.178,.127,.002,.008],
    [.147,.19,.132,.009,.012,0,.01],[.169,.178,.127,.013,.009,0,-.004],
    [.195,.184,.134,.014,.009,0,-.018],[.242,.179,.137,.015,.006],
    [.292,.183,.141,.016,.005],[.367,.195,.146,.014,.005],
    [.411,.207,.14,.012,.005],[.463,.215,.119,.011,.005],[.492,.189,.105,.008,.004],
    [.523,.14,.092,.003,.005],[.55,.079,.065],[.561,.001,.001]],coat,k.twill,36,8)
  for (const s of both){
    g.place(s*.107,.326,.133,s*.464,()=>{
      g.box(0,0,-.004,.099,.118,.037,0x394840,k.twill)
      g.box(0,.046,.017,.103,.034,.009,coat,k.twill)
      rivet(g,0,.04,.022,.007)
      if(s===1) {
        g.box(.009,.088,-.006,.074,.038,.026,0x2d3931,k.vinyl)
        g.box(.009,.088,.009,.071,.032,.005,0xb7a881,k.resin)
        for(let i=0;i<3;i++)g.front(.008,.094-i*.006,.012,.046-.003*i,.0023,0x4a3629,k.enamel)
        g.box(.009,.109,-.009,.014,.019,.019,bronze,k.brass)
      }
    })
    shoulder(g,s)
    lapel(g,s)
  }
  const line=[.16,.166,.169,.171,.164,.151]
  for(let j=1;j<line.length;j++){
    const y=.17+(j-1)*.06
    g.panel([-.016,y,line[j-1]],[.015,y,line[j-1]],[.015,y+.06,line[j]],[-.016,y+.06,line[j]],0x405148,k.twill)
  }
  for(let j=0;j<5;j++) {
    const y=.177+j*.06,z=line[j]+.005
    g.rod([0,y,.126],[0,y,z],.007,0x816d4c,k.brass,9,.008,true)
  }
  cable(g,line.map((z,i):V=>[-.015,.17+i*.06,z]),.0025,cuff,k.twill,5)
  for(const s of both)g.rod([s*.038,.538,.032],[s*.04,.693,.078],.029,0xa88765,k.wood,9,.026,true)
  g.lathe(0,.03,[[.495,.101],[.539,.107],[.565,.101],[.576,.089],[.62,.079],[.656,.066]],cuff,k.twill)
}

// Keep the belt fixed to the pelvis. The hem has its own sweep over each
// leg, so a high knee raises a fold of fabric instead of crossing a rigid
// cylinder. All vertices and backing stores are allocated only once.
export function tunic(g:Joinery){
  skin(g,[[-.118,.239,.168,.002,.006],[-.106,.239,.17,.002,.008],
    [-.04,.236,.164,.002,.009],[.023,.225,.163,0,.008],[.08,.21,.142,0,.005],
    // Return the waistband under the moving smock. A pitched torso can
    // otherwise expose the inside of the belt behind the free arm.
    [.117,.202,.147],[.132,.201,.15],[.141,.185,.137],[.14,.108,.079]],coat,k.twill,40,9)
  skin(g,[[-.12,.237,.165,.002,.006],[-.112,.241,.171,.002,.006]],0x344238,k.twill,44,9)
  skin(g,[[.061,.221,.165,0,.007],[.073,.222,.163],[.122,.21,.158,.004],[.127,.203,.151,.004]],boot,k.vinyl,44,6)
  g.box(0,.095,.166,.082,.052,.018,bronze,k.brass)
  g.box(0,.095,.176,.062,.033,.006,0x4e3428,k.vinyl)
  for(const s of both)g.place(s*.115,.095,.14,s*.48,()=>g.box(0,0,0,.018,.073,.018,cuff,k.twill))
  cable(g,[[-.023,-.116,.178],[-.023,-.049,.176],[-.021,.004,.165],[-.021,.062,.154]],.004,cuff,k.twill)
}

export function drape(node:Group){
  let base:Float32Array|undefined
  return (left:number,right:number)=>{
    const mesh=node.children[0] as Mesh
    const p=mesh.geometry.getAttribute('position')
    if(!base) {
      base=new Float32Array(p.array)
      if('setUsage' in p)p.setUsage(DynamicDrawUsage)
      mesh.geometry.boundingSphere!.radius+=.24
    }
    for(let i=0;i<base.length;i+=3) {
      const x=base[i],y=base[i+1],z=base[i+2]
      if(y>=.06)continue
      const blend=Math.max(0,Math.min(1,.5+x*4.72))
      const lean=left+(right-left)*blend
      const forward=z>0?Math.max(0,lean):Math.min(0,lean)
      const weight=Math.min(1,Math.abs(z)*10)*Math.min(1,(.06-y)*10)
      p.setXYZ(i/3,x,y+weight*Math.abs(forward)*Math.max(0,-y)*.255,
        z+weight*(.031+Math.max(0,-y)*.826)*forward)
    }
    p.needsUpdate=true
  }
}
export function sleeve(g:Joinery,s:number){
  // Draw-in on the inner edge under the shoulder board, and biased pleats
  // on the compression side of the elbow. The hem rolls under the forearm.
  skin(g,[[-.405,.017,.019,-.015],[-.392,.051,.052,-.01],[-.372,.067,.068,-.006,.006],
    [-.344,.071,.073,0,.008,0,.012*s],[-.329,.066,.064,0,.006,0,.015*s],
    [-.31,.073,.072,.001,.009,0,.013*s],[-.282,.067,.067,0,.007,0,-.007*s],
    [-.267,.072,.07,0,.009,0,-.009*s],[-.23,.068,.07,.002,.006],
    [-.156,.074,.078,.004,.004],[-.122,.077,.081,.004,.004],
    [-.087,.079,.083,0,.005,-s*.004],[-.038,.077,.087,0,.007,-s*.007,-s*.01],
    [-.003,.073,.085,.002,.004,-s*.012,-s*.018],
    [.027,.061,.072,.002,.002,-s*.024,-s*.021],[.047,.043,.055,0,0,-s*.044,-s*.018],
    [.068,.006,.012,0,0,-s*.062]],coat,k.garment,20,5)
  skin(g,[[-.151,.062,.066,.004],[-.15,.08,.083,.004],[-.135,.081,.085,.004],
    [-.134,.063,.065,.004]],seam,k.twill)
}
export function wrist(g:Joinery,s:number){
  skin(g,[[-.285,.047,.045],[-.239,.055,.054,0,.003],[-.22,.062,.059,0,.006],
    [-.201,.057,.054,0,.004,0,.008*s],[-.176,.063,.06,0,.006,0,.013*s],
    [-.126,.065,.061,0,.006],[-.077,.069,.066,0,.007,0,-.014*s],
    [-.055,.066,.063,0,.005,0,-.009*s],[-.03,.073,.067,0,.01,0,.012*s],
    [.01,.064,.061],[.033,.038,.039]],coat,k.garment,16,5)
  skin(g,[[-.301,.034,.034],[-.303,.059,.058],[-.297,.06,.059],[-.239,.062,.061],
    [-.231,.065,.063],[-.226,.054,.053]],cuff,k.twill,16)
  // Old service gloves. The gauntlet sits inside the jacket cuff.
  // Three raised welts cross the back and fade into the knuckles.
  const hide=0x65533f
  skin(g,[[-.422,.016,.043,.022],[-.41,.027,.053,.024,.002],
    [-.378,.032,.057,.026,.002],[-.346,.032,.048,.018],
    [-.33,.032,.041,.012,.005],[-.324,.034,.043,.009,.001],
    [-.319,.032,.041,.007],[-.31,.036,.046,.005,.003],[-.272,.037,.042]],
    hide,k.vinyl,16,5)
  for(const i of [-1,0,1]){
    cable(g,[[s*.028,-.338,.017+i*.013],[s*.032,-.361,.021+i*.018],
      [s*.032,-.382,.023+i*.021],[s*.026,-.404,.023+i*.024]],.0018,0x796451,k.vinyl,5)
  }
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.026+.023
    const v=[-.435,-.448,-.456,-.452][i], curl=[.037,.038,.031,.018][i]
    const tip=z+.003*(2-i)
    carving(g,[[0,-.392,z,.014,.014],[.008*s,-.413,z,.014,.013],
      [.009*s,v+.008,z,.011,.012],[.007*s,v,z,.012,.012],[-s*.008,v-.016,tip,.011,.011],
      [-s*curl,v-.028,tip,.009,.009],[-s*(curl+.009),v-.026,tip,.003,.003]],hide,k.vinyl,[0,0,1])
  }
  carving(g,[[-s*.012,-.348,.05,.018,.018],[-s*.027,-.374,.073,.017,.016],
    [-s*.037,-.398,.08,.014,.013],[-s*.04,-.42,.075,.012,.012],[-s*.04,-.425,.071,.002,.002]],
    hide,k.vinyl,[0,0,1])
}
const pants=0x252e2c
export function thigh(g:Joinery){
  skin(g,[[-.497,.078,.073],[-.444,.088,.086,0,.016],[-.341,.081,.092,0,.011],
    [-.143,.087,.097,0,.009],[-.057,.088,.094],[.025,.086,.081],[.049,.069,.061]],pants,k.garment,20,5)
  oval(g,[0,-.491,0],.076,.085,.083,0x332e25,k.twill)
}
export function shin(g:Joinery){
  skin(g,[[-.477,.064,.058],[-.411,.079,.077,0,.012],[-.351,.075,.065,.008,.009],
    [-.286,.068,.063,-.009,.011],[-.142,.084,.096,-.014,.012],[-.064,.073,.076,0,.014],
    [-.013,.084,.083],[.046,.064,.062]],pants,k.twill,16,4)
  g.rod([0,-.404,0],[0,-.502,0],.072,boot,k.vinyl,14,.066,true,true)
}
export function shoe(g:Joinery){
  const begin=g.q.uv.length
  skin(g,[[-.08,.069,.136,.058],[-.068,.076,.151,.058],[-.039,.075,.151,.059]],0x161614,k.rubber)
  g.box(0,-.067,-.028,.126,.026,.106,0x171513,k.rubber)
  // The welt sits proud of the leather, inside the 302 mm outsole.
  // Leave a dark line below the binding and taper the worn edge inwards.
  skin(g,[[-.039,.075,.151,.059],[-.033,.075,.15,.059],[-.03,.072,.147,.059]],0x6a513a,k.vinyl)
  const upper=skin(g,[[-.03,.072,.147,.059],[-.016,.072,.144,.061],[.016,.067,.12,.046],
    [.051,.06,.086,.005],[.094,.059,.055,0]],0x3b3028,k.vinyl)
  // Follow the actual instep between the eyelets. A straight lace would
  // disappear inside the curved upper. The front vertex is at index 0.
  for(let i=0;i<4;i++){
    const from=upper[i===0?1:2],to=upper[i===0?2:3],f=i===0?.88:(i-.25)/3
    const points=[18,19,0,1,2].map(j=>{
      const a=from[j],b=to[j]
      return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+.001,
        a[2]+(b[2]-a[2])*f+.002] as V
    })
    cable(g,points,.0031,coal,k.cloth,5)
    for(const p of [points[0],points[4]])
      g.rod([p[0],p[1]-.004,p[2]-.004],p,.006,bronze,k.brass,6,.005,true)
  }
  // These unprinted parts receive the riser lights, never their own
  // floor shadow. -2 keeps this tag outside the lens coating's [-1,1] UVs.
  for(let i=begin+1;i<g.q.uv.length;i+=2)g.q.uv[i]=-2
}
