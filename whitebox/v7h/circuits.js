// The closing edge is always implicit. Only unpowered, two-way doors count.
export const circuits={
 L0:[
  ['西梯绕行','登记处被堵时，穿过会议室和旧缴费窗口，从侧面进西梯。',['west','desk','meet','wait']],
  ['北侧回程','从第三格拐进布草间，绕过高架走复印间。柜子挡着档案室也能走通。',['desk','copy','cloth','hall']],
  ['会议室外圈','把追兵留在东廊，沿后梯和会议室长边折返。听到西侧有脚步，还能转向等候区。',['desk','hall','typing','stair','meet']],
  ['打字室内圈','把对方引过短边的茶水间，利用双排高柜遮挡，从北门回到刚经过的路口。',['hall','gate','tea','typing']]
 ],
 M2:[
  ['拷贝库','工作门藏在银幕右后方。穿过片架，回到散场廊另一端。',['film','filmStore','filmExit']],
  ['影院内外','从售票厅折入暗廊，沿影厅两侧过道从散场门出来。',['promenade','boxOffice','lightTrap','film','filmExit']],
  ['东梯前室','两处散场口可以避开东梯的直视线。',['promenade','filmExit','eastLink']],
  ['影楼双门','由影楼南门进，穿过相机与背景幕回到东梯前室。',['promenade','bride','eastLink']],
  ['售票前厅','从餐桌旁穿到票厅，转入公共廊。',['promenade','food','boxOffice']],
  ['厨房后门','从美食庭院进备餐间，沿家庭餐厅和侧廊退回前场。',['food','kitchen','diner','pantry']]
 ],
 M1:[
  ['西门电话','借冲印店侧门避开喷泉大厅，在西梯口听清轮声再决定下一步。',['phone','phoneLink','lab','prom','foam']],
  ['冲印暗房','穿过交件台旁的暗房，从眼镜店的后门回内街。',['prom','lab','alley','optics']],
  ['礼品柜台','从眼镜店进后巷，钻进礼品店货架后的缺口。',['prom','optics','alley','gifts']],
  ['试听室','店员衣柜挡住了视线。等轮声过去，顺后巷回礼品店。',['prom','gifts','alley','disc']],
  ['钟表西巷','从唱片行后门折入窄巷，回到百货正门前。',['prom','disc','alley','westCut']],
  ['北街转角','西巷被堵时利用后巷最西端的开口，拉开距离再回北街。',['alley','westCut','northWalk']],
  ['绕过表柜','在西巷和钟表行之间换边。柜台比后巷更容易暴露位置。',['prom','westCut','northWalk','watch']],
  ['钟表东巷','从店员口退出，到东巷还有一次转向机会。',['prom','watch','northWalk','eastCut']],
  ['东天井','百货门口如果有人守着，退到天井，走补货廊回内街。',['store','prom','eastCut','courtLink','east']],
  ['机台后面','沿游艺机绕到后门，从库房穿回书店。',['northWalk','arcade','stockRun','books']],
  ['书店库房','包书台的两端都可出入。沿库房通廊回到家电行。',['northWalk','books','stockRun','electro']]
 ],
 'M−1':[
  ['修表铺后巷','借台面和转角切断视线，从维修台后面出街。',['market','watchFix','supplyLane','serviceLab']],
  ['配件行','修表铺出口被堵时，可从中间的配件行返回。',['market','spares','supplyLane','watchFix']],
  ['拆机库','旧货摊后两扇卷帘互通。拐进后场再选出口。',['second','salvage','rearBay','sortingBay']],
  ['卸货口回绕','分拣间有人堵截时往西退。绕过整排关门的店铺，重新切回商街。',['market','receiving','sorting']],
  ['扶梯近路','从货垛前后两侧穿过分拣间。若听到扶梯口的脚步变近，立即改走另两圈。',['market','escalator','sorting']],
  ['寄存处长线','利用寄存柜和旧货摊把追兵隔到另一排，从扶梯东侧折回。',['sorting','escalator','second','parcel']],
  ['归还门短环','分拣间被封时，沿长凳从寄存处的绿色卷门钻回扶梯。旧货摊的背面也通向这扇门。',['escalator','parcel','second']]
 ]
}
export function ring(f,nav,ids){
 const doors=ids.map((id,i)=>{
  const d=f.doors.find(d=>d.id===id&&d.o===ids[(i+1)%ids.length])
  return [d.x,d.z]
 })
 const path=[]
 for(let i=0;i<doors.length;i++){
  const leg=nav.route(doors[i],doors[(i+1)%doors.length],false)
  if(!leg)throw Error('Missing link in '+ids.join(' / ')+' at '+ids[i])
  path.push(...leg.slice(0,-1))
 }
 path.push(path[0])
 return path
}
