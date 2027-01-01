// Surveyed along the public run and behind the stock rooms. Locker fronts
// face an aisle. Both long edges of each desk remain open for a crawl-through.
export const marketHides=[
  {id:'street-hire',room:'market',kind:'locker',name:'租用柜',x:-16.4,z:-5.35,a:0,note:'卸货口折返后，切到柱后藏身。等追兵越过收货门再回主街。'},
  {id:'street-repairs',room:'market',kind:'desk',name:'修表台',x:-8.57,z:-2.81,a:0,note:'收货门被盯住时，钻到修表台背面，沿卷帘绕过柱列。'},
  {id:'sorting-bench',room:'sorting',kind:'desk',name:'打包台',x:-8.47,z:15.53,a:Math.PI/2,note:'从卸货口一侧钻进打包台。听脚步转向后，从另一端接上寄存处后道。'},
  {id:'parcel-staff',room:'parcel',kind:'locker',name:'工衣柜',x:24.7,z:15.35,a:Math.PI,note:'旧货摊出口被堵，先绕到寄存柜末端。等追兵查过柜排，再从东侧绕回。'},
  {id:'watch-table',room:'watchFix',kind:'desk',name:'修表长台',x:-27.93,z:-12.12,a:0,note:'柜台另一头是备货后巷。穿过桌下，等脚步追进铺里，再从北门出去。'},
  {id:'repair-coats',room:'serviceLab',kind:'locker',name:'维修衣柜',x:-12.91,z:-14.12,a:Math.PI/2,note:'备货巷传来轮声时，先藏进检修桌斜后的衣柜，等它转向商街再走后门。'},
  {id:'salvage-locker',room:'salvage',kind:'locker',name:'拆机工具柜',x:15.1,z:-15.31,a:Math.PI/2,note:'电视机堆能挡住入口视线。贴墙藏进工具柜，等它走进拆件后场就从原路折返。'}
]
