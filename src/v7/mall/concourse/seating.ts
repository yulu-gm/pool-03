import { Joinery, k, random, type V, TAU, unit, cross, sub } from '../../../galleria/kit.ts'
import { bench } from '../../../galleria/amenities.ts'
import { type Survey, obstacle } from '../../shared/space.ts'
import { byId } from '../plan.ts'
import { mannequin,smoothPanels } from '../shops/department.ts'
import { both,bronze,coal,rivet,cable } from './hardware.ts'

// Old cast-iron plants. Long petioles emerge from a common rhizome, with
// a handful of lower leaves leaning out over the rim. Sample both sides
// of the centre vein independently to retain the fold under the skylight.
function planting(g:Joinery,w:number,d:number,seed:number){
  const r=random(20098+seed), n=Math.ceil(Math.max(w,d)*1.31)
  const hues=[0x4b5a34,0x606e3e,0x394e34,0x5a6e45,0x495b34,0x344d34,0x465932]
  for(let i=0;i<n;i++) {
    const u=(i+.5)/n-.5
    const x=w>d?w*u:(r()-.5)*.158,z=d>w?d*u:(r()-.5)*.162
    const size=.72+.38*r(), angle=TAU*r()
    for(let j=0;j<12;j++){
      const a=angle+r()*.21+j*2.4, level=j/12, old=j<2 && r()<.57
      const rise=size*(.176+r()*.136+.32*level), base=.066+.15*level+.05*r()
      const drop=size*(.173+r()*.164)*(1-level*.86), length=size*(.503-.269*level)*(.75+.32*r())
      const width=size*(.052+r()*.044), tint=old?0x877344:hues[Math.floor(r()*hues.length)]
      const twist=(r()-.5)*1.18, sweep=(r()-.5)*.162
      g.place(x,0,z,a,()=>{
        const stem=.055+r()*.051
        g.rod([0,-.016,0],[0,base,stem],.006,0x5c6337,k.vinyl,5,.003)
        const point=(t:number,k:number):V=>{
          const hw=width*(.03+.97*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.748))*(1-.16*t)
          const roll=twist*t+.071*Math.sin(t*8+j)
          const f=rise*t-drop*t*t*t
          return [hw*k*Math.cos(roll)+sweep*t*t,
            base+f+hw*(Math.abs(k)*.28+k*Math.sin(roll)),
            stem+length*t*(.84+.16*t)-hw*(.09+level*.27)*Math.abs(k)]
        }
        for(const s of both) {
          const low=s<0?-1:0,high=low+1
          function normal(t:number,k:number){
            const along=sub(point(Math.min(1,t+.008),k),point(Math.max(0,t-.008),k))
            const across=sub(point(t,high),point(t,low))
            return unit(cross(along,across))
          }
          let a=point(0,low), b=point(0,high), na=normal(0,low), nb=normal(0,high)
          for(let m=1;m<=7;m++){
            const t=m/7, u=(m-1)/7
            const c=point(t,low),d=point(t,high),nc=normal(t,low),nd=normal(t,high)
            g.panel(a,c,d,b,tint,k.leaf,[na,nc,nd,nb],[low,u,low,t,high,t,high,u])
            a=c;b=d;na=nc;nb=nd
          }
        }
      })
    }
    for(let j=0;j<7;j++)g.place(x+(r()-.5)*.277,.005+r()*.006,z+(r()-.5)*.238,r()*TAU,()=>{
      const len=.042+r()*.112, bend=r()*.015, shade=j%3?0x56422c:0x877253
      g.panel([0,0,0],[-.016,bend,len*.53],[.003,.007,len],[.016,bend,len*.42],shade,k.mulch)
    })
  }
}

function bed(g:Joinery,s:Survey,x:number,z:number,w:number,d:number,seed:number,h=.54) {
  s.block(obstacle('planter',x,z,w,d,h))
  g.place(x,0,z,0,()=>{
    g.box(0,.063,0,w-.14,.126,d-.14,0x58564a,k.stone,15)
    g.box(0,(h+.064)/2,0,w-.052,h-.153,d-.052,0xbeb5a2,k.stone,15)
    g.box(0,h-.075,0,w-.036,.027,d-.036,0x937e5c,k.brass,15)
    for(const t of both) {
      g.box(0,h-.034,t*(d/2-.045),w,.068,.09,0xc1baa7,k.stone)
      g.box(t*(w/2-.045),h-.034,0,.09,.068,d-.18,0xc1baa7,k.stone)
    }
    g.flat(-w/2+.085,w/2-.085,-d/2+.085,d/2-.085,h-.056,0x47382b,k.mulch)
    g.detail(2.5,()=>g.place(0,h-.06,0,0,()=>planting(g,w-.19,d-.19,seed)))
  })
}

function seat(g:Joinery,s:Survey,x:number,z:number,facing:number,i:number){
  g.place(x,0,z,facing>0?0:Math.PI,()=>bench(g,i))
  s.block(obstacle('bench',x,z-.026*facing,2.782,.659,.873))
}

// Sewn vinyl. A rolled profile keeps the highlights continuous across
// the boxing and crest. The centre of a sat-in cushion has lost loft.
function pad(g:Joinery,x:number,y:number,z:number,w:number,h:number,d:number,
    r:number,colour:number,sag=0,lean=0){
  const edge=Math.min(r*.84,h*.41)
  const panel=smoothPanels(g,colour,k.vinyl)
  let prev:V[]=[],norms:V[]=[]
  for(const [v,inset,tilt] of [[0,1,-1.57],[.11,.22,-.72],[.34,0,0],[.71,.01,.09],[.93,.31,.89],[1,1,1.52]]){
    const row:V[]=[],ns:V[]=[]
    for(let j=0;j<4;j++) for(let i=0;i<=3;i++){
      const a=(j+i/3)*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a)
      const u=(j<2?1:-1)*(w/2-r),f=(j===0||j===3?1:-1)*(d/2-r)
      row.push([x+u+dx*(r-edge*inset),y+h*v,z+f+dz*(r-edge*inset)-lean*v])
      ns.push([dx*Math.cos(tilt),Math.sin(tilt),dz*Math.cos(tilt)])
    }
    const c:V=[x,y+(h-sag)*v,z-lean*v],n:V=[0,v===1?1:-1,0]
    for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length
      if(prev.length)panel(prev[i],prev[j],row[j],row[i],[norms[i],norms[j],ns[j],ns[i]])
      if(v===0||v===1){
        const a=v===1?i:j,b=v===1?j:i
        panel(c,row[a],row[b],row[b],[n,ns[a],ns[b],ns[b]])
      }
    }
    prev=row;norms=ns
  }
}

function sofa(g:Joinery,s:Survey,x:number,z:number,face:number,colour:number){
  s.block(obstacle('sofa',x,z,2.822,1,.845))
  g.place(x,0,z,face>0?0:Math.PI,()=>{
    g.box(0,.081,0,2.516,.162,.846,0x473f36,k.wood,15)
    g.box(0,.156,0,2.714,.044,.924,bronze,k.brass)
    g.detail(6,()=>{
      pad(g,0,.164,0,2.82,.164,1,.078,colour)
      pad(g,0,.315,-.384,2.774,.515,.187,.082,colour,0,.022)
      for(const side of both){
        const x=side*.592
        pad(g,x,.318,.091,1.175,.185,.782,.083,colour,side>0?.014:.009)
        pad(g,x,.46,-.191,1.17,.385,.235,.094,colour,0,.061)
        pad(g,1.297*side,.309,.081,.217,.328,.789,.104,colour)
        // Tucked welt at the front seam, returning around both corners.
        cable(g,[[x-.578,.419,.425],[x-.555,.419,.468],[x-.51,.419,.484],
          [x+.51,.419,.484],[x+.555,.419,.468],[x+.578,.419,.425]],.004,colour,k.vinyl,5)
        for(let j=-1;j<=1;j++) {
          const u=x+j*.339
          g.rod([u,.693,-.118],[u,.693,-.102],.017,colour,k.vinyl,8,.013,true)
        }
      }
    })
  })
}

// North is left as the player approaches this wall from Whitecap.
// The old programme board below the lit direction box was taken down.
function cinema(g:Joinery){
  const {east}=byId
  g.place(east.right-.15,0,east.z,-Math.PI/2,()=>{
    const oxblood=0x6f332d
    g.box(0,2.67,.054,3.94,.839,.116,coal,k.steel)
    g.box(0,2.67,.121,3.985,.871,.064,bronze,k.brass)
    g.box(0,2.67,.158,3.928,.811,.048,oxblood,k.enamel)
    g.sign('east:cinema',0,2.67,.184,3.84,.736,704,136,k.neon,0xffffff,.93)
    for(const side of both){
      for(const j of [-1,0,1]){
        const w=j===0?.729:.479
        g.box(side*(1.958+w/2),2.67+j*.159,.039,w,.112,.085,bronze,k.brass)
        g.box(side*(1.978+w/2),2.67+j*.159,.084,w-.049,.071,.019,oxblood,k.enamel)
      }
      g.lamp(side*1.392,2.67,.204,0xffcb87,.118,.31,0)
      for(const t of both)rivet(g,side*1.94,2.67+t*.376,.182,.009,bronze)
      // Aluminium hanging cleat and filled anchor holes left in the plaster.
      const y=1.531+side*.481
      g.box(0,y,.009,2.816,.039,.022,0x8d8370,k.steel)
      g.box(0,y+.019,.02,2.832,.012,.014,0xb2a890,k.steel)
      for(const q of [-1.31,-.65,.65,1.31])rivet(g,q,y-.004,.02,.008)
      for(const q of both)g.rod([q*1.52,y,0],[q*1.52,y,.005],.013,0x74634c,k.cement,7,.009,true)
    }
    g.front(0,1.531,.002,3.166,1.087,0xd9d0b7,k.paint)
  })
}

function pendant(g:Joinery,x:number,z:number,power:number){
  g.box(x,4.747,z,.194,.102,.129,coal,k.enamel)
  g.rod([x,4.712,z],[x,3.827,z],.014,bronze,k.brass)
  g.lathe(x,z,[[3.707,.1],[3.707,.125],[3.761,.125],[3.815,.071],[3.889,.061],[3.889,.014]],coal,k.enamel,12)
  g.lathe(x,z,[[3.711,.127],[3.728,.127]],bronze,k.brass,12)
  g.rod([x,3.721,z],[x,3.706,z],.109,0xffdeb0,k.bulb,12,.106,true)
  g.lamp(x,3.696,z,0xffdfb2,power,.106,2)
}
export function* seating(g:Joinery,s:Survey):Generator<void> {
  const {foam,phone,east,prom,northWalk}=byId
  let seq=0
  for(const sign of both){
    g.group('foam:planting:'+sign)
    for(const offset of [7.7,-11.82]){
      const x=foam.x+offset,z=foam.z+sign*7.4
      bed(g,s,x,z,3.38,.883,seq++,.506)
      seat(g,s,x,z-sign*.823,-sign,seq)
      yield
    }
  }
  g.group('phone:planting')
  for(const side of both) bed(g,s,phone.x+side*3.3,phone.b-3.8,.77,3.3,seq++)
  yield
  g.group('prom:seats')
  for(const x of [-19,1,9.58,23.3]) seat(g,s,prom.x+x,prom.z+1.255,-1,seq++)
  yield
  g.group('north:seats')
  for(const [x,sign] of [[-21.95,-1],[-7.08,-1],[7.02,-1],[20.1,-1]]) {
    const z=northWalk.z+sign*1.832
    seat(g,s,northWalk.x+x,z,-sign,seq++)
    for(const t of both) bed(g,s,northWalk.x+x+t*1.871,z,.745,.8,seq++,.788)
    yield
  }
  for(const sign of both) {
    g.group('east:seating:'+sign)
    for(const t of both) bed(g,s,east.x+t*5.57,east.z+sign*7.877,.924,2.88,seq++)
    yield
    for(const offset of [-4.29,3.61]) {
      const x=east.x+offset
      sofa(g,s,x,east.z+sign*3.54,-sign,sign===1?0x6e4840:0x466159)
      bed(g,s,x,east.z+sign*2.1,1.39,.63,seq++)
      yield
    }
  }
  g.group('east:cinema')
  g.detail(8,()=>cinema(g))
  yield
  g.group('east:plinth')
  const stage=east.b-1.47
  s.block(obstacle('exhibit',east.x,stage,8.53,1.93,.46))
  g.place(east.x,0,stage,Math.PI,()=>{
    g.box(0,.19,0,8.41,.38,1.88,0x9a9280,k.stone,15)
    g.box(0,.415,0,8.53,.07,1.93,0xb6ae99,k.stone)
    g.box(0,.451,0,8.498,.018,1.895,0xb7b197,k.carpet)
    g.box(0,.377,.953,8.47,.018,.024,bronze,k.brass)
    // Each track sits clear of the recessed fittings at z=.79.
    for(const z of [-.76,-.094,.577]){
      const len=z>.5?2.61:7.844
      g.box(0,4.77,z,len,.061,.081,bronze,k.brass)
      g.box(0,4.738,z,len-.022,.008,.044,coal,k.rubber)
      for(const side of both)g.box(side*len/2,4.765,z,.036,.073,.094,coal,k.steel)
    }
    g.rod([1.237,4.767,-.76],[1.237,4.767,.577],.014,coal,k.steel)
    for(const tall of [true,false]){
      const x=tall?-.34:1.1
      g.place(x,.46,.04,tall?.317:-.189,()=>{
        g.box(0,.008,0,.52,.016,.472,0x81796b,k.steel,31)
        g.place(0,.016,0,0,()=>mannequin(g,tall))
      })
      pendant(g,x,.577,1.23)
    }
    for(const t of both) {
      const x=t*2.93
      g.box(x,1.884,-.76,2.13,2.848,.074,coal,k.steel)
      g.sign(t===1?'east:water':'east:sun',x,1.884,-.721,2.052,2.747,384,528,k.print)
      g.box(x,1.884,-.711,2.08,2.77,.012,0x99afab,k.glass)
      for(const q of both){
        const u=x+q*.79
        g.box(u,4.729,-.76,.109,.055,.094,coal,k.steel)
        g.rod([u,3.342,-.76],[u,4.73,-.76],.006,bronze,k.steel)
        g.box(u,3.329,-.76,.083,.051,.048,bronze,k.brass)
        rivet(g,u,3.329,-.736)
      }
      pendant(g,x,-.094,.65)
    }
  })
  yield
}
