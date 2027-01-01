// Coordinates are shared with the chase paths. Desk entries on opposite
// sides of the island let a crouched visitor change aisle under cover.
export const officeHides = [
  {
    id:'linenLocker',room:'cloth',name:'布草间更衣柜',kind:'locker',
    x:-4.97,z:-11.82,a:Math.PI/2,
    note:'在复印间门边贴墙躲入，听脚步进了哪一侧，再选东廊或复印间。'
  },
  {
    id:'registryDesk',room:'desk',name:'访客填表台',kind:'desk',
    x:-9.27,z:-.42,a:0,
    note:'东廊的脚步逼近时，钻到填表台背后。等它经过柜台，再反向回东廊。'
  },
  {
    id:'typingDesk',room:'typing',name:'打字室校对台',kind:'desk',
    x:15.92,z:12.38,a:0,
    note:'从柜后钻到中道。等它绕过最西边的柜角，从原路退回茶水间。'
  },
  {
    id:'meetingLocker',room:'meet',name:'会议室衣帽柜',kind:'locker',
    x:-6.44,z:8.93,a:-Math.PI/2,
    note:'进会议室就沿右墙藏身。听它冲向等候区，可原路退回后梯。'
  }
]
