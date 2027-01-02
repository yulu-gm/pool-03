import * as T from 'three'
import type {Operator} from '../../../operator'
import {camera,count,head,left,pi,right,torso} from './tailor'
const {min,max,sin,cos,sqrt,abs,hypot}=Math
const V=T.Vector3
const up=new V(0,1,0),sides=[-1,1]
const ease=(k:number)=>k*k*(3-2*k)

// Local +Y is the length of a link. The two consecutive matrices of a
// limb have a common hinge axis, so the cloth between them can bend
// without pinching closed at a fully folded elbow.
export function skeleton(){
  const bones=Array.from({length:count},()=>new T.Matrix4())
  const lat=new V(),back=new V(),travel=new V(),flat=new V(),length=new V(),normal=new V()
  const footLat=new V(),footBack=new V(),legLat=new V(),legBack=new V(),hipLat=new V()
  const direction=new V(),pole=new V(),bend=new V(),arm=new V(),target=new V()
  const hip=new V(),neck=new V(),chest=new V(),stance=new V()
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
    const stride=p.stride,sway=stride*cos(p.phase),c=p.crouch
    const bearing=p.angle-.089,yaw=bearing+.048*sway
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
    hip.copy(stance).addScaledVector(lat,-.034+.016*sway)
      .addScaledVector(back,.411+.17*c-.02*stride)
      .addScaledVector(up,.858-.388*c-(.038+.043*crossStep)*abs(sway)-.031*stride)
    chest.copy(neck).addScaledVector(lat,.008+.013*sway).addScaledVector(back,.045)
    chest.y=T.MathUtils.clamp(neck.y-.246+.054*c,hip.y+.303,hip.y+.561)
    length.subVectors(chest,hip)
    normal.crossVectors(lat,length).normalize()
    flat.crossVectors(length,normal).normalize()
    link(torso,hip,chest)
    // While side-stepping, the operator turns at the hips with the feet
    // free to turn further. Keeping the two shoes square to the glass
    // would make them pass through each other on the crossing step.
    const sideAngle=Math.atan2(-footLat.dot(travel),abs(footBack.dot(travel)))
    const footYaw=bearing+.864*sideAngle*stride
    const hipYaw=bearing+.484*sideAngle*stride
    legLat.set(cos(footYaw),0,-sin(footYaw));legBack.crossVectors(legLat,up)
    hipLat.set(cos(hipYaw),0,-sin(hipYaw))
    const across=legLat.dot(travel)
    // Swing past the planted boot when retreating across the stance.
    const clear=T.MathUtils.smoothstep(abs(across),.38,.92)
    const turnWeight=T.MathUtils.clamp(legBack.dot(travel)*3.5,-1,1)
    const pass=.236*across*clear*turnWeight
    const liftOver=.148*clear*(1-abs(turnWeight))
    const run=T.MathUtils.smoothstep(speed,2.68,5.19)
    // The walker advances its phase by pi per step. Translation in
    // stance is linear, followed by a swing with matching end velocities.
    const step=p.distancePerStep??(.876+.271*run-.286*c-.12*p.step)
    // Running introduces an aerial phase. With a 1.147 m step, making
    // each shoe bear weight for the full half cycle stretches the shins.
    const support=1-.407*run
    for(const s of sides){
      const side=s<0?left:right
      arm.set(s*.193,s<0?.911:.942,-.006).applyMatrix4(bones[torso])
      if(s<0)target.set(-.106,-.11,.125)
      else target.set(.098,-.078,.193)
      target.applyMatrix4(grip)
      pole.copy(up).negate().addScaledVector(lat,s>0?.49:-.273).addScaledVector(back,-.52)
      pair(side,.309,.264)

      const u=((p.phase/pi+(s<0?1:0))%2+2)%2
      const swing=max(0,(u-support)/(2-support))
      const reach=(.5*support-u+2*ease(swing))*stride*step
      const lift=sin(swing*pi)*stride
      arm.copy(hip).addScaledVector(hipLat,s*.098)
      target.copy(stance).addScaledVector(footLat,-.034).addScaledVector(footBack,.407+.041*c)
        .addScaledVector(legLat,s*(.127+.034*c)).addScaledVector(legBack,s*(.089*(1-stride)-pass*lift))
        .addScaledVector(travel,reach)
        .addScaledVector(up,.083+lift*lift*(.103+run*.073)+(.043+liftOver)*lift)
      const foot=p.feet?.[s<0?0:1]
      const angle=foot?.angle??footYaw-s*.108
      // Peel the heel off the tile at push-off. The toe remains at the
      // same world-space contact as the sole rolls around that point.
      const behind=reach*travel.dot(legBack)
      const heel=-.561*T.MathUtils.smoothstep(behind,.104,.422)*stride*(1-lift*.58)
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
      pole.copy(legBack).negate().addScaledVector(legLat,s*(.243+.582*c))
      pair(side+2,.44,.417)
      const roll=heel-.239*lift*lift*cos(swing*pi)
      bones[side+4].makeRotationFromEuler(turn.set(foot?.pitch??roll,angle,0)).setPosition(target)
    }
  }
  return {bones,pose}
}
