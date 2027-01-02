import { type Joinery, k, PI, TAU, cross, sub, unit, type V } from '../../../../galleria/kit.ts'
import { smoothPanels } from '../../shops/department.ts'
import { type Fit, sides, brass, bronze, steel, walnut, belt, line } from '../../shops/millwork.ts'
import { rounded } from '../../concourse/hardware.ts'

const red=0x7a352e, welt=0x8d4c3a
type Section = [number,number][]

// All the rivets and upholstery buttons seat inside a panel. Only the
// exposed end needs a cap. Its perimeter follows the rod's winding.
export function stud(g:Joinery,x:number,y:number,start:number,end:number,r:number,tip:number,col:number,kind:number,n=8){
  g.rod([x,y,start],[x,y,end],r,col,kind,n,tip,false,true)
  const sign=Math.sign(end-start)
  const p=(j:number):V=>[x+sign*tip*Math.cos(j*TAU/n),y+tip*Math.sin(j*TAU/n),end]
  for(let j=1;j<n-1;j+=2)g.panel(p(0),p(j),p(j+1),p(j+2),col,kind)
}

// Successive sections run from the underside up the seat face and over
// the crown. Share the baked vertex samples across the curved joins.
function upholstery(g:Joinery,colour:number,sections:V[][],rub?:(i:number,j:number)=>number){
  const draw=smoothPanels(g,colour,k.vinyl)
  const last=sections.length-1, n=sections[0].length
  const normals=sections.map((row,i)=>row.map((_,j)=>
    unit(cross(sub(row[(j+1)%n],row[(j+n-1)%n]),
               sub(sections[Math.min(last,i+1)][j],sections[Math.max(0,i-1)][j])))))
  for(let i=0;i<last;++i)for(let j=0;j<n;++j){
    const a=sections[i],b=sections[i+1],na=normals[i],nb=normals[i+1],u=(j+1)%n
    draw(a[j],a[u],b[u],b[j],[na[j],na[u],nb[u],nb[j]])
    // Repeated contact dulls the red dye on raised edges. Use the
    // existing shared section samples to keep the fade continuous.
    if(rub){
      const m=g.q.material
      let v=m.length-16
      for(const wear of [rub(i,j),rub(i,u),rub(i+1,u),rub(i+1,j)]){
        m[v]*=1+.13*wear
        m[v+1]*=1+.45*wear
        m[v+2]*=1+.36*wear
        v+=4
      }
    }
  }
  for(const end of [0,last]){
    const row=sections[end],normal:V=[end?1:-1,0,0]
    const centre:V=[row[0][0],0,0]
    for(const [,y,z] of row){centre[1]+=y/n;centre[2]+=z/n}
    const points=row.map(p=>p.slice() as V)
    if(!end)points.reverse()
    for(let j=0;j<n;++j){
      const p=points[(j+1)%n]
      draw(centre,points[j],p,p,[normal,normal,normal,normal])
    }
  }
}

function seat(g:Joinery,x:number,use:number,entry:number,traffic:number){
  const section:Section=[[.378,-.335],[.386,-.354],[.419,-.369],[.467,-.367],[.492,-.349],
    [.508,-.303],[.51,-.221],[.506,-.032],[.494,.117],[.465,.175],[.39,.175],[.378,.156]]
  const rows=[-.506,-.493,-.462,-.283,0,.283,.462,.493,.506].map(offset=>{
    // Sliding into the booth rounds off the exposed shoulder first.
    // Retain the sewn edge and move the two existing roll sections inboard.
    const side=Math.sign(offset),rub=traffic*use*(side===entry?1:.36)
    const roll=Math.max(0,Math.abs(offset)-.462)/.044
    const u=Math.abs(offset)<.462?offset:offset-side*(1-roll)*(.041*rub-.007)
    const worn=(.010+.016*use)*(1-Math.abs(u)/.506)*(1+entry*u*.67)
    return section.map(([y,z],j):V=>[x+u,
      y-Math.max(0,(y-.406)/.104)*(.027*roll*roll+worn*(j===7?1:.32)
        +(j>=4&&j<=6?.011*rub*Math.max(0,(Math.abs(u)-.283)/.223):0)),
      z+(.018*roll*roll)*(j<6?1:-1)])
  })
  upholstery(g,red,rows,(i,j)=>{
    const near=entry*(rows[i][j][0]-x)
    return use*(.62+near*.8)*(j===4||j===5?1:j===6||j===7?.48:0)
  })
  line(g,rows.map(row=>[row[2][0],.437,row[2][2]]),.0045,welt,k.vinyl,5)
}

// The stitched vertical channels are one continuous cover. At every
// joint the seam returns to the board. Buttons pull the middle inward.
function flutedBack(g:Joinery,number:number,entry:number){
  const section:Section=[[.469,.174],[.511,.127],[.592,.104],[.686,.104],[.718,.111],
    [.752,.122],[.837,.143],[.872,.161],[.892,.193],[.857,.235],[.476,.225]]
  const rows:V[][]=[]
  const width=3.082/8
  const pressure=(x:number)=>.18+.71*Math.exp(-(((x*entry-.99)/.52)**2))+.16*Math.cos(x*6.16)
  for(let i=0;i<8;i++){
    const x=(i-3.5)*width
    const use=pressure(x)
    const pull=.021-.01*use
    for(const u of [-.5,-.428,-.154,0,.154,.428]){
      const seam=Math.max(0,(Math.abs(u)-.428)/.072)
      const slack=use*(1-4*u*u)*(1+.47*entry*u)
      rows.push(section.map(([y,z],j):V=>{
        const set=slack*Math.max(0,1-Math.abs(y-.674)/.185)
        return [x+u*width,y-.011*seam*(j===8?1:0)-.009*set,
          z+(j<9?.033*seam:0)+.011*set+(u===0&&j===4?pull:0)]
      }))
    }
    const [,y,z]=rows[rows.length-3][4]
    stud(g,x,y,z+.009,z-.014,.018,.012,number===1&&i===2&&entry===1?bronze:0x552b25,k.vinyl)
  }
  rows.push(rows[0].map(([,y,z])=>[1.541,y,z]))
  upholstery(g,number%3?red:0x803831,rows,(i,j)=>{
    const edge=i%6===1||i%6===5
    const use=pressure(rows[i][j][0])
    return i%6===0||j<2||j>6?0:use*(edge?1:j===4?.06:.35)
  })
}

export function booth(f:Fit,s:number,number:number){
  const {g}=f
  g.place(0,0,s*1.18,s<0?PI:0,()=>{
    f.solid('bench',0,0,3.21,.754,.538)
    f.solid('booth-back',0,.286,3.21,.19,.966,.389)
    g.box(0,.076,0,2.984,.151,.561,belt,k.rubber,15)
    rounded(g,0,.251,0,3.197,.217,.717,.057,walnut,k.wood,.009)
    rounded(g,0,.361,0,3.21,.034,.734,.06,brass,k.brass,.005)
    // The two pairs share entry gaps. The opposite bench faces back
    // into the table, so its local X runs the other way.
    const entry=number%2?-s:s
    const traffic=s>0?1:.63
    for(const j of [-1,0,1])seat(g,j*1.018,j===entry?.94:j===0?.39:.23,entry,traffic)
    flutedBack(g,number,entry)
    // Outer shell with a recessed veneered panel, an upholstered rollover
    // and a brass bead. The fixed seating backs face the main aisle.
    rounded(g,0,.574,.291,3.194,.409,.155,.063,0x63422f,k.wood,.007)
    const crest:Section=[[.755,.239],[.856,.18],[.896,.145],[.935,.157],[.957,.189],
      [.963,.274],[.958,.322],[.935,.356],[.897,.371],[.808,.371],[.769,.354]]
    const ends=[-1.59,-1.574,-1.541,-1.22,-.61,0,.61,1.22,1.541,1.574,1.59]
    const cap=ends.map(x=>{
      const fold=Math.max(0,Math.abs(x)-1.541)/.049
      return crest.map(([y,z]):V=>[x,y-.029*fold*fold,z+.024*fold*fold*(z>.25?-1:1)])
    })
    upholstery(g,0x74342d,cap)
    line(g,cap.map(row=>row[6]),.004,welt,k.vinyl,5)
    for(const y of [.41,.727,.765])g.box(0,y,.37,3.129,.013,.014,brass,k.brass,61)
    for(const j of [-1,0,1]){
      g.box(j*1.02,.569,.371,1.003,.271,.012,j?0x78513b:walnut,k.wood,61)
      g.front(j*1.02,.569,.378,.945,.225,0x6c4834,k.wood)
    }
    for(const t of sides) {
      g.box(1.565*t,.509,-.041,.074,.305,.643,walnut,k.wood,15)
      g.box(1.565*t,.666,-.041,.079,.023,.648,bronze,k.brass,15)
      rounded(g,1.565*t,.697,-.042,.08,.056,.664,.039,red,k.vinyl,.02)
    }
  })
}

export function dinerTable(f:Fit) {
  const {g}=f
  // An inset bearer bolts to the twin pedestals. The visible edge is
  // only 52 mm thick with a rolled metal band under the laminate.
  f.solid('slab',0,0,2.448,1.09,.798,.678)
  g.box(0,.713,0,1.971,.07,.799,walnut,k.wood,47)
  rounded(g,0,.765,0,2.448,.041,1.09,.084,steel,k.stainless,.007)
  rounded(g,0,.791,0,2.438,.014,1.08,.081,0xc5af8c,k.laminate,.004)
  for(const t of sides){
    g.front(0,.764,t*.546,t*2.284,.006,bronze,k.steel)
    g.wall(1.225*t,.764,0,.923,.006,t*PI/2,bronze,k.steel)
  }
}
