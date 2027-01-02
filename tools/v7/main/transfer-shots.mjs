// A save from the old C–D route still says B−2 at D. The return is symmetric.
export function landingRecords({C,D}){
  const open={paper:1,tape:1,drain:1,copy:1,night:1,shadow:2,l0Seen:1,l0C:1,l0Key:1,l0Fuse:1,power:1,record:1}
  const atDoor={version:7,elapsed:775,floor:C.b.f,crouched:true,
    pose:{x:-24.23,y:4.3,z:1.15,yaw:2.534,pitch:-.157},flags:open,
    visited:['desk','sun','gate','pipe','bay','switch','tv'],clues:['switch']}
  const atPipe={...atDoor,floor:D.b.f,pose:{x:-8.62,y:-11.65,z:1.35,yaw:Math.PI/2,pitch:-.11}}
  return {open,atDoor,atPipe}
}
