import {floors,rooms,motion} from './model.js'
import {attraction,trail} from './mallRoutes.js'
import {circulation} from './revision.js'
import {hides} from './shelters.js'
const $=id=>document.getElementById(id)
const names={M1:'首层商街',M2:'二层影院','M−1':'地下商街'}
const copy={
 M1:['穿店避开巨人','喷泉厅北面分成两条街。关门后从冲印店穿向唱片行，或沿钟表行两侧绕进北街。东西两端各有一条员工通道。'],
 M2:['午夜试映','沿公共廊可从回桥直达东梯。检票口转两次弯才看见银幕，散场时从另一侧离开。面向银幕右侧是拷贝库的工作门。'],
 'M−1':['听见轮声，先换条街','原有的卸货口和寄存处仍相通。北排卷帘后多了两条路，一条连着修表铺与维修台，一条通往旧货摊的拆机库。']
}
const important={
 M1:'foam lab disc arcade books electro phone store east watch gifts optics northWalk prom phoneLink courtLink stockRun alley eastCut westCut',
 M2:'film boxOffice food promenade bride filmExit diner filmStore kitchen eastLink lightTrap pantry',
 'M−1':'market sorting parcel second serviceLab watchFix salvage escalator receiving sortingBay spares supplyLane rearBay'
}
const short={phone:'西门',store:'百货',east:'东天井',foam:'喷泉厅',books:'书店',prom:'内街',stockRun:'库房',phoneLink:'侧廊',courtLink:'补货廊',northWalk:'北街',alley:'后巷',
 eastCut:'东巷',westCut:'西巷',film:'影院',boxOffice:'票厅',filmExit:'散场',eastLink:'东梯',lightTrap:'检票',promenade:'商廊',bride:'影楼',food:'餐区',diner:'餐厅',pantry:'侧廊',kitchen:'备餐',serviceLab:'维修铺',sortingBay:'旧机回收',supplyLane:'后巷',market:'地下商街',rearBay:'后场',second:'旧货摊'}
export const detailViews={
 M1:[['北街与后巷',[-2.45,1.7,-25],55,34,.09,1.16],['冲印店',[-23.6,1.45,-16.2],15,12,-.42,.99]],
 M2:[['影厅特写',[0,2.65,-16.4],26.5,21.7,.17,1.144],['售票前厅',[-2.8,1.6,-2.2],31,17,-.25,.96]],
 'M−1':[['卷帘后街',[-15.8,1.4,-9],33,26,.08,1.09],['旧货后场',[22.5,1.45,-10],20,22,-.19,1.12]]
}
export const mallPages=Object.keys(names)
export function mallStudy(human,redraw){
  let id='M1',info=-1,idx=-1,path=null,elapsed=0,playing=false,last=0
  const cinema={audience:false,dvMask:false}
  function show(option){
    if(!Object.hasOwn(cinema,option))return
    cinema[option]=!cinema[option]
    motion(option,+cinema[option])
  }
  function clear(){
    for(const k of Object.keys(cinema))if(cinema[k])show(k)
    info=idx=-1;path=null;playing=false;elapsed=last=0
  }
  function set(level,detail=-1,route=-1){
    clear();id=level;info=detail;idx=route
    if(idx>=0){path=trail(id,idx);pose()}
    else if(info>=0){
      const points={M1:[[-5,-25.45],[-23.65,-15.95]],M2:[[0,-20],[-2.825,2.5]],'M−1':[[-7.2,-11.2],[21.8,2.1]]}
      const [x,z]=points[id][info]
      human.node.position.set(x,.06,z);human.figure.rotation.y=Math.PI
    }
  }
  function pose(){
    if(!path)return
    const [x,z]=path.at(elapsed)
    human.node.position.set(x,.06,z);human.figure.rotation.y=path.heading(elapsed)
    if($('tourProgress')){
      $('tourProgress').value=elapsed
      $('tourDist').textContent=elapsed.toFixed(1)+' / '+path.end.toFixed(1)+' m'
      $('tourPlay').textContent=playing?'暂停':elapsed>=path.end?'重新走一遍':'播放走位'
    }
  }
  function play(){
    if(!path)return
    if(elapsed>=path.end)elapsed=0
    playing=!playing;last=0;pose();redraw()
  }
  function seek(t){elapsed=t;playing=false;pose();redraw()}
  function advance(t){
    if(!path||!playing)return
    if(last)elapsed=Math.min(path.end,elapsed+Math.min(110,t-last)*.0043)
    last=t;playing=elapsed<path.end;pose()
    if(playing)redraw()
  }
  function panel(paired,links){
    const f=floors[id],w=detailViews[id][info]
    const meters=f.list.reduce((n,r)=>n+r.w*r.d,0)+({M1:-35.19,M2:372.162}[id]||0)
    const a=attraction[id][idx]
    const button=(k,v,t,on)=>`<button data-${k}="${v}" aria-pressed="${on}" class="${on?'on':''}">${t}</button>`
    const area=`<div class="mallMeta">约 ${Math.round(meters).toLocaleString('en-US')} ㎡　·　${circulation(id).loops} 条常开回环　·　${hides[id]?.length||0} 处藏点</div>`
    const story=info===0&&id==='M2'?'单厅 18 × 18 米，净高 6.2 米。96 席分六排，银幕 9.6 × 4 米，第一排距银幕 6.2 米。调到俯视可看两侧阶梯与放映间。':a?.[1]||copy[id][1]
    return `<section class="mallPanel">
     <div class="mallTabs">${mallPages.map(k=>button('mall',k,names[k],id===k)).join('')}</div>
     ${paired||links?`<div class="links">
        ${paired?'<button class="back-section" data-core="'+paired+'">← 回到 '+paired+' 剖面</button>':''}
        ${links?f.doors.filter(d=>d.tag).map(d=>`<button class="link ${paired===d.tag?'on':''}" data-pair="${d.tag}" data-link="${rooms[d.o].f}"><b>${d.tag}</b>　${rooms[d.id].title} → ${rooms[d.o].f} · ${rooms[d.o].title}</button>`).join(''):''}
     </div>`:''}
     <h2>${w?.[0]||a?.[0]||copy[id][0]}</h2>${area}<p>${story}</p>
     <div class="controls">${button('mall',id,'全层',!w&&!a)}${detailViews[id].map(([t],i)=>button('detail',i,t,info===i)).join('')}</div>
     ${info===0&&id==='M2'?`<div class="controls">${button('cinema','audience','模拟满座',cinema.audience)}${button('cinema','dvMask','4∶3 遮幅',cinema.dvMask)}</div>
     <p class="secondary">${cinema.audience?'96 席坐姿眼高按 1.15 米，均可看见幕心与下沿中点。':'空厅可检查两侧踏步、横通道和放映窗。'}${cinema.dvMask?'试映带画幅宽 5.33 米。':''}</p>`:''}
     <div class="small">看调查员怎么走</div>
     <div class="walkList">${attraction[id].map(([title],i)=>button('tour',i,'<i>0'+(i+1)+'</i>'+title+'<span>→</span>',idx===i)).join('')}</div>
     ${!path?'':`<div class="tourRail"><div><button id="tourPlay">播放走位</button><output id="tourDist">0.0 / ${path.end.toFixed(1)} m</output></div><input type="range" aria-label="走位距离" id="tourProgress" min="0" max="${path.end}" step=".01" value="${elapsed}"></div>`}
     <div class="small">追逐与躲避</div>
     <div class="controls">${[['watch','追逐预演'],['loops','回环'],['hide','藏身点'],['edit','选路']].map(([k,t])=>button('practice',k,t,false)).join('')}</div>
     ${id==='M−1'?'<button id="action" data-live="M−1">进入地下任务追逐　→</button>':id==='M1'?'<button id="action" data-demo="weight">巨人压板 · 穿过货门　→</button>':'<button id="action" data-demo="weight">下楼查看巨人货门　→</button>'}
     <div class="small">跨层检查</div>
     <div class="controls"><button data-assembly="mall">三层合看</button>${f.doors.filter(d=>d.tag).map(d=>' <button data-core="'+d.tag+'">'+d.tag+' 梯段</button>').join('').replace('J 梯段','J 连廊')}</div>
     <p class="secondary">三层主楼板约 7,870 ㎡，含中庭步桥，未扣家具。尺寸按米测量。点空地移动 1.75 米人形。</p>
    </section>`
  }
  function overlay({xyz,w,h,labels,links,paired,gatePoint,line,dot,mark}){
    let svg=''
    const small=w<590
    const taken=[[114,37,117,35],[w-64,34,64,28],[w-132,h-33,132,31]]
    if(path){
      const p=([x,z])=>xyz(x,.18,z)
      const points=path.path.map(p)
      svg+=line(points,'#18695c',small?2.2:3.15,'6 4')+dot(points[0],'#18695c',5)
      if(elapsed>.04)svg+=line(path.slice(elapsed).map(p),'#b94d1e',3)
      const xy=p(path.at(elapsed));svg+=dot(xy,'#b94d1e',5)
      taken.push([...xy,18,19])
    }
    const wall=(x,y,text,cls,id,priority=false)=>{
       const l=text.length*(small?5.7:6.55)+10
       if(x<0||x>w||y<0||y>h)return
       for(const step of [0,-1,1,-2,2,-3,3]){
         if(Math.abs(step)>(priority?3:1))continue
         const a=Math.min(w-l-6,Math.max(l+6,x)),b=y+step*(small?24:29)
         if(b<19||b>h-43||taken.some(([u,v,dx,dy])=>Math.abs(u-a)<l+dx+3&&Math.abs(v-b)<dy+(small?12:14)))continue
         if(step||Math.abs(a-x)>5)svg+=line([[x,y],[a,b]],'#4d716a',1.05)+dot([x,y],'#426a62',2.6)
         taken.push([a,b,l,small?11:13]);mark(a,b,text,cls,id);return
       }
    }
    if(links)for(const d of floors[id].doors)if(d.tag){
       const [x,y]=gatePoint(d)
       wall(x,y,d.tag+' · '+rooms[d.o].f,'mallStair'+(d.tag===paired?' selected':''),d.tag,true)
    }
    if(!labels)return svg
    if(id==='M2'&&info===0){
      for(const [x,y,z,name] of [[0,4.8,-23.8,'银幕'],[0,3,-8.6,'放映间'],[-8.15,.35,-11.2,'入场'],[8.15,.35,-11.2,'散场']])wall(...xyz(x,y,z),name,'mallPlaque',null,true)
      return svg
    }
    const ids=path?[...new Set(attraction[id][idx][2])]:important[id].split(' ')
    for(const [k,key] of ids.entries()){
       const r=rooms[key];if(!r)continue
       const text=small&&info<0?short[key]||r.title:r.title
       if(small&&k>8&&!path&&info<0)break
       const [x,y]=xyz(r.x,1.06,r.z)
       if(info>=0&&k<ids.length&&Math.abs(x-w*.5)<w*.22&&Math.abs(y-h*.5)<h*.13)continue
       wall(x,y,text,'mallPlaque'+(['foam','film','market'].includes(key)?' major':''),null,k<5)
    }
    return svg
  }
  return {set,clear,panel,overlay,advance,play,seek,show,get route(){return path?.path},get detail(){return detailViews[id][info]},get moving(){return !!path},get id(){return id}}
}
