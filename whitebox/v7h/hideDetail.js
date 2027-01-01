import * as T from 'three'
import {specimen,motion} from './model.js'

const {sin,cos,PI,sqrt,max,min}=Math
const xyz=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=xyz(0,1,0)
const mix=(a,b,u)=>a+(b-a)*u
function fade(t,a,b){
  const v=Math.max(0,Math.min((t-a)/(b-a),1))
  return v*v*(3-2*v)
}
function part(parent,x=0,y=0,z=0){
  const g=new T.Group()
  parent.add(g);g.position.set(x,y,z)
  return g
}
const sphere=new T.SphereGeometry(1,14,10), cube=new T.BoxGeometry(),mats=new Map()
function shape(parent,geometry,color,x,y,z,w,h,d){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.84}))
  const g=new T.Mesh(geometry,mats.get(color))
  g.position.set(x,y,z);g.scale.set(w,h,d)
  g.castShadow=g.receiveShadow=true
  parent.add(g)
  return g
}
const rounded=(g,...args)=>shape(g,sphere,...args)
const block=(g,...args)=>shape(g,cube,...args)
// Ring loft for the jacket, work trousers and sleeves. Each segment has
// its own pivot, shoulder pad, cuff and ankle opening.
function loft(g,color,rows){
  const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),16)
  return shape(g,geo,color,0,0,0,1,1,1)
}
function setBone(g,a,b){
  const v=b.clone().sub(a)
  g.position.copy(a);g.scale.y=v.length()
  g.quaternion.setFromUnitVectors(up,v.normalize())
}
// Bend a two-link chain towards a pole. The support hand/foot stays at
// its contact point as the root leans, independently of playback rate.
function bend(a,b,pole,A,B){
  const axis=b.clone().sub(a),dist=max(.001,axis.length())
  axis.normalize()
  const along=(A*A-B*B+dist*dist)/(2*dist)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  return a.clone().addScaledVector(axis,along).addScaledVector(pole,sqrt(max(0,A*A-along*along)))
}
function rig(parent,enemy=false){
  const root=part(parent),torso=part(root),head=part(torso,0,.532,.028)
  root.name=enemy?'Passer':'Investigator'
  const coat=enemy?0x902d30:0x11847b,hem=enemy?0x722025:0x155b54
  const seam=enemy?0x541820:0x253944,pants=enemy?0x6c2528:0x3d5057
  const skin=enemy?0xad3838:0xd39a6e,ink=enemy?0x50191c:0x263035
  const stripe=enemy?0x92282c:0xe4c278
  rounded(torso,pants,0,-.01,0,.172,.108,.126)
  const jacket=loft(torso,coat,[[-.025,.01],[-.024,.182],[.022,.195],[.079,.184],
    [.195,.174],[.342,.198],[.410,.217],[.454,.209],[.485,.15],[.505,.105],[.506,.012]])
  jacket.scale.z=.713
  const waistband=loft(torso,hem,[[-.017,.193],[.012,.198]])
  waistband.scale.z=.733
  rounded(torso,hem,0,.498,.016,.133,.064,.108)
  rounded(head,skin,0,.031,0,.068,.105,.067)
  rounded(head,skin,0,.166,.019,.094,.128,.108)
  if(!enemy){
    rounded(head,skin,0,.096,.068,.068,.057,.058)
    rounded(head,skin,0,.132,.126,.018,.023,.018)
    rounded(head,ink,0,.206,0,.102,.097,.115)
    rounded(head,ink,0,.153,-.049,.096,.086,.075)
    rounded(head,ink,.017,.232,.071,.075,.044,.061)
    for(const side of [-1,1]){
      rounded(head,skin,.093*side,.138,.013,.014,.025,.017)
      block(torso,hem,side*.094,.099,.109,.102,.086,.033).rotation.y=side*.39
      block(torso,coat,side*.094,.133,.115,.112,.028,.032).rotation.y=side*.39
      block(torso,ink,side*.122,.341,.116,.032,.289,.029).rotation.z=-side*.28
    }
    // Tape compartment, buckle and lens face are nested in a chest harness
    // to keep both hands available for the handles or the floor.
    block(torso,ink,0,.271,.156,.183,.125,.084)
    block(torso,0x607172,0,.279,.186,.176,.097,.054)
    block(torso,stripe,.041,.309,.215,.061,.014,.007)
    rounded(torso,ink,-.045,.278,.213,.037,.037,.022)
    block(torso,ink,0,.372,.149,.013,.193,.014)
    block(torso,hem,0,.254,-.131,.235,.255,.058)
    block(torso,stripe,0,.295,-.163,.232,.025,.012)
  }else{
    // The pursuer has no facial detail, only a long hood and narrow shoulders.
    rounded(head,hem,0,.151,-.024,.114,.154,.111)
    rounded(head,0x6f1e25,0,.143,.091,.075,.115,.048)
  }
  const arms=[],legs=[]
  for(const s of [-1,1]){
    const thigh=part(root),shin=part(root),foot=part(root)
    loft(thigh,pants,[[-.06,.026],[.04,.094],[.27,.093],[.84,.07],[1,.075],[1.05,.04]])
    rounded(thigh,seam,.068*s,.361,0,.035,.163,.066)
    loft(shin,pants,[[-.05,.042],[0,.075],[.34,.078],[.75,.059],[.92,.07],[1,.058]])
    rounded(shin,pants,0,0,0,.073,.159,.073)
    rounded(foot,ink,0,.003,-.004,.061,.083,.078)
    rounded(foot,ink,0,-.034,.072,.063,.046,.106)
    block(foot,seam,0,-.072,.042,.114,.026,.25)
    legs.push({s,thigh,shin,foot})
    const sleeve=part(root),lower=part(root),hand=part(root)
    loft(sleeve,coat,[[-.2,.018],[-.12,.068],[.12,.084],[.45,.072],[.85,.065],[1,.064]])
    loft(sleeve,stripe,[[.327,.079],[.411,.076]])
    loft(lower,coat,[[-.078,.044],[0,.068],[.3,.069],[.65,.059],[.86,.055],[.905,.043]])
    loft(lower,hem,[[.836,.056],[.969,.052],[.977,.01]])
    rounded(lower,coat,0,0,0,.064,.19,.065)
    rounded(hand,skin,0,0,0,.04,.069,.046)
    rounded(hand,skin,-s*.023,.005,.034,.025,.045,.023)
    arms.push({s,sleeve,lower,hand})
  }
  // Coordinates in the actor's own frame; +Z points out from the chest.
  function pose({z,y=.915,yaw=0,pitch=0,nod=0,look=0,foot,hand,crawl=0}){
    root.position.z=z;root.rotation.y=yaw
    torso.position.y=y;torso.rotation.x=pitch
    head.rotation.set(nod,look,0,'YXZ')
    torso.updateMatrix()
    for(const {s,thigh,shin,foot:shoe} of legs){
      const hip=xyz(.089*s,y,0)
      const [ankle,angle=0]=foot(s)
      const knee=bend(hip,ankle,xyz(.09*s,0,1),.417,.413)
      if(crawl){
        // Fold onto the kneecaps. The shins point backwards and the boot
        // toes pivot down so neither knee drops beneath the section plane.
        knee.lerp(xyz(.124*s,.082,ankle.z+.397),crawl)
      }
      setBone(thigh,hip,knee);setBone(shin,knee,ankle)
      shoe.position.copy(ankle);shoe.rotation.x=angle
    }
    for(const {s,sleeve,lower,hand:palm} of arms){
      const shoulder=xyz(s*.195,.434,.008).applyMatrix4(torso.matrix)
      const [wrist,angle=0]=hand(s)
      const elbow=bend(shoulder,wrist,xyz(s*(.26+.52*crawl),-.44,-1),.32,.314)
      setBone(sleeve,shoulder,elbow);setBone(lower,elbow,wrist)
      palm.position.copy(wrist);palm.rotation.x=angle
    }
  }
  return {root,pose}
}

// Five alternating steps up onto the plinth. The first and last are half
// strides; during each swing the opposite heel is fixed in scene space.
function retreat(progress,s){
  const phase=progress*5
  let z=1.22,lift=0
  for(let i=s===1?0:1;i<5;i+=2){
    const k=fade(phase,i,i+1)
    z-=.305*((i===0||i===4)?1:2)*k
    lift+=sin(k*PI)*.076
  }
  return [z,.089+lift+.15*fade(.609-z,0,.061)]
}
function lockerPose(actor,t){
  const doors=fade(t,.013,.098)-fade(t,.338,.413)+fade(t,.648,.723)-fade(t,.923,.996)
  const turn=fade(t,.105,.158)
  const walk=fade(t,.156,.339)-fade(t,.721,.918)
  const left=retreat(walk,-1),right=retreat(walk,1)
  const z=(left[0]+right[0])*.5+.038*sin(PI*turn)
  const raised=fade(.67-z,0,.51)
  const reaching=fade(t,0,.023)-fade(t,.042,.08)
  const pull=fade(t,.353,.384)-fade(t,.40,.425)+fade(t,.621,.649)-fade(t,.671,.698)
  const peeking=fade(t,.387,.467)-fade(t,.616,.67)
  const y=.915+.15*raised-.016*Math.sin(walk*5*PI)**2-.028*reaching-.022*peeking
  actor.pose({z,y,yaw:PI*(1-turn),pitch:.19*reaching+.062*pull+.034*peeking,
    look:.46*sin(turn*PI)+.76*peeking*sin((t-.532)*14),nod:.14*reaching-.025*peeking,
    foot(s){
      const [p,h]=s===1?right:left
      return [xyz(.111*s,h+.038*sin(turn*PI)**2,p-z)]
    },
    hand(s){
      const hand=xyz(.241*s,y-.093,.065+s*.117*sin(walk*5*PI))
      const a=doors*1.68
      // Pull the outside handles, turn to step backwards, then brace the
      // inner panels for the last part of their travel.
      const outside=xyz(s*(.546-.451*cos(a)+.18*sin(a)),1.132,z-(.422+.451*sin(a)+.18*cos(a)))
      const inside=xyz(s*(.546-.32*cos(a)-.09*sin(a)),1.153,.422+.32*sin(a)-.09*cos(a)-z)
      hand.lerp(outside,reaching).lerp(inside,pull)
      return [hand]
    }
  })
  return doors
}
function crawlPose(actor,t){
  const kneel=fade(t,.011,.148)-fade(t,.875,.997)
  const lower=fade(t,.028,.143)-fade(t,.876,.988)
  const path=fade(t,.149,.418)+fade(t,.651,.876)
  const z=1.51-1.435*path-.155*fade(t,.68,.88)
  const phase=path*4*PI
  const tuck=fade(t,.388,.446)-fade(t,.627,.668)
  const y=mix(.915,.355,kneel)+.013*sin(phase*2)*lower
  const low=fade(kneel,.43,1)
  actor.pose({z,y,yaw:PI,pitch:lower*(1.31+.072*tuck),nod:lower*(-.884+.025*cos(phase)),crawl:low,
    look:-.47*tuck*sin((t-.525)*14),
    foot(s){
      const ankle=xyz(s*mix(.106,.129,kneel),.089+low*.115+.056*sin(PI*low)+.018*low*max(0,s*sin(phase)),
        -.112*kneel+s*.115*low*sin(phase))
      return [ankle,low*1.83]
    },
    hand(s){
      const v=-s*sin(phase)
      const reach=xyz(s*(.266+.021*tuck),.062+.082*max(0,s*cos(phase))*sin(phase*.5)**2,
        .545+v*.141-.08*tuck)
      const support=xyz(s*.25,y-.096,.064+.268*sin(kneel*PI))
      return [support.lerp(reach,lower),1.54*lower]
    }
  })
}
function passer(actor,t,enabled){
  const v=(t-.414)/.23
  actor.root.visible=enabled&&v>0&&v<1
  if(!actor.root.visible)return
  const x=mix(-2.29,2.29,v),phase=PI*6*v
  const height=.888+.023*cos(2*phase)
  actor.root.position.x=x
  actor.root.scale.set(.93,1.15,.95)
  // The pursuer looks over the far shoulder without changing its route.
  actor.pose({z:1.442,y:height,yaw:PI/2,pitch:.209,nod:.176,
    look:.68*max(0,sin((v-.1)*PI*1.49)),
    foot(s){
      return [xyz(.113*s,.089+.138*max(0,s*cos(phase))**2,.325*s*sin(phase))]
    },
    hand(s){
      return [xyz(.244*s,height-.216,.154-s*.253*sin(phase)),.083]
    }
  })
  const opacity=fade(v,0,.11)-fade(v,.89,1)
  actor.root.traverse(m=>{
    if(!m.isMesh)return
    m.material.opacity=opacity
    m.material.transparent=opacity<1
  })
}

// Ground shadows supplement the directional shadow when the model is
// viewed from its unlit side. No DOM/canvas required by the geometry tests.
function contact(parent,width,depth){
  const bytes=new Uint8Array(32*32*4)
  for(let i=0;i<1024;i++){
    const x=(i%32-15.5)/16,z=(Math.floor(i/32)-15.5)/16
    bytes.set([255,255,255,Math.round(255*max(0,1-x*x-z*z)**2)],i*4)
  }
  const map=new T.DataTexture(bytes,32,32)
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  const m=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map,
    color:0x243634,transparent:true,depthWrite:false,opacity:.34}))
  m.rotation.x=-PI/2
  parent.add(m)
  return m
}
export function hideDetail(scene){
  const group=part(scene),cache=new Map()
  group.name='Hide detail'
  const actor=rig(group),enemy=rig(group,true)
  const playerShadow=contact(group,.96,.87),passerShadow=contact(group,.97,.77),baseShadow=contact(group,2.29,1.86)
  baseShadow.position.y=.006
  group.visible=false
  let current
  function leave(){
    if(current){
      motion('hide-'+current.id,0)
      motion('inspect-'+current.id,0)
      cache.get(current.id).visible=false
    }
    group.visible=false; current=null
  }
  function show(h){
    if(current?.id===h.id)return
    leave()
    current=h
    if(!cache.has(h.id)){
      const model=specimen(h)
      cache.set(h.id,model);group.add(model)
    }
    cache.get(h.id).visible=true
    group.visible=true
    baseShadow.scale.x=h.kind==='locker'?1:1.75
    frame(0,false,true)
  }
  function frame(t,inspect,person){
    if(!current)return
    t=T.MathUtils.clamp(t,0,1)
    const locker=current.kind==='locker'
    const doors=locker?lockerPose(actor,t):crawlPose(actor,t)
    if(locker)motion('hide-'+current.id,doors)
    motion('inspect-'+current.id,inspect?1:0)
    actor.root.visible=playerShadow.visible=!!person
    passer(enemy,t,!!person)
    const z=actor.root.position.z
    playerShadow.position.set(0,.007,z)
    playerShadow.scale.y=locker?1:1+fade(t,.025,.145)-fade(t,.86,.996)
    passerShadow.visible=enemy.root.visible
    passerShadow.position.set(enemy.root.position.x,.007,1.44)
    passerShadow.material.opacity=.32*(fade(t,.414,.44)-fade(t,.617,.644))
  }
  return {show,leave,frame}
}
