import { k, sin, cos, TAU, type Joinery, type V } from '../../../../galleria/kit.ts'
import { type Fit, sides, walnut, bronze, brass, steel, belt } from '../../shops/millwork.ts'
import { cable } from '../../concourse/hardware.ts'
import { silk } from './couture.ts'
import { print } from './fixtures.ts'

// Alterations rail, with a short fitted jacket and a pinned overskirt.
// Garments hang parallel to the lining. The return remains a through route.
export function alterations(f:Fit){
  const {g}=f
  g.place(27.55,0,-.39,-Math.PI/2,()=>{
    f.solid('alterations',0,.181,2.037,.362,2.438,.388)
    g.box(0,2.269,.019,2.037,.183,.038,walnut,k.wood,61)
    g.box(0,2.39,.185,2.126,.059,.37,0xa47a56,k.laminate)
    g.box(0,2.389,.372,2.127,.023,.012,brass,k.brass)
    for(const s of sides){
      g.box(.956*s,2.217,.056,.069,.288,.052,bronze,k.steel)
      g.rod([s*.956,2.31,.071],[s*.956,2.31,.351],.018,brass,k.brass,7)
      g.rod([s*.956,2.117,.07],[s*.956,2.31,.249],.011,bronze,k.brass,7)
      for(const y of [2.112,2.321])g.rod([s*.956,y,.078],[s*.956,y,.09],.006,steel,k.steel,6,.006,true)
    }
    g.rod([-1.006,2.235,.228],[1.006,2.235,.228],.014,brass,k.brass,9,.014,true)
    for(const s of sides)g.rod([s*.956,2.226,.228],[s*.956,2.372,.228],.01,steel,k.steel,7)
    // A bundle of uncollected prints lies tied on the top shelf.
    for(let i=0;i<3;i++){
      g.place(-.039+i*.029,2.442+i*.045,.174,.017*i,()=>{
        g.box(0,0,0,.517,.045,.302,i%2?0xa38c64:0xb69b78,k.cloth)
        g.box(0,.022,0,.516,.002,.298,0xb9a077,k.cloth,16)
        g.box(0,0,.151,.115,.021,.002,0x7d6040,k.cloth)
        g.front(0,0,.1524,.091,.011,0xc4b59a,k.paint)
      })
    }
    for(const x of [-.557,.025,.586])g.place(x,0,.228,0,()=>{
      cable(g,[[-.042,2.208,0],[-.044,2.226,0],[-.032,2.251,0],[-.011,2.261,0],[.013,2.257,0],
        [.03,2.235,0],[.024,2.21,0],[0,2.188,0],[0,2.124,0]],.004,steel,k.steel,7)
      for(const s of sides)g.rod([0,2.14,0],[s*.226,2.058,0],.025,walnut,k.wood,8,.011,true)
      g.rod([-.221,2.055,0],[.221,2.055,0],.01,walnut,k.wood,8)
      if(x<0)jacket(g)
      else if(x>.1)skirt(g)
      else {
        const tag:V[]=[[.114,2.1,.013],[.112,2.071,.026],[.121,2.032,.029],[.134,1.983,.017]]
        cable(g,tag,.0023,0xc5a97c,k.twill,5)
        g.box(.134,1.919,.017,.077,.142,.003,0xdab583,k.cloth)
        print(g,'tag',.134,1.918,.019,.071,.128,84,142)
      }
    })
  })
}

function jacket(g:Joinery) {
  const damask=0x3c3939
  const body=[[1.28,.204],[1.307,.211],[1.458,.202],[1.62,.172],[1.854,.192],[2.012,.213],[2.062,.19],[2.11,.086],[2.145,.051]]
  silk(g,36,body.length-1,(i,j)=>{
    const a=TAU*i/36,[y,r]=body[j]
    return [sin(a)*r,y-.024*sin(a)**2,cos(a)*(.071+.007*sin(6*a+y*4))-.023]
  },damask,true,k.twill)
  for(const s of sides){
    // The draped sleeve rests against the line of the side seam.
    silk(g,24,9,(i,j)=>{
      const a=TAU*i/24,t=j/9,u=.044+.026*t
      return [s*(.22-.033*t)+sin(a)*u,1.348+.712*t+.018*cos(a),cos(a)*(.041+.014*t)+.006*sin(6*a+t)-.021]
    },0x444043,true,k.twill)
    for(let j=0;j<3;j++)g.rod([s*.226,1.37+j*.023,.019],[s*.226,1.37+j*.023,.026],.007,0x806644,k.brass,6,.007,true)
    silk(g,5,8,(i,j)=>{
      const u=i/5,t=j/8,edge=s>0?u:1-u
      // Fold the outer edge back into the front panel at the seam.
      return [s*(.041+.059*t-.026*t**6)+u*.065-.0325,1.757+.329*t,
        .062-.009*t+.019*sin(edge*2.7)-.043*edge**3]
    },0x535150,false,k.vinyl)
    g.box(s*.098,1.513,.037,.123,.036,.018,belt,k.twill)
    g.box(s*.103,1.517,.048,.119,.017,.012,0x4d4b48,k.twill)
  }
  g.front(.003,1.89,.054,.084,.332,0xb59e81,k.cloth)
  for(let j=0;j<3;j++)g.rod([-.002,1.544+j*.071,.052],[-.002,1.544+j*.071,.069],.012,bronze,k.brass,9,.011,true)
}

function skirt(g:Joinery) {
  silk(g,64,11,(i,j)=>{
    const t=j/11,a=TAU*i/64
    const u=sin(8*a+.37*t)+.44*cos(13*a-.89*t)
    return [( .236-.046*t+.015*u)*sin(a),.444+1.612*t+.017*(1-t)*sin(7*a),cos(a)*(.093-.06*t+.013*u)-.024]
  },0xd8b7a1,true)
  silk(g,64,3,(i,j)=>{
    const a=TAU*i/64,y=.453+j*.018+.017*sin(7*a)
    const u=sin(8*a)+.44*cos(13*a)
    return [(.242+.016*u)*sin(a),y,cos(a)*(.098+.013*u)-.024]
  },0xbe9b72,true)
  for(const s of sides)g.box(s*.147,2.042,.004,.048,.073,.069,bronze,k.steel)
}
