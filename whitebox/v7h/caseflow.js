import {data} from './revision.js'
export const levelOf={},nameOf={}
for(const l of data.levels)for(const [id,title] of l.rooms){levelOf[id]=l.code;nameOf[id]=title}
// These thresholds exist only in their narrative state. Never insert them
// into the ordinary room graph or the catalogue of physical staircases.
export const anomalies={
 dispatch:{from:'ghost',to:'sorting',tag:'夜班背门'},
 redial:{from:'phone',to:'desk',tag:'回拨'},
 waterdoor:{from:'abyss',to:'linen',tag:'旧水线'}
}
export const initial=()=>({at:'desk',flags:{},visited:['desk'],via:[],last:'',text:'7 月 18 日，06:40。丹尼尔·默瑟进馆核查呼救线，整夜未归。门卫递给你一张转存单。「原带在 04 机，备份今早送到更衣室了。」'})
export const evidence=[
 ['tape','17 号转存带','17 日夜，B1 录像资料室。带盒夹着一截红绳。'],
 ['night','隔夜派工单','背门通往地下分拣台。拨回 041 可回登记处。背面写着「推车进电梯，出来没有掉头」。'],
 ['deep','08 号检修记录','深度二十四米。断像留在水下，水尺上的旧刻线却比池沿更高。'],
 ['tracks','池底轮印','双轮一直通向 01 高台，淤泥里夹着档案纸。'],
 ['record','录像声道','16 日已经录到了金属摩擦声。第二天，默瑟才进入停车层。'],
 ['repair','拆线回执','西门话机在四年前就已拆线。回执背面写着「二楼试映第三铃，西门接回线」。'],
 ['call','西门来电','16 日的总机录音有两声急敲，随后是金属刮擦。'],
 ['paper','06 总机纸带','7 月 16 日 23:10:32，00 池呼救线。'],
 ['ledger','值班簿第 142 页','默瑟独自推着 04 机过来。车轮印朝着镜墙。'],
 ['master','04 机原带','17 日 23:10:32，铜牌两次碰栏。红绳绷紧，人沉到水下。'],
 ['badge','041 号铜牌','两道磕痕，一道长划痕。水深只有七十厘米。']
]
export const verified=f=>!!(f.record||f.paper||f.call)
export function pass(a,b,k,flags,from){
 if(k==='D'||a+b==='bayramp')return !!flags.power
 if(k==='E')return !!flags.paper
 if(k==='H')return !!flags.mirror
 if(a+b==='ghostcloth')return from==='ghost'
 if(a+b==='ghosthall')return flags.shadow===1&&from==='hall'
 if(a+b==='copywet')return !!flags.copy
 if(a+b==='welllane')return !!flags.drain
 if(a+b==='foamstore')return flags.roller===1
 return true
}
function paths(s){
 const routes=new Map([[s.at,[s.at]]])
 for(const [u,path] of routes){
    if(levelOf[u]!==levelOf[s.at])continue
    for(const [a,b,k] of data.edges){
       const next=u===a?b:u===b?a:null
       if(!next||routes.has(next)||!pass(a,b,k,s.flags,u))continue
       routes.set(next,[...path,next])
    }
 }
 return routes
}
// Deliberate longer approaches. These are audited against real, open door
// pairs alongside the shortest paths. No transition jumps across a room.
const approaches={
 'stair/pool':['stair','meet','wait','west','sun'],
 'stair/garage':['stair','typing','tea','gate','pipe'],
 'market/repair':['market','receiving','sorting','parcel'],
 'parcel/returnM':['parcel','second','escalator','market','phone'],
 'lane/archive':['lane','columns','deck','wet'],
 'foam/bypass':['foam','prom','store'],
 'store/bypass':['store','prom','foam'],
 'promenade/film':['promenade','boxOffice','lightTrap','film'],
 'eastLink/film':['eastLink','promenade','boxOffice','lightTrap','film'],
 'bride/film':['bride','eastLink','promenade','boxOffice','lightTrap','film'],
 'film/downE':['film','filmExit','eastLink','east'],
 'film/downK':['film','filmExit','promenade','foam'],
 'serviceLab/repair':['serviceLab','market','sorting','parcel'],
 'back/post':['back','pbx','north','post'],
 'pbx/post':['pbx','north','post'],
 'guest/ledger':['guest','court','front']
}
export function choices(s){
 const f=s.flags,where=levelOf[s.at],routes=paths(s),items=[]
 if(f.done)return []
 const add=(key,dest,label,text,change={},priority=0)=>{
    const path=approaches[s.at+'/'+key]||routes.get(dest)
    if(!path)return
    const end=path.at(-1),prev=path.at(-2)
    const link=levelOf[end]!==where?data.edges.find(([a,b])=>a===end&&b===prev||a===prev&&b===end)?.[2]:''
    items.push({key,dest,label,text,change,priority,path,link,anchor:link?prev:end})
 }
 function cross(key,label,text,priority=0){
    const {from,to,tag}=anomalies[key],path=routes.get(from)
    if(path)items.push({key,label,text,priority,dest:to,change:{},path:[...path,to],link:'',rift:tag,anchor:from})
 }
 const hub=verified(f)&&f.badge&&f.master
 if(where==='L0'){
    if(s.at==='ghost'){
       cross('dispatch','推开传出滚轮声的背门','身后的门消失了。派工单背后的桌号和面前的商场分拣台一模一样。广播里传来轮子碾过地砖的声音。',f.repair?-1:9)
       add('out','cloth','推开布草间的单向门','这边没有门把手。回头看，分拣室消失了，手里那张夜班单还在。')
    }else if(f.shadow===1){
       add('slip','ghost','跟着水印穿过墙面','明天的派工单上写着「M−1，分拣台。回程拨 041」。背门缝里透着商场的灯光。旁边的推杆门通回布草间。',{shadow:2,night:1})
       add('miss','hall','留在走廊等灯亮','灯一亮，墙面复原。退到第三盏灯再来一次，或者继续调查。',{shadow:3})
    }else{
       if(!f.copy)add('copy',s.at==='wet'?'wet':'copy',s.at==='wet'?'从柜背拉下照明开关':'关灯，等复印机停转','灯亮后，柜子退到旧压痕上。纸缝里透出蓝光，档案室和复印间接通了。',{copy:1},s.at==='wet'?11:0)
       add('pool','sun','循着水声下西梯','第 03 号池亮着天光。旁边的更衣室里，只有一扇柜门没关严。',{},!f.tape&&!f.power?10:0)
       add('shadow','hall',f.night?'再走一次东廊第五格':f.shadow===3?'退回第三盏灯再走一次':'靠近多出来的脚步声','停下以后，脚步仍在靠近。灯管闪红，瘦影穿过第五格，地上却留下另一双带水的脚印。',{shadow:1},f.tape&&!f.power&&!f.shadow?9:1)
       add('garage','pipe',f.power?'走检修梯下车库':'穿东廊，打开检修梯',f.power?'录像机还在运转。卸货道的卷帘已经升起。':'02 管道间外侧的标识墙挡住了视野。绕过墙角，一根橙色电缆一直铺到配电箱。',{},f.tape&&!f.power?8:0)
       add('high','deck','从档案室回到高台','循着纸浆留下的湿痕，穿过高台上方的北廊。')
       add('north','back','登上亮起的另一跑楼梯','原以为这里是封死的管井。检修平台上方，现在能听见电传机咬纸的声音。',{},f.power&&!f.paper?10:2)
       if(!f.paper&&!f.fold)add('fold','stair','沿会议室后的楼梯上行','登上半层，扶手上全是熟悉的胶带。推开平台门，还是刚才的后梯。墙里的总机传来忙音，指示灯停在「回线中断」。',{fold:1})
       add('short','pbx','从后梯直达交换机房','推开防火门就能看见那卷总机纸带。',{},f.paper?11:0)
    }
 }else if(where==='P−1'){
    if(!f.tape)add('tape','lock','取出 17 号柜里的磁带','7 月 18 日 00:00 自动转存。带脊上用铅笔写着「B1 资料室」。旁边的手轮还在滴水。',{tape:1},10)
    if(!f.drain)add('drain','lock','转动排水手轮','天井池的水线降了 1.9 米，露出一座低拱。两行被泥封住的轮印从拱下穿了过去。',{drain:1},8)
    if(f.drain&&!f.tracks)add('tracks','lane','下到池底，沿轮印穿过低拱','轮距和门卫的录像车一模一样。训练池台阶上粘着湿纸，纸头印着「档案室」。',{tracks:1},10)
    if(s.at!=='abyss')add('deep','abyss',f.deep?'再去深潜大厅':'从柱廊北门去深潜大厅','08 号池。水尺一直延伸到二十四米。水下的影子比整座跳台还大。'+(f.power&&f.drain?'水尺背面透出一条暖黄色的光缝。':''),{deep:1},f.tracks&&!f.deep?12:0)
    if(s.at==='abyss'&&f.power&&f.drain)cross('waterdoor','检查旧水痕下的门缝','门缝下淌出的水在地毯上停住了。布草车的轮子缠着湿红绳。身后的墙上只剩一道水痕。总台的镜墙就在旁边。',f.master?0:12)
    add('archive','wet',f.drain?'沿高台北廊进档案室':'绕过柱廊，从高台离开',f.copy?'复印机的灯还亮着。':'这里又是办公室。档案柜背面有一道潮印，墙上装着复印间的双控开关。',{},f.tape?6:1)
    add('west','west','从日光大厅原路返回','脚下的水迹一直跟到办公室。东侧长廊传来另一组脚步声。')
 }else if(where==='B−2'){
    if(!f.power)add('power','switch','沿电缆接通录像回路','远处的卸货卷帘开始上升。头顶又响了一次，配电箱上「办公东梯上段」也由红转绿。'+(f.deep&&f.drain?'标着「08」的小灯亮了。那一栏的线路图却通向旅馆。':''),{power:1},10)
    if(f.power&&!f.record&&(!f.preview||f.tape))add('record','tv',f.tape?'把转存带送入录像机':'倒回监视器里的留底画面',f.tape?'16 日晚，先是两下急敲，接着一声长刮。画面跳到 17 日，默瑟在检修平台向上推车，背后是刚才那扇卷门。':'残存画面里，默瑟推着车在办公层转向上行的梯段。声音已被覆盖。17 号柜里还有一盘转存带。',f.tape?{record:1}:{preview:1},f.preview&&!f.tape?0:8)
    add('up','gate','沿检修梯回办公层',f.power?'同一个平台，多开了一扇卷门。往上是设备回廊，走廊另一端还在重复那两声敲击。':'平台上段的卷门压在地上。旁边的小字写着「B1 录像回路」。',{},f.power?6:0)
    add('mall','phone','从卸货道进入商场',f.repair?'西门仍挂着那张维修单的存根。寄存处取来的回执正好和它对得上。':'西门的电话线断在半空。听筒上贴着一张旧的维修单存根，另一联送去地下寄存处。',{},f.record&&!f.call?7:1)
 }else if(where==='M1'){
    if(f.roller!==1&&f.film&&!f.call)add('call','phone','接起断线的电话',(f.repair?'修理单证明线路早已拆除。':'听筒的线已经断了。')+'机器报时，7 月 16 日，23:10:32。两声金属撞击和一声刮擦。'+(!f.power?'听筒里传来登记处的声音。「请回拨分机。」':''),{call:1},13)
    if(f.roller===1){
       if(s.at==='store'){
          add('through','foam','趁巨人压住铜板，向西穿门','轮子还压在铜板上。刚穿过门，百货橱窗里的灰尘就消失了。西门的铃没停。',{roller:2},15)
          add('bypass','foam','等它经过，从内街绕回喷泉厅','货门关了。唱片行的耳机却在跟着响，沿内街的西口就能回到喷泉厅。',{roller:3})
          return items
       }
       add('through','store','从巨人背后穿进百货','货门合上。百货的地砖恢复如新，只有轮子刚碾过的铜板还凹着。',{roller:2},11)
       add('bypass','store','从内街绕去百货','绕到百货再回头看，铜板已经弹起，门也关了。',{roller:3})
       return items
    }
    add('cinema','promenade','登上喷泉旁的扶梯','站在上层步桥上能看清铜板的位置。巨人绕喷泉走了一圈，货门只在轮子经过时抬起。',{view:1},f.film?0:f.repair?10:4)
    const westbound=s.at==='east'||s.at==='store'
    if(f.roller!==2)add('roller',westbound?'store':'foam',westbound?'跟着轮声到百货货门':'沿铜板旁的轮印绕行','灯灭了半秒，商场仿佛废弃多年。巨人压上铜板，货门随之抬起。',{roller:1},westbound&&f.film&&!f.call&&!f.roller?16:1)
    if(s.at!=='lab')add('prints','lab','在暗房里看连拍底片','同一卷底片，货门一张比一张开得大。最后一张只拍到两只滚轮，它们停在下陷的铜板上。')
    if(s.at!=='disc')add('listen','disc','戴上试听台的耳机','右耳两声敲击，左耳一声拖响。扯下耳机插头，声音还在。隔壁钟表行的秒针突然停了。')
    add('market','market','从西门电话旁下楼','楼梯就在听筒背后。前方的金属帘响了一整排，寄存处的归还窗还开着。',{},!f.repair&&!f.roller?9:0)
    add('belts','escalator','从白浪百货下南扶梯','左侧小门后是寄存处，右侧可以绕回分拣间。',{},f.roller&&!f.repair?10:0)
    add('east','eastLink','从东天井上二层','影楼旁有一条狭长的散场廊。售票口在临空商廊另一头，那里传来三声铃。',{},!f.film&&s.at==='store'?12:0)
    if(!f.power&&f.night&&f.call)cross('redial','对着断线听筒拨回 041','最后一个数字刚落下，听筒里的脚步就出现在身后。你已站回登记处，手里仍捏着拆线回执。',14)
    if(f.power)add('return','ramp','沿卸货道回车库','卸货道渐渐安静下来。回办公层要走 02 管道间，原先压住的上行卷门已经升起来了。',{},f.call?10:1)
 }else if(where==='M−1'){
    if(!f.repair)add('repair','parcel','引开巨轮，取回维修单',f.power?'西门话机，1994 年拆线。收据背后画着南扶梯。推开归还门，可以不用经过分拣间。':'西门话机，1994 年拆线。回执背面写着「二楼试映第三铃，西门接回线」。卸货卷帘没电，归还门外的南扶梯直通百货。',{repair:1},10)
    if(s.at!=='serviceLab')add('account','serviceLab','到维修铺核对旧账','维修簿最后一张工单写着「西门，拆机，1994」。台上的旧电话正发出断断续续的拨号音。')
    if(f.repair)add('returnN','store',s.at==='parcel'?'穿归还门上南扶梯':'经南扶梯回百货','越过末级踏板，又看见百货地板上的长方形洞口。身后的轮声逐渐消失。',{},f.repair&&!f.film?9:1)
    if(f.repair)add('returnM','phone','穿过商街绕回西梯','听筒就在楼梯上面。柜台下的电话线已被剪断。',{},f.repair&&f.film?10:1)
 }else if(where==='M2'){
    if(!f.film)add('film','film','让试映片放到第三声铃响','银幕上的售票员拿起听筒。第三声铃响后，楼下西门响起一模一样的铃声。',{film:1},10)
    if(f.film&&s.at!=='film')add('film','film','重放第三声铃','接电话的人换了。银幕里的售票窗外站着一个拿 DV 的人，动作总比你快半拍。')
    if(s.at!=='bride')add('portrait','bride','查看影楼的试拍样片','照片里，东梯前室尽头是空荡荡的售票窗。玻璃上却映着一个拿起听筒的人。')
    add('downE','east',s.at==='film'?'从散场门出去，下东梯':'沿东梯下到东天井','落地窗映出了喷泉的另一面。铜板就在那条凹下去的车辙尽头。',{},f.film&&!f.call?12:6)
    add('downK','foam','过步桥，下到喷泉厅','站在步桥上，喷泉、铜板和百货门刚好在同一条视线上。巨轮碾过铜板的一瞬间，货门抬起。',{view:1},!f.view?9:1)
 }else if(where==='N+1'){
    if(!['post','med'].includes(s.at))add('post','post','从培训室绕去收发室','推车夹板上有一张退信。「041，丹尼尔·默瑟」。信封已经湿透，从理赔科送过来的那一面还在滴水。')
    if(s.at==='post')add('clinic','med','循着水滴去医务室','理赔科的湿痕在医务室门前断了。急救登记簿上，17 日送进来的只有一台摄像机，签收人是默瑟。')
    if(!f.paper)add('paper','pbx','抽出总机纸带，接通回线','7 月 16 日 23:10:32，已经停用四年的 00 号池呼救线来电。回线一接通，办公室后梯的防火门释放了。',{paper:1},10)
    add('hotel','guest','穿过设备回廊上旅馆南梯','通风声在地毯边上消失，房门后传来推车轮子刮擦门框的声音。',{},8)
    add('office','stair','沿后梯回到会议室','门开在小会议室旁。几分钟前没法从办公室这边推开的门，现在可以双向通行。')
    add('returnD','gate','从原平台回办公室','同一处平台，一边是车库，另一边通向办公室的东廊。')
 }else if(where==='H+2'){
    if(hub)add('finish','front','对齐两段录音，拔掉 00 线','两道磕痕，一声刮擦。总机在 16 日就录下了默瑟 17 日的落水声。他进馆要救的人是自己。你把原带和 041 铜牌交回总台，拔下呼救线。搜救记录上，他仍然失踪。',{done:1},20)
    if(s.at==='guest')add('banquet','party','循着轮声推开宴会厅侧门','铺着桌布的空厅里没有推车。席位卡背面写着「188 中庭，过连桥，认准 05 号总台」。')
    if(['guest','party','front'].includes(s.at))add('atrium','bridge','到 188 中庭对面的连桥','从连桥看过去，05 总台的镜墙里有一辆布草车。车的背影向你驶来，镜子外面却没有车。',{},s.at==='guest'&&!f.mirror?11:0)
    if(s.at==='bridge')add('linen','linen','绕到总台背后的布草间','镜墙的背面没有房间。推车停在布草间，车轮上缠着一截湿红绳，轮子始终朝前。')
    if(!f.ledger)add('ledger','front','翻到值班簿第 142 页','默瑟独自签入，归还栏空白。「推车进梯，出来不用掉头。」镜墙边的扶手中断，露出一个背门按钮。',{ledger:1},f.night||f.master?0:8)
    if(!f.mirror)add('mirror','front','摸到镜墙旁的第二个开门键','镜面向两边滑开。那两道轮印穿过轿厢，另一头就是月池。',{mirror:1},f.ledger||f.night?10:4)
    else add('pool00','clock','从轿厢背侧走出去','门楣上的钟停在 23:10:32。北岸有一点红光，04 机还在录。',{},f.master&&f.badge?0:10)
    add('backF','south','从客房回北楼核对纸带','南梯下方传来断续的电传声。交换机上留有呼救线的接通日期。',{},f.master&&f.badge&&!verified(f)?14:0)
 }else if(where==='00'){
    if(!f.master)add('master','camera','退下北岸 04 机原带','17 日 23:10:32。默瑟弯腰向水下伸手，胸前铜牌碰了两次栏杆。红绳挂住了。他沉下去以后，画面里只剩一根绷直的绳子。',{master:1},10)
    if(!f.badge)add('badge','cord','沿临海扶手捞起红绳','041 号铜牌有两处磕痕和一条长划痕。岸上三脚架的擦痕和原带机位吻合。这里的水深只有七十厘米。',{badge:1},8)
    add('desk05','front','搭贯通电梯回总台',verified(f)?'总台的放音机还插着那段呼救录音。现在可以对时了。':'录音盒上没有日期。回北楼找总机纸带，才能确定哪一天接到了呼救。',{},3)
 }
 return items.sort((a,b)=>b.priority-a.priority)
}
export function advance(s,key){
 const a=choices(s).find(q=>q.key===key)
 if(!a)throw Error('Unreachable choice '+key+' from '+s.at)
 return {at:a.dest,flags:{...s.flags,...a.change},visited:[...new Set([...s.visited,...a.path])],via:a.path,last:key,text:a.text}
}
