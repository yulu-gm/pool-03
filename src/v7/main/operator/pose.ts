import * as T from 'three'
import type {Operator} from '../../../operator'
import {camera,count,head,left,pi,right,torso} from './tailor'
const {min,max,sin,cos,sqrt,abs,hypot}=Math
const V=T.Vector3
const up=new V(0,1,0),sides=[-1,1]
const ease=(k:number)=>k*k*(3-2*k)

// A diagonal pivot between walking forward and backing up has no clear
// passing lane. Gather the free boot beside its partner before pushing
// off together. Both halves are monotone, and the planted toe stays put.
function collect(swing:number,support:number){
  const t=min(swing,1-swing),touch=(1-support)/(2-support)
  const u=.437*T.MathUtils.smoothstep(t,0,touch)+.063*T.MathUtils.smoothstep(t,touch,.5)
  return swing<.5?u:1-u
}

// Local +Y is the length of a link. The two consecutive matrices of a
// limb have a common hinge axis, so the cloth between them can bend
// without pinching closed at a fully folded elbow.
export function skeleton(){
  const bones=Array.from({length:count},()=>new T.Matrix4())
  const lat=new V(),back=new V(),travel=new V(),flat=new V(),length=new V(),normal=new V()
  const footLat=new V(),footBack=new V(),legLat=new V(),legBack=new V(),hipLat=new V()
  const direction=new V(),pole=new V(),bend=new V(),arm=new V(),target=new V()
  const hip=new V(),neck=new V(),chest=new V(),stance=new V(),strideHip=new V()
  const turn=new T.Euler(0,0,0,'YXZ')
  function link(slot:number,a:T.Vector3,b:T.Vector3){
    length.subVectors(b,a)
    normal.crossVectors(flat,length).normalize()
    bones[slot].makeBasis(flat,length,normal).setPosition(a)
  }
  function pair(slot:number,first:number,second:number){
    direction.subVectors(target,arm)
    const reach=max(.0001,direction.length())
    direction.multiplyScalar(1/reach)
    const along=.5*(reach+(first*first-second*second)/reach)
    pole.addScaledVector(direction,-pole.dot(direction))
    if(pole.lengthSq()<.00001)pole.copy(lat).addScaledVector(direction,-direction.dot(lat))
    pole.normalize()
    flat.crossVectors(direction,pole).normalize()
    bend.copy(arm).addScaledVector(direction,along).addScaledVector(pole,sqrt(max(.00016,first*first-along*along)))
    link(slot,arm,bend)
    link(slot+1,bend,target)
  }
  function pose(view:T.PerspectiveCamera,p:Operator){
    // The walker fades its bob below 2.1 m/s. Crouching still covers a
    // full horizontal step at 1.36 m/s, even with a much quieter camera.
    const c=p.crouch,stride=min(1,p.stride/(1-(1-1.36/2.1)*c)),sway=stride*cos(p.phase)
    const bearing=p.angle-.089*(1-stride),yaw=p.angle-.089+.048*sway
    footLat.set(cos(bearing),0,-sin(bearing));footBack.crossVectors(footLat,up)
    lat.set(cos(yaw),0,-sin(yaw));back.crossVectors(lat,up)
    const speed=hypot(p.vx,p.vz)
    travel.set(p.vx,0,p.vz)
    if(speed<.05)travel.copy(footBack).negate()
    travel.normalize()
    const crossStep=abs(footLat.dot(travel))*stride
    const grip=bones[camera].makeRotationFromQuaternion(view.quaternion).setPosition(view.position)
    const pitch=view.rotation.x
    // The cap, cheek, rubber eyecup and both wrists travel with the
    // camera. Beyond the natural pitch range, let the viewfinder lift
    // off the face instead of hinging the whole spine about the lens.
    neck.set(-.04,-.003,.361).applyMatrix4(grip)
    neck.y=T.MathUtils.clamp(neck.y,view.position.y-.059+.029*c,view.position.y+.115)
    const pull=max(0,.311-(neck.x-view.position.x)*back.x-(neck.z-view.position.z)*back.z)
    neck.addScaledVector(back,pull)
    bones[head].makeRotationFromEuler(turn.set(.58*pitch,view.rotation.y,view.rotation.z*.61)).setPosition(neck)

    stance.set(p.x,p.floor,p.z)
    // While side-stepping, the operator turns at the hips with the feet
    // free to turn further. Keeping the two shoes square to the glass
    // would make them pass through each other on the crossing step.
    const reverse=T.MathUtils.smoothstep(footBack.dot(travel),.19,.65)
    const sideAngle=Math.atan2(-footLat.dot(travel),abs(footBack.dot(travel)))*(1-2*reverse)
    const footYaw=bearing+.937*sideAngle*stride
    const hipYaw=bearing+.58*sideAngle*stride+.176*sway
    legLat.set(cos(footYaw),0,-sin(footYaw));legBack.crossVectors(legLat,up)
    hipLat.set(cos(hipYaw),0,-sin(hipYaw))
    hip.copy(stance).addScaledVector(footLat,-.034)
      .addScaledVector(footBack,.411+.201*c-.011*stride)
      .addScaledVector(legLat,.018*stride*sin(p.phase))
      .addScaledVector(travel,.019*crossStep)
      .addScaledVector(up,.898-.38*c-(.043+.018*crossStep)*sway*sway-.021*stride)
    const across=legLat.dot(travel)
    // Swing past the planted boot when retreating across the stance.
    const clear=T.MathUtils.smoothstep(abs(across),.22,.79)*T.MathUtils.smoothstep(stride,0,.52)
    const pass=.082*across*clear*legBack.dot(travel)
    hip.y+=.067*c*clear
    const run=T.MathUtils.smoothstep(speed,2.68,5.19)
    // The walker advances its phase by pi per step. Translation in
    // stance is linear, followed by a swing with matching end velocities.
    const step=p.distancePerStep??(.876+.271*run-.286*c-.12*p.step)
    // Running introduces an aerial phase. With a 1.147 m step, making
    // each shoe bear weight for the full half cycle stretches the shins.
    const support=1-.407*run-(.455-.336*run)*clear
    for(const s of sides){
      const side=s<0?left:right
      // Locate both ankles before choosing the height of the pelvis.
      const u=((p.phase/pi+(s<0?1:0))%2+2)%2
      const swing=max(0,(u-support)/(2-support))
      const arc=clear?T.MathUtils.lerp(ease(swing),collect(swing,support),clear):ease(swing)
      const reach=(.5*support-u+2*arc)*stride*step
      const lift=sin(swing*pi)*stride
      target.copy(stance).addScaledVector(footLat,-.034).addScaledVector(footBack,.407-.041*c)
        .addScaledVector(legLat,s*(.127+.044*c+(.087-.074*c)*clear)).addScaledVector(legBack,s*(.067*(1-stride)-pass*lift))
        .addScaledVector(travel,reach)
        .addScaledVector(up,.083+lift*lift*(.055+run*.11-.023*c)*(1-.52*clear)+.031*lift)
      const foot=p.feet?.[s<0?0:1]
      const angle=foot?.angle??footYaw-s*(.125+.194*c)
      // Peel the heel off the tile at push-off. The toe remains at the
      // same world-space contact as the sole rolls around that point.
      const behind=reach*travel.dot(legBack)
      const heel=-(.345+.219*run)*T.MathUtils.smoothstep(behind,.104,.422)*stride*(1-lift*.58)
      if(foot)target.set(foot.x,foot.y,foot.z)
      else if(heel!==0){
        const sy=sin(heel),cy=1-cos(heel)
        const forward=-.179*cy+.083*sy
        target.x+=sin(angle)*forward
        // Follow the curved toe spring of the outsole (wardrobe.last).
        // The lowest point migrates forward as the heel rises.
        const toe=min(.094,-Math.tan(heel)/2.74)
        target.y+=(.083-1.37*toe*toe)*cos(heel)-(.098+toe)*sy-.083
        target.z+=cos(angle)*forward
      }
      const roll=heel-.186*lift*lift*cos(swing*pi)
      bones[side+4].makeRotationFromEuler(turn.set(foot?.pitch??roll,angle,0)).setPosition(target)
      // Settle into each step only as far as the extended leg requires.
      // A little ease in the limit prevents locking the knee at heel strike.
      strideHip.copy(hip).addScaledVector(hipLat,s*.098).sub(target)
      const contact=target.y+sqrt(max(0,.854*.854-strideHip.x**2-strideHip.z**2))
      const margin=max(0,.042-abs(hip.y-contact))
      hip.y=min(hip.y,contact)-margin*margin/.168
    }
    chest.copy(neck).addScaledVector(lat,.008+.013*sway).addScaledVector(back,.045)
    chest.y=T.MathUtils.clamp(neck.y-.246+.054*c,hip.y+.303,hip.y+.561)
    length.subVectors(chest,hip)
    normal.crossVectors(lat,length).normalize()
    flat.crossVectors(length,normal).normalize()
    link(torso,hip,chest)
    for(const s of sides){
      const side=s<0?left:right
      arm.set(s*.193,s<0?.911:.942,-.006).applyMatrix4(bones[torso])
      if(s<0)target.set(-.106,-.11,.125)
      else target.set(.098,-.078,.193)
      target.applyMatrix4(grip)
      pole.copy(up).negate().addScaledVector(lat,s>0?.49:-.273).addScaledVector(back,-.52)
      pair(side,.309,.264)

      arm.copy(hip).addScaledVector(hipLat,s*.098)
      target.setFromMatrixPosition(bones[side+4])
      pole.copy(legBack).negate().addScaledVector(legLat,s*(.14+.13*c+.28*clear))
      pair(side+2,.44,.417)
    }
  }
  return {bones,pose}
}
