import * as T from 'three'
import {frame,links,roomAt,crossRift,type Floor,type Zone,type Flags,type Pose,type Rift} from '../shared/world'
import {Regions,type Lifecycle,type Frame,type Save,type Sound,type ZoneDef} from '../shared/registry'
import {hatch,offset,nearby} from '../shared/dispatch'
import {jointShape} from '../shared/survey'
import type {Block} from '../shared/kit'
import type {Physics} from '../shared/physics'
import {pullE,interlockVisible} from '../main/stair-latch'
import {fileLeak} from '../main/continuity'
import {createStory,type Story,type StorySave} from '../main/story'
import {officeMotion} from '../main/office-state'
import {reversal,imagePosition} from '../main/hotel/return'
import {serviceCall} from '../main/hotel/service-call'
import {consoleMotion} from '../main/hotel/console-motion'
import {elevator} from '../main/lift-control'
import {interaction,textFor,nextNote,clueFor} from '../main/case'
import {pressure} from '../main/plant/pressure'
import {sumpPhase} from '../main/pools/spout'
import {clearSeat} from '../main/north/seat-plan'
import {boarding,clearRungs} from '../main/pools/climb'
import {waters,lockerTravel} from '../main/pools/data'
import {walker} from './walker'
import {soundscape} from './audio'
import {providers} from './providers'
import {streaming,flightHome} from './stream'
import {neutral,type Intent} from './input'
import type {Layer} from './layer'

const home=frame('L0')
export function fresh():Save{
  return {version:7,floor:'L0',pose:home.pose({x:-16.27,y:0,z:2.35,yaw:-1.351,pitch:-.031}),
    flags:{l0Wait:Math.random()<.5?1:0},visited:['desk'],elapsed:0}
}
type Mounted=Layer&{hooks:Lifecycle;state:Frame}
const animated:Record<string,number>={power:3.6,drain:7.2,ledger:.39,paper:.69,mirror:.38,done:2.1,master:.54,badge:.71,tape:.72,record:.32,preview:.32,waterdoor:.38}
type Options={
  rig:Physics;cam:T.PerspectiveCamera
  build:(def:ZoneDef,signal:AbortSignal)=>Promise<Layer>
  problem:(err:unknown)=>void;cut:()=>void;changed:()=>void
}
export function game(o:Options){
  const {rig,cam}=o
  const scene=new T.Scene(),sound=soundscape(rig),lift=elevator()
  const p={...fresh().pose},local={...p},visitor={...p},flags:Flags={},motion:Flags={}
  const body=walker(p,rig,sound)
  const ids=new Set<Zone>(),visited=new Set<string>(),heard=new Set<string>()
  const frustum=new T.Frustum(),vp=new T.Matrix4(),box=new T.Box3()
  let floor:Floor='L0',room='',tag='',clock=0,story:Story|undefined,archive=false
  let scenes:NonNullable<Save['scenes']>={}
  let disarm=false,caption='',prompt='',objective='',timeLeft=0,progress=0,press='',pressed=false,delay=0
  let loadJob:Promise<void>|null=null,cue='',transferring=false,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let climbing:ReturnType<typeof boarding>|null=null
  let crossings=0
  let persistentKey='',stepIn=0,lastNotes='',status='',under=false
  let notice='',reading=0,returnTime=-1,returnStep=0
  function say(text:string,seconds=5.9){
    notice='';reading=0
    caption=text;timeLeft=seconds
    if(text)lastNotes=text
  }
  function speak(id:Zone,e:Sound){sound.cue(e.cue,frame(id).world(...e.at),e.gain)}
  const counterBell=serviceCall(e=>speak('H+2',e))
  function visible(b:Block){
    const [x,y,z]=home.world(b.x,b.y,b.z)
    box.min.set(x-b.w/2,y-b.h/2,z-b.d/2);box.max.set(x+b.w/2,y+b.h/2,z+b.d/2)
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    return frustum.intersectsBox(box)
  }
  function officeBoxes(){
    const l=areas.active.get('L0')!
    return l.solids.map(s=>jointShape(s,l.joints,{copywet:+!!flags.copy})).filter((a):a is Block=>!!a)
  }
  function remember(){
    if(story)scenes.L0=story.save().active
    for(const l of areas.active.values())if(l.hooks.snapshot)scenes[l.def.id]=l.hooks.snapshot()
  }
  function startStory(){
    if(story)scenes.L0=story.save().active
    if(floor!=='L0'){story=undefined;return}
    Object.assign(visitor,home.pose(p,true));archive=!!flags.copy
    story=createStory({flags,resume:scenes.L0 as StorySave['active'],player:visitor,solids:officeBoxes(),visible,reduced:reduce,
      emit:e=>{
        if(e.cue==='dispatch'){
          if(!ids.has('M−1')){say('背门未接通。推开侧门回布草间。');return}
          if(flags.night&&!flags.l0Posted&&!flags.l0Hatch&&room==='ghost'){
            flags.l0Hatch=1
            speak('L0',{cue:'latch',at:[hatch.x,1.06,-9.03]})
            o.changed()
          }
        }
        else speak('L0',{cue:e.cue,at:[e.x,e.y,e.z],gain:e.gain})
        if(e.cue==='fold'||e.cue==='retry'){body.reset();o.cut();tag=''}
      }})
    Object.assign(p,home.pose(visitor))
  }
  async function mount(def:ZoneDef,signal:AbortSignal):Promise<Mounted>{
    const l=await o.build(def,signal)
    if(signal.aborted){l.dispose();signal.throwIfAborted()}
    const hooks=def.connect?.({
      clear:(from,to,optical=false)=>rig.line(...l.f.world(...from),...l.f.world(...to),.035,optical),
      sound:e=>speak(def.id,e),narrate:say,rift,objective:t=>{objective=t},prompt:t=>{prompt=t}
    })??{}
    hooks.restore?.(scenes[def.id])
    const state:Frame={circuits:new Float32Array(10).fill(1),exposure:1,dt:0,time:clock,flags,feet:l.f.pose(p,true),motion,room:'',moving:false,use:false,bell:false,sprint:false,crouch:false}
    l.update(motion)
    rig.add(def.id,l);rig.sync(motion)
    scene.add(l.root)
    return {...l,hooks,state,dispose(){if(hooks.snapshot)scenes[def.id]=hooks.snapshot();hooks.dispose?.();rig.remove(def.id);l.dispose()}}
  }
  const areas=new Regions<Mounted>(mount)
  const stream=streaming(areas,ids,o.problem)
  providers((id,load)=>{ids.add(id);areas.register(id,load)},()=>{
    if(!transferring&&floor==='M−1')transfer('M1',frame('M1').pose({x:-35.45,y:0,z:-3.62,yaw:0,pitch:-.10}),'')
  })
  function updateArea(dt:number,k:Intent){
    const entry=areas.active.get(floor)!
    Object.assign(entry.state,{dt,time:clock,room,feet:local,use:k.use,moving:body.moving,bell:k.bell,sprint:k.sprint,crouch:k.crouch})
    entry.hooks.update?.(entry.state)
  }
  function apply(dt:number,snap=false){
    officeMotion(motion,story?.frame,flags,dt,snap)
    // Never expose a black hole to a late provider. The safety latch
    // waits for mounted geometry, even during a restore at the sill.
    const open=!!flags.l0Hatch&&!!motion.dispatch&&areas.active.has('M−1')&&floor==='L0'
    const stroke=open?(snap?1:Math.min(1,(motion.dispatchStroke??0)+dt/.659)):0
    motion.dispatchStroke=stroke
    motion.dispatchSwing=stroke*stroke*(3-2*stroke)
    motion.deckStart=flags.deckStart??0
    // One droplet falls 3.11 m under gravity. The clock is also used by
    // the ripple and the localized hit, so both survive a pause or a reload.
    motion.sumpDrop=flags.drain?1:sumpPhase(clock).y
    motion.leakDrop=Math.max(0,1-(fileLeak.interval-clock%fileLeak.interval)/.796)**2
    motion.backwards=floor==='H+2'?imagePosition(flags,clock):0
    for(const key of Object.keys(animated)){
      const target=key==='waterdoor'?+(!!flags.drain&&!!flags.power):+(!!flags[key])
      const current=motion[key]??target
      const k=dt/animated[key]
      motion[key]=snap?target:Math.max(current-k,Math.min(current+k,target))
    }
    if(floor==='B−2'||areas.active.has('B−2'))pressure(motion,clock)
    motion.locker17=floor==='P−1'?lockerTravel(motion.locker17??0,motion.tape,local.x,local.z,dt,snap):motion.tape
    if(floor==='H+2'&&!snap){
      const hint=counterBell.run(clock,room,flags,motion)
      if(hint&&timeLeft<=0&&!progress)say(hint,3.44)
    }else motion.hotelBell=0
    const plugged=(motion.pullCord??0)<.39
    consoleMotion(motion,press==='finish'?progress:0)
    if(!snap&&plugged&&motion.pullCord>=.39&&floor==='H+2'){
      speak(floor,{cue:'unplug',at:[8.586,1.234,5.63],gain:.72})
      say('两段录音相差一天。敲击和刮擦分毫不差。',3.33)
    }
    if(snap)lift.restore(p,floor,flags,motion,clock)
    for(const l of areas.active.values())l.update(motion)
    rig.sync(motion)
  }
  function arrive(at:Floor,pose:Pose,cut:boolean,crouched=false){
    floor=at;Object.assign(p,pose)
    setLocal()
    if(cut&&at==='P−1'&&clearRungs(local,!!flags.diving))Object.assign(p,frame(at).pose(local))
    if(cut&&at==='N+1'&&clearSeat(local))Object.assign(p,frame(at).pose(local))
    if(cut){body.reset();o.cut()}
    tag='';room='';prompt='';objective='';press='';progress=delay=0;pressed=true
    lift.reset();climbing=null;counterBell.reset();returnTime=-1;returnStep=0
    startStory();apply(0,true)
    identify()
    body.posture(!flags.diving&&!story?.frame.hide&&(crouched||!rig.canStand(p)))
    body.settle(0,floor,motion,clock,story?.frame.eye,true)
    under=body.under
    stream.reset()
    stream.seek(floor,p,flags,tag,clock)
    objective=story?.frame.objective||nextNote(floor,flags,room)
    updateArea(0,neutral())
  }
  async function boot(save:Save){
    if(loadJob)await loadJob
    story=undefined
    scenes={...save.scenes}
    for(const l of areas.active.values()){
      l.state.circuits.fill(1);l.state.exposure=1
      l.hooks.restore?.(scenes[l.def.id])
    }
    Object.keys(flags).forEach(k=>delete flags[k]);Object.assign(flags,save.flags)
    Object.keys(motion).forEach(k=>delete motion[k])
    seat(save)
    visited.clear();for(const r of save.visited)visited.add(r)
    heard.clear()
    // Legacy saves did not distinguish entry from delivery. Give
    // unresolved leads one opportunity to appear after upgrading.
    for(const r of save.clues??[])heard.add(r)
    say('',0);lastNotes='';clock=save.elapsed
    let source=save.floor
    // Resolve older saves taken after crossing C/D without entering the
    // office. Use the actual supporting tread (the flights overlap in XZ).
    if(source===links.C.b.f||source===links.D.b.f){
      await areas.load('flights')
      const {x,y,z}=save.pose,ground=rig.support(x,y,z)
      if(ground?.zone==='flights')source=flightHome(source,ground.id)
    }
    await stream.load(source)
    if(source==='L0'&&flags.l0Hatch&&nearby(save.pose,flags)&&ids.has('M−1'))await areas.load('M−1')
    arrive(source,save.pose,true,save.crouched)
    // A resumed eye can already be at a portal. Mount the far floor before
    // the first image and before accepting input at an unsupported sill.
    if(tag&&tag!=='H')for(const id of areas.wanted)await areas.load(id)
    else await stream.readyView()
    if(!rig.support(p.x,p.y,p.z)&&!flags.diving&&!flags.l0Hide)throw Error('存档位置没有地板支撑')
    if(!flags.diving&&floor==='P−1'&&local.y< -4)throw Error('存档水位异常')
  }
  function seat(s:Save){
    if(s.floor!=='P−1')flags.diving=0
    else if(flags.diving){
      const v=frame(s.floor).pose(s.pose,true),w=waters.abyss
      if(v.x<w.l||v.x>w.r||v.z<w.t||v.z>w.b||v.y<w.bottom||v.y>0)throw Error('存档水下位置无效')
    }
  }
  function transfer(to:Floor,pose:Pose,key:string){
    if(transferring)return
    disarm=true;transferring=true;prompt='';progress=0
    loadJob=stream.load(to).then(async()=>{
      arrive(to,pose,true)
      await stream.readyView()
      if(key){
        sound.cue(key);say(textFor(key))
        if(key==='redial')returnTime=clock+.364
      }
      else say('商场联调替身 · 西门电话',3.2)
    }).catch(e=>{o.problem(e);stream.reset()}).finally(()=>{loadJob=null;transferring=false;o.changed()})
  }
  function crossDispatch(){
    if(floor!=='L0'||!flags.l0Hatch||!areas.active.has('M−1')||room!=='ghost')return
    const q=home.pose(p,true)
    if(q.z>hatch.z||Math.abs(q.x-hatch.x)>hatch.half)return
    if(motion.dispatchSwing<.996){p.z=home.oz+hatch.z+.001;return}
    const dest=crossRift('dispatch',room,flags)
    if(!dest)return
    const x=p.x+offset[0],y=p.y+offset[1],z=p.z+offset[2]
    if(rig.support(x,y,z)?.zone!==dest.floor){
      p.z=home.oz+hatch.z+.001
      say('背门另一侧没有落脚处。侧门回布草间。');return
    }
    // This is one continuous step. Do not call arrive(), body.reset()
    // or the tape cut used for redial. Do not turn a held bar into the
    // first interaction in the receiving zone.
    remember()
    Object.assign(p,{x,y,z})
    floor=dest.floor;room=dest.room;tag='';story=undefined;setLocal()
    flags.l0Posted=1;delete flags.l0Hatch;delete flags.l0Seal
    visited.add(room);counterBell.reset();disarm=pressed=true
    prompt=press=cue='';progress=delay=0;crossings++
    sound.cue('dispatch');say(textFor('dispatch'))
    stream.reset();o.changed()
  }
  function rift(key:Rift){
    if(key==='dispatch')return
    const crossing=crossRift(key,room,flags)
    if(!crossing||transferring)return
    transfer(crossing.floor,crossing.pose,key)
  }
  function setLocal(){Object.assign(local,frame(floor).pose(p,true))}
  function identify(){
    let old=floor
    const ground=rig.support(p.x,p.y,p.z)
    // The static H walks exist only at the sills. While in motion the
    // passenger belongs to the car even when support() sees no landing.
    tag=lift.active?'H':ground&&['flights','lift','J'].includes(ground.zone)?ground.id:''
    if(ground&&!tag&&!lift.active&&!climbing&&!flags.diving)floor=ground.zone as Floor
    if(ground?.zone==='flights'){
      const home=flightHome(floor,tag)
      if(home!==floor&&areas.active.has(home))floor=home
    }
    if(floor!==old){counterBell.reset();startStory()}
    setLocal()
    const def=areas.active.get(floor)!.def
    const here=tag||def.roomAt?.(local.x,local.z)||roomAt(floor,local.x,local.z)
    if(here&&here!==room){
      room=here
      if(!tag)visited.add(here)
    }
  }
  function roomClue(dt:number){
    // A room boundary can fall inside the last line of dialogue. Never
    // erase that line. Re-evaluate only the room the visitor is still in.
    const event=story?.frame
    if(event?.caption||event?.stage==='blackout'||event?.stage==='caught'){
      if(notice)say('',0)
      return
    }
    if(notice){
      if((reading+=dt)>=1.2){heard.add(notice);notice='';o.changed()}
      return
    }
    if(timeLeft>0||tag||progress||climbing||lift.active||heard.has(room)||flags.done)return
    const line=clueFor(room,flags)
    if(line){say(line);notice=room}
  }
  function approach(dt:number,k:Intent){
    if(!k.use)pressed=false
    const mark=interaction(room,local,body.eye,flags,v=>{
      const [x,y,z]=frame(floor).world(...v)
      // The endpoints sit on (or just proud of) the controls. A long
      // ray allowance would let a hand pass through a board or a housing.
      return rig.line(p.x,p.y+body.eye,p.z,x,y,z,.012)
    },clock,body.zoom,k.use&&progress>0?press:'')
    if(!mark||pressed){progress=delay=0;press='';return}
    if(mark.id==='hotelBell'){
      delay=progress=0;press=''
      if(!k.use)prompt='E  '+mark.name
      else{counterBell.tap(clock);pressed=true}
      return
    }
    prompt=mark.hint||'按住 E  '+mark.name
    if(mark.hint||!k.use||press!==mark.id){progress=delay=0;press=mark.id}
    if(mark.hint||!k.use)return
    delay+=dt;progress=Math.min(1,delay/mark.delay)
    if(progress<1)return
    pressed=true;delay=progress=0;prompt=''
    const id=mark.id
    if(id==='waterdoor'){rift('waterdoor');return}
    speak(floor,{cue:mark.ladder?'grip':id,at:mark.at})
    if(mark.ladder){
      climbing=boarding(mark.ladder,[local.x,local.y,local.z],id==='dive')
      body.posture(false)
      return
    }
    flags[id==='finish'?'done':id]=1
    if(id==='record'||id==='preview')flags.deckStart=clock
    if(id==='record')flags.preview=0
    say(textFor(id,flags),id==='master'?9:6.71)
    o.changed()
  }
  function climb(dt:number){
    if(!climbing)return
    const v=climbing
    v.k=Math.min(1,v.k+dt/v.duration)
    const position=v.position(v.k),step=v.tread(local.y,position[1])
    if(step)speak('P−1',{cue:'rung',at:step})
    if((local.y<-.41)!==(position[1]<-.41))speak('P−1',{cue:v.enter?'dive':'ladder',at:position})
    ;[p.x,p.y,p.z]=frame('P−1').world(...position)
    if(v.k>=1){
      flags.diving=+(v.enter&&v.deep)
      if(flags.diving)say('按空格上浮，按 C 下潜。爬梯在池壁两端。',4.5)
      o.changed()
      climbing=null
    }
  }
  function tick(dt:number,k:Intent){
    if(transferring||dt<=0||!areas.active.has(floor))return
    if(!k.use)disarm=false
    if(disarm)k={...k,use:false}
    clock+=dt;timeLeft-=dt;stepIn+=dt
    if(timeLeft<=0)caption=''
    counterBell.key(k.use)
    body.move(dt,k,!!story?.frame.hold||lift.active||!!climbing,floor,flags,motion)
    climb(dt)
    crossDispatch()
    identify()
    prompt='';objective=nextNote(floor,flags,room)
    let landingChime:Sound['at']|undefined
    if(story){
      Object.assign(visitor,local)
      const f=story.step(dt,{...k,moving:body.moving,steady:body.steady,zoom:body.zoom,eye:body.eye})
      Object.assign(p,home.pose(visitor))
      if(!archive&&flags.copy&&f.archive>.93){archive=true;story.setSolids(officeBoxes())}
      prompt=f.prompt;progress=f.progress;objective=f.objective
      if(f.caption!==cue){cue=f.caption;if(cue)lastNotes=cue}
      if(f.hold||Math.hypot(local.x-visitor.x,local.z-visitor.z)>.21)identify()
    }else if((floor==='H+2'||floor==='00')&&!climbing){
      if(floor==='H+2'&&!lift.active){
        const text=reversal(flags,clock,room,local,body.eye,rig,body.zoom)
        if(text)say(text,4.75)
      }
      const car=lift.move(dt,p,floor,flags,motion,k.use,stream.ready,(name,at)=>{
        if(name==='arrive')landingChime=at
        else sound.cue(name,at)
      },clock)
      // identify() ran before the actuator moved the passenger. Update
      // both datums now so a region receives this tick's actual feet.
      const changed=car.dest&&floor!==car.dest
      if(car.dest)floor=car.dest
      if(lift.active||car.dest)setLocal()
      if(changed)o.changed()
      if(car.prompt||lift.active){prompt=car.prompt;progress=0;pressed=true;delay=0}
      else if(!tag)approach(dt,k)
    }else if(tag==='E'&&floor==='N+1'&&!flags.paper){
      progress=delay=0;press=''
      if(!k.use)pressed=false
      if(interlockVisible(p,body.eye,body.zoom,rig)){
        if(!pressed)prompt='E  试拉后梯门'
        if(k.use&&!pressed){
          sound.cue('interlock',pullE)
          say('门闩卡住了。门牌上写着「回 06 总机接通回线」。',4.78)
          pressed=true;prompt=''
        }
      }
    }else if(!tag&&!climbing&&!floor.startsWith('M'))approach(dt,k)
    else progress=0
    if(transferring)return
    updateArea(dt,disarm?{...k,use:false}:k)
    if(transferring)return
    apply(dt)
    roomClue(dt)
    body.settle(dt,floor,motion,clock,story?.frame.eye,lift.active)
    if(body.under!==under){under=body.under;sound.cue('dive',undefined,.47)}
    const location=areas.active.get(tag==='H'?'lift':tag==='J'?'J':tag?'flights':floor)?.def
    const bed=location?.ambienceAt?.(room,flags)??location?.ambience
    if(bed)sound.update(p,body.eye,bed,under,{floor,room,flags,motion,dt,clock,lamps:story?.frame.lamps})
    // A positional feed belongs to the listener's current floor. Ring
    // after the change, otherwise the old floor fades out the chime.
    if(landingChime)sound.cue('arrive',landingChime)
    // The unfinished call walks two paces along the carpet behind the
    // original landing. Keep these world positions fixed if the eye turns.
    if(returnTime>=0&&clock>=returnTime){
      if(floor==='L0')speak('L0',{cue:'foot',at:returnStep?[-15.32,.081,2.089]:[-16.27,.081,2.35],gain:returnStep?.62:.48})
      returnStep++
      returnTime=returnStep===2?-1:returnTime+.497
    }
    if(!lift.active)stream.seek(floor,p,flags,tag,clock,lift.destination)
    if(stepIn>.72){
      stepIn=0
      const key=floor+room+JSON.stringify(flags)
      if(key!==persistentKey){persistentKey=key;o.changed()}
    }
  }
  function save():Save|null{
    if(transferring||climbing||lift.active||story?.frame.stage==='blackout'||story?.frame.stage==='caught')return null
    if(tag==='H'&&Math.abs(frame(floor).oy-p.y)>.3)return null
    if(story?.changingShelter)return null
    remember()
    return {version:7,floor,pose:{...p},crouched:rig.crouched||undefined,scenes:{...scenes},visited:[...visited],clues:[...heard],flags:{...flags},elapsed:clock}
  }
  function inspect(){
    return {floor,room,tag,y:body.eye,flags:{...flags},pose:{...p},local:{...local},motion:{...motion},under:body.under,
      visited:[...visited],clues:[...heard],clip:story?.frame,active:[...areas.active.keys()],wanted:[...areas.wanted],
      loading:transferring,ride:lift.active,ground:rig.support(p.x,p.y,p.z)?.id,solids:rig.count,time:clock,
      audio:sound.live,prompt,progress,objective,caption:story?.frame.caption||caption}
  }
  return {scene,areas,sound,p,local,body,rig,boot,save,inspect,tick,installed:(id:Zone)=>ids.has(id),flags,motion,visited,say,
    get crossings(){return crossings},
    get closedCar(){return lift.active&&!motion.liftTop&&!motion.liftBottom},
    get roomTitle(){return areas.active.get(floor)?.def.titles?.[room]},
    get floor(){return floor},get room(){return room},get tag(){return tag},get clock(){return clock},
    get note(){return lastNotes},get pauseSave(){return !lift.active&&!climbing&&!transferring},
    get event(){return story?.frame},get loading(){return transferring},get pending(){return loadJob},
    get prompt(){return prompt},get objective(){return objective},get progress(){return progress},get caption(){return story?.frame.caption||caption},
    reduce(v:boolean){reduce=v;story?.reduce(v)},
    dispose(){areas.dispose();rig.dispose();sound.dispose()}}
}
export type Game=ReturnType<typeof game>
