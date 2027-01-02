import { Euler,Group,Matrix4,Quaternion,Vector3 } from 'three'
import { type Joinery,k } from '../../../../galleria/kit.ts'
import type { DrawPart } from '../../batching.ts'
import { skin,oval } from '../../effigy/carving.ts'
import { phone } from '../plan.ts'
import { line } from './cord.ts'
import { flesh,tissue,head,lids,iris } from './faces.ts'
import { dress,upperArm,forearm,humerus,radius,palm,finger,thumb,wrist,camcorder } from './wardrobe.ts'

type Take='first'|'repeat'|'proof'
type Part=(name:string,draw:(g:Joinery)=>void)=>Group
const step=(a:number,b:number,t:number)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const down=new Vector3(0,-1,0)
const hook=new Vector3(phone[0],phone[1]+.175,phone[2]-.051)
const offset=(node:Group,x:number,y:number,z:number)=>new Vector3(x,y,z)
  .applyQuaternion(node.quaternion).add(node.position)

// The cup on the -X end is 97 mm off centre and sits 78 mm below
// the moulding. Its contact point, rather than the palm, tracks the ear.
// Swing the transmitter up about the ear pad. With 194 mm between
// pads the mouth stays behind the grille, just above the capsule.
const along=new Vector3(-.347,-.405,.846).normalize()
const out=new Vector3(.92,-.125,.372)
const across=new Vector3().crossVectors(along,out).normalize()
out.crossVectors(across,along)
const listening=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(along,out,across))
const earCup=new Vector3(.097,.078,0)
const roll=new Quaternion(), cameraQ=new Quaternion()
const turn=new Euler()
function orient(x:number,y:number,z:number) {
  return roll.setFromEuler(turn.set(x,y,z,'YXZ'))
}

function arm(part:Part,side:number,observer=false) {
  const upper=part('upper'+side,g=>{
    if(!observer)return upperArm(g,side)
    skin(g,[[-.341,.01,.01],[-.319,.068,.065],[-.279,.063,.071,0,.01],
      [-.227,.07,.075,0,.009],[-.178,.064,.073],[-.096,.08,.078],[-.008,.085,.088,0,.01],
      [.039,.072,.065],[.059,.012,.012]],0x3f3933,k.twill,12,5)
  })
  const lower=part('lower'+side,g=>{
    if(!observer)return forearm(g,side<0)
    skin(g,[[-.292,.031,.024],[-.254,.042,.037],[-.226,.048,.044],
      [-.208,.048,.047],[-.204,.059,.061],[-.149,.069,.061,.003,.007],
      [-.089,.066,.076],[-.011,.066,.067],[.019,.058,.053],[.046,.004,.004]],
      0x373330,k.twill,12,5)
  })
  // Two-link IK. The projected pole keeps the elbow outside the torso
  // and below the shoulder as the wrist rolls over the handset.
  const ray=new Vector3(),pole=new Vector3(),elbow=new Vector3()
  const basis=new Matrix4(),dorsal=new Vector3()
  function solve(shoulder:Vector3,hand:Vector3,tuck=0,palm?:Group) {
    ray.subVectors(hand,shoulder)
    const d=ray.length()
    ray.normalize()
    const a=(humerus*humerus-radius*radius+d*d)/(2*d)
    const b=Math.sqrt(Math.max(0,humerus*humerus-a*a))
    pole.set((.75-.56*tuck)*side,-1,-.25+.36*tuck)
    pole.addScaledVector(ray,-pole.dot(ray)).normalize()
    elbow.copy(shoulder).addScaledVector(ray,a).addScaledVector(pole,b)
    upper.position.copy(shoulder)
    upper.quaternion.setFromUnitVectors(down,ray.subVectors(elbow,shoulder).normalize())
    lower.position.copy(elbow)
    ray.subVectors(hand,elbow).normalize()
    if(palm){
      // Roll the cuff and watch with the back of the hand. The shortest
      // arc from straight down flips the cuff as the arm reaches the ear.
      ray.negate()
      dorsal.set(0,1,0).applyQuaternion(palm.quaternion)
      pole.crossVectors(ray,dorsal).normalize()
      dorsal.crossVectors(pole,ray)
      lower.quaternion.setFromRotationMatrix(basis.makeBasis(pole,ray,dorsal))
    }else lower.quaternion.setFromUnitVectors(down,ray)
  }
  return solve
}

function hands(part:Part,active:boolean) {
  const tag=active?'answer':'rest'
  const hand=part(tag,palm)
  if(!active)hand.scale.x=-1
  const thumbJoint=part(tag+':thumb',thumb)
  hand.add(thumbJoint)
  thumbJoint.position.set(-.025,.024,-.046)
  // Keep the middle and ring fingers together. The pointing finger
  // rests farther out, leaving the little finger curled back towards
  // the heel of the palm. The weight-bearing hand opens the other way.
  // On approach the outer fingers fan up before taking the load.
  const spread=active?[-.32,-.035,-.002,.124]:[-.114,-.031,-.012,.074]
  const bend=active?[1.531,1.053,1.028,.862]:[1.733,1.473,1.453,1.432]
  const hover=[1.671,1.027,1.17,1.391]
  // The manager rests a fanned hand towards the till. Counter-rotate
  // at the first joint as the heel drops, keeping three pads level.
  const flat=[1.471,1.424,1.391,1.417],fan=[-.226,-.063,.05,.211]
  const tips=spread.map((_,i)=>{
    const tip=part(tag+':digit'+i,g=>finger(g,i,!active))
    hand.add(tip)
    return tip
  })
  const fingertip=active?new Vector3(-.0098,-.0479,-.0224):new Vector3(-.0098,-.051,-.013112)
  const pad=new Vector3(),root=new Vector3()
  function grip(amount:number,reach=0,pressure=0,manager=false){
    const open=1-step(.05,.78,reach)
    const thumbAngle=manager?hand.rotation.x-.964:active?-.686-.094*pressure:-1.031-.068*pressure
    thumbJoint.rotation.set(.72*(1-open)*(1-amount),0,thumbAngle*open)
    // The outer pair wrap first, followed by the middle and index.
    for(let i=0;i<tips.length;i++){
      const u=step(.099*(3-i),1-.089*i,amount)
      const free=manager?flat[i]+hand.rotation.x+(i===0?.128*pressure:0):
        bend[i]+(i===0?(active?-.312:-.25):i===3?.192:0)*pressure
      const a=hover[i]
      const finger=tips[i],x=(i-1.5)*.0196
      // The index points past the middle pair until its pad hooks over
      // the grip. Roll the outer knuckles around the cylindrical handle.
      const splay=active?.893+.107*open:1+(i===3?1.24:.39)*pressure
      finger.rotation.set(-(a+(free-a)*open)*(1-u),(manager?fan[i]:spread[i]*splay)*(1-u),0,'YXZ')
      // Leave a 1.3 mm gap between the index and middle pivots so
      // their proximal folds can clear each other during opposition.
      const knuckle=x-(active&&i===0 ? .0013 : 0)
      finger.position.set(knuckle,.019,.032).sub(root.set(x,0,0).applyQuaternion(finger.quaternion))
      if(u>0&&i!==1){
        const twist=orient((i===0?.109:i===2?-.105:-.284)*u,0,0)
        finger.position.applyQuaternion(twist)
        finger.quaternion.premultiply(twist)
      }
    }
    // The tip of the middle finger is the nearest point to the desk.
    // Keep it in plate coordinates before either optical pass is drawn.
    pad.copy(fingertip).applyQuaternion(tips[1].quaternion)
      .add(tips[1].position).multiply(hand.scale).applyQuaternion(hand.quaternion)
    // The supporting hand is positioned by its planted pad, so the
    // wrist can take the weight without the fingertips sliding.
    if(!active)hand.position.sub(pad)
    pad.add(hand.position)
    return offset(hand,active?wrist[0]:-wrist[0],wrist[1],wrist[2])
  }
  return {hand,grip,pad}
}

function observer(part:Part) {
  const coat=part('jacket',g=>{
    // The raised view over the ticket tray sees below the hem in the
    // reflection. Carry both trouser legs behind the opaque apron.
    for(const s of [-1,1])skin(g,[
      [-1.402,.079,.078,.015,.008,.142*s],[-1.088,.088,.088,.041*s,.007,.128*s],
      [-.947,.098,.095,.029*s,.009,.113*s],[-.856,.087,.104,.016*s,.008,.101*s],
      [-.692,.094,.112,.005,.004,.087*s],[-.57,.089,.098,.003,.005,.083*s]
    ],0x211f20,k.twill,14,5)
    skin(g,[[-.696,.194,.129,.001,.008],[-.677,.203,.138,0,.006],
      [-.643,.205,.137,.003,.009],[-.486,.188,.136,0,.012],[-.312,.187,.138,0,.008],
      [-.198,.193,.143],[-.084,.211,.147],[-.028,.219,.135],[.033,.185,.112],
      [.072,.104,.104],[.094,.017,.012]],0x292627,k.twill,16,6)
    skin(g,[[0,.105,.11],[.053,.111,.094],[.118,.126,.117,-.017],[.13,.09,.068]],0x100f11,k.twill,14)
    skin(g,[[.05,.054,.054,.034],[.134,.054,.051,.042],[.184,.047,.049,.047]],flesh,tissue,10)
  })
  const face=part('operator',g=>{
    skin(g,[[-.107,.019,.026,.052],[-.094,.043,.055,.032],[-.058,.065,.078,.011],
      [.002,.076,.092],[.056,.078,.085],[.102,.046,.055]],0x694532,tissue,14)
    oval(g,[0,.058,-.03],.091,.072,.107,0x121011,k.cloth,12)
    skin(g,[[-.049,.079,.061,-.041],[.037,.082,.079,-.031],[.094,.065,.069,-.021]],
      0x110f10,k.cloth,14)
    skin(g,[[.039,.09,.108,-.014],[.046,.094,.11,-.014],[.059,.092,.107,-.014],
      [.098,.079,.096,-.014],[.125,.047,.059,-.016],[.135,.007,.007,-.017]],
      0x181718,k.twill,14)
    oval(g,[.004,.05,.091],.081,.009,.069,0x151416,k.cloth,12)
  })
  const camera=part('camcorder',camcorder)
  const left=arm(part,-1,true),right=arm(part,1,true)
  return (time:number)=>{
    const steady=step(.58,1.69,time), notice=step(1.12,1.62,time)
    const track=step(2.84,3.48,time), shiver=Math.sin(4.18*time)*.004
    // A short step follows the pan. Keep the lens over the gap in
    // the tariff board, behind the glass but clear of the grille.
    coat.position.set(-3.649+.039*notice+.084*track,1.54+.013*steady-.014*track+shiver,
      -5.321+.077*track)
    coat.rotation.set(.072+.051*notice,.17+.141*track,-.037+.052*track,'YXZ')
    face.position.copy(offset(coat,0,.193,.055))
    face.rotation.set(.15-.108*steady+shiver,.484-.165*track,.025,'YXZ')
    camera.position.copy(offset(face,0,-.029,.271))
    camera.position.y-=.024*(1-steady)
    camera.quaternion.copy(face.quaternion).multiply(orient(.053*(1-steady),.012*Math.sin(time*3),-.025))
    left(offset(coat,-.196,-.008,.011),offset(camera,-.095,-.048,-.021))
    right(offset(coat,.196,-.008,.011),offset(camera,.095,-.048,-.021))
  }
}

export async function cast(part:DrawPart,handset:Group,yieldFrame:()=>Promise<void>) {
  // M1 can still be drawing the court while K triggers this build.
  // Split preparation at completed joints, never during an exposure.
  let start=performance.now()
  async function checkpoint(){
    if(performance.now()-start<5)return
    await yieldFrame()
    start=performance.now()
  }
  // Keep the print's two optical layers separate. Moving the same rig
  // across layers for the photograph avoids a second set of skin meshes.
  const holder=part('players:counter',()=>{}), negative=part('specimen:negative',()=>{})
  const employee=new Group(), visitor=new Group()
  holder.add(employee)
  negative.add(visitor)
  const join=(parent:Group,prefix:string):Part=>(name,draw)=>{
    const node=part(prefix+name,draw)
    parent.add(node)
    return node
  }
  const tailor=join(employee,'players:')
  const shoulders=new Group(),neck=new Group()
  employee.add(shoulders,neck)
  const actors:{uniform:Group;face:Group}[]=[]
  for(const second of [false,true]){
    const uniform=tailor(second?'manager':'usher',g=>dress(g,second))
    await checkpoint()
    const face=tailor(second?'manager:head':'usher:head',g=>head(g,second))
    shoulders.add(uniform)
    neck.add(face)
    actors.push({uniform,face})
    await checkpoint()
  }
  const eyes=tailor('eyes',lids)
  neck.add(eyes)
  eyes.position.y=.009
  const pupils=[-1,1].map(s=>{
    const socket=new Group()
    socket.position.set(s*.032,0,.07)
    socket.rotation.y=s*.46
    eyes.add(socket)
    const pupil=tailor('iris'+s,iris)
    socket.add(pupil)
    return {s,pupil}
  })
  const near=arm(tailor,1),far=arm(tailor,-1)
  await checkpoint()
  const grab=hands(tailor,true),other=hands(tailor,false)
  await checkpoint()
  const look=observer(join(visitor,'specimen:'))
  await checkpoint()
  handset.position.copy(hook)
  const wind=line(tailor,handset)

  function pose(time:number,take:Take) {
    const again=take==='repeat', proof=take==='proof'
    const layer=proof?negative:holder
    if(employee.parent!==layer)layer.add(employee)
    visitor.visible=again
    if(again)look(time)
    for(const [i,{uniform,face}] of actors.entries())uniform.visible=face.visible=(i===1)===again
    const t=time+(again?.47:0)
    const listen=step(.42,.89,t), glance=step(1.34,1.85,t)
    const reach=step(1.81,2.55,t), curl=step(2.41,2.69,t)
    const lift=step(2.7,3.61,t), turnToGlass=step(4.01,4.51,t)
    const lean=step(1.65,2.43,t)-step(3.07,3.73,t)*.84
    const breath=.004*Math.sin(3.21*t), pulse=.003*Math.sin(6.26*t)
    const hold=step(3.14,3.83,t)-.56*step(4.18,4.77,t)
    const shiftX=proof?.082:0, shiftY=proof?.098:0, shiftZ=proof?-.249:0
    shoulders.position.set(-2.682+.071*lean+shiftX,1.282+(again?.049:0)-.031*lean+breath+shiftY,
      -4.405+.087*lean+shiftZ)
    shoulders.rotation.set(.115+.145*lean,-.081-.092*lean,-.168-.086*lean+.046*lift,'YXZ')
    neck.position.copy(offset(shoulders,.005+.012*hold,.203-.009*hold,.079))
    neck.rotation.set(.204-.147*listen+.269*glance-.316*lift+(-.023+(again?.024:0))*turnToGlass+pulse,
      -.359+.208*listen+.674*glance-.684*lift+(.269-.034*step(4.5,5.52,t))*turnToGlass-(proof?.39:0),
      -.025-.081*listen+.046*glance-.089*lift+.079*turnToGlass-.109*hold,'YXZ')
    const blink=(at:number)=>step(at-.068,at,t)-step(at,at+.105,t)
    // The eyes find the ringing phone before the head turns. On hearing
    // the voice they look to the glass, then settle on the camera.
    const locate=step(1.225,1.31,t)-step(2.58,3.26,t)
    const focus=step(3.744,3.87,t)-step(4.19,4.54,t)
    const flinch=step(.38,.53,t)-step(.57,1.15,t)
    const x=.00255*locate+.0024*focus+.00031*Math.sin(4*t)-.0015*flinch
    const y=.00061-.0017*locate-.00051*hold+.00024*Math.cos(5.1*t)+.00042*flinch
    const squint=again?.90-.081*focus:1.025+.052*flinch
    eyes.scale.y=(squint-.099*locate-.085*hold)*(1-.96*(blink(.533)+blink(1.73)+blink(3.59)))
    for(const {s,pupil} of pupils) {
      // The angled sockets project the corneal apex 1.9 mm outwards.
      // Counter that offset before converging on the closer receiver.
      const a=x-s*(.00211+.00062*locate)
      pupil.position.set(a,y,-a*a/.037)
    }
    // The supporting arm takes the weight just before the reach. The
    // palm turns in over the worktop, then relaxes when the ear takes over.
    const brace=step(1.61,2.31,t)-step(3.05,3.74,t)
    other.hand.position.set((again?-3.134:-2.826)+shiftX,.96542+shiftY,-4.109+shiftZ)
    // In the second take the weight settles on the outside of the
    // hand. Only the index lifts at the ring. The usher braces inwards.
    if(again)other.hand.rotation.set(.03-.082*brace,-.497-.084*brace+.032*hold,-.064,'YXZ')
    else other.hand.rotation.set(.094-.077*brace,.708-.177*brace-.082*hold,-.099,'YXZ')
    const pressure=again?flinch:.55*brace+.17*flinch+.14*hold
    far(offset(shoulders,-.166,-.006,0),other.grip(0,0,pressure,again),again?.11:-.15,other.hand)
    // Let the lower cup swing clear of the mouth as the ear takes
    // the weight. The wrist settles back when the face turns to glass.
    const settle=step(3.06,3.56,t)*(1-turnToGlass)
    cameraQ.copy(neck.quaternion).multiply(orient(.014*settle,.138*settle,0)).multiply(listening)
    const contact=offset(neck,.083,-.006,.004).add(earCup.clone().applyQuaternion(cameraQ))
    const start=hook.clone()
    start.x+=shiftX
    start.y+=shiftY
    start.z+=shiftZ
    handset.position.copy(start).lerp(contact,lift)
    handset.position.y+=.112*Math.sin(Math.PI*lift)
    handset.position.z+=.038*Math.sin(Math.PI*lift)
    // Lift the cups free of both hooks before rolling the handset. Lead
    // with the knuckles, exposing the palm and cuff together to the lens.
    const tilt=step(2.755,3.423,t)
    handset.quaternion.identity().slerp(cameraQ,tilt)
    wind(lift,proof)
    const rest=new Vector3(-2.50+shiftX,.98723+shiftY,-4.021+shiftZ)
    grab.hand.position.copy(rest).lerp(handset.position,reach)
    grab.hand.position.y+=.133*Math.sin(Math.PI*reach)
    // Set the wrist just before closing the fingers, then let the
    // forearm take over as both cups sweep clear of the cradle.
    const lead=.127*(step(2.16,2.51,t)-step(2.852,3.18,t))
    grab.hand.quaternion.copy(orient(-.052,-.786,.095)).slerp(handset.quaternion,reach)
      .multiply(orient(.664*tilt+.112*Math.sin(Math.PI*tilt)+lead,0,0))
    near(offset(shoulders,.166,-.006,0),grab.grip(curl,reach,flinch),lift,grab.hand)
  }
  pose(0,'first')
  return {pose,palms:[grab.pad,other.pad] as [Vector3,Vector3]}
}
