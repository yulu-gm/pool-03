'use strict'
{
 const $=id=>document.getElementById(id)
 const {capture,levels,rooms,shots}=book, count=shots.length
 const names={dv:'DV',clean:'无滤镜',clay:'白模',wipe:'DV 对照',light:'光照对照'}
 const modes={dv:['dv'],clean:['clean'],clay:['clay'],wipe:['dv','clean'],light:['clean','clay']}
 const ordinal=n=>String(n).padStart(3,'0')
 const src=(s,m)=>'images/'+s.id+'-'+m+'.png'
 const hash=()=>location.hash.slice(1).split('/')
 const group={};let selected=-1,mode='dv',request=0,dirty=false
 const form=$('details')
 const tool=(parent,label,cl,fn)=>{
   const el=document.createElement('button')
   el.className=cl;el.textContent=label;el.onclick=fn;parent.append(el);return el
 }
 const levelTitle=s=>s.level==='links'?s.room:s.level
 function accordion(level){
   for(const [id,[head,panel]] of Object.entries(group)){
     head.setAttribute('aria-expanded',String(level===id))
     panel.hidden=level!==id
   }
 }
 for(const l of levels){
   const header=tool($('rooms'),'', 'section',()=>{
     const open=header.getAttribute('aria-expanded')==='true'
     accordion(open?null:l.id)
     if(!open)header.scrollIntoView({block:'nearest'})
   })
   header.innerHTML='<b>'+(l.id==='links'?'↕':l.id)+'</b>'+l.title+'<svg><use href="#right"/></svg>'
   const panel=document.createElement('div')
   panel.className='group';panel.id='sect-'+l.id;panel.hidden=true;header.setAttribute('aria-controls',panel.id)
   group[l.id]=[header,panel];$('rooms').append(panel)
   const select=document.createElement('optgroup')
   select.label=(l.id==='links'?'':l.id+' ')+l.title;$('jump').append(select)
   for(const r of rooms.filter(r=>r.level===l.id)){
     const line=tool(panel,r.title,'room',()=>show(r.first))
     const num=document.createElement('span')
     num.textContent=r.count;line.append(num);line.id='room-'+r.id
     select.append(new Option(r.title,r.id))
   }
 }
 $('summary').textContent='6 层  ·  42 室  ·  '+count+' 机位'
 $('jump').onchange=e=>show(rooms.find(r=>r.id===e.currentTarget.value).first)
 const strip=$('strip')
 function thumbnails(){
   if(selected<0)return
   const c=strip.clientWidth,small=matchMedia('(max-width:690px)').matches
   const w=small?62:matchMedia('(max-height:720px)').matches?64:76
   const size=Math.min(13,Math.max(1,Math.floor((c+5)/(w+(small?5:7)))))
   const start=Math.max(0,Math.min(count-size,selected-Math.floor(size/2)))
   const key=start+'-'+size
   if(strip.dataset.range!==key){
     strip.dataset.range=key;strip.replaceChildren()
     for(let i=start;i<start+size;i++){
       const s=shots[i],item=tool(strip,'','thumb',()=>show(i))
       item.dataset.index=i;item.title=ordinal(i+1)+'　'+levelTitle(s)+'　'+s.title+' · '+s.caption
       const pic=new Image()
       pic.decoding='async';pic.fetchPriority='low';pic.src=src(s,'clean');pic.alt=item.title;item.append(pic)
     }
   }
   for(const item of strip.children)item.setAttribute('aria-current',String(+item.dataset.index===selected))
 }
 const resize=new ResizeObserver(thumbnails)
 resize.observe($('strip').parentNode)
 const readable=n=>n.toLocaleString('en-US')
 function info(){
   const s=shots[selected];$('readout').replaceChildren();$('files').replaceChildren()
   const fields=[['实机镜头',ordinal(selected+1)+'　'+s.id],['位置',s.floor+'　'+s.title+' · '+s.caption],
    ['世界眼位 XYZ',s.lens.map(x=>x.toFixed(3)).join('   ')+' m'],
    ['朝向 · 俯仰 · 横滚',s.turn.map(x=>x.toFixed(2)+'°').join('   ')],
    ['变焦 · 垂直视角',s.zoom.toFixed(2)+'×　'+s.vfov.toFixed(2)+'°'],['游戏时刻',s.at.toFixed(3)+' s'],
    ['绘制',readable(s.triangles)+' 个三角形　'+s.calls+' 次调用'],
    ['原片',capture.width+' × '+capture.height+'　PNG'],['录制环境','Chrome '+capture.browser],['构建校验值',capture.sha256.slice(0,16)+'…']]
   if(s.extra)fields.splice(2,0,['连接',s.extra])
   for(const [key,value] of fields){
     const dt=document.createElement('dt'),dd=document.createElement('dd')
     dt.textContent=key;dd.textContent=value;$('readout').append(dt,dd)
   }
   for(const m of ['dv','clean','clay']){
     const link=document.createElement('a')
     link.href=src(s,m);link.target='_blank';link.rel='noopener'
     link.textContent=names[m]+' ↗';$('files').append(link)
   }
   form.showModal()
 }
 $('info').onclick=info;$('exit').onclick=()=>form.close()
 form.onclick=e=>{if(e.target===form){const r=form.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)form.close()}}
 const split=$('split'),bar=$('bar')
 bar.oninput=()=>$('frame').style.setProperty('--split',bar.value+'%')
 const nav=$('rooms')
 async function show(index,kind=mode,replace=true){
   index=(index+count)%count
   if(selected===index&&kind===mode&&!dirty)return
   selected=index;mode=kind;dirty=false
   const s=shots[index],layers=modes[mode],seq=++request
   if(replace&&location.hash!=='#'+s.id+'/'+kind){
     try{history.replaceState(null,'','#'+s.id+'/'+kind)}catch{location.hash=s.id+'/'+kind}
   }
   const old=nav.querySelector('[aria-current=true]')
   if(old)old.removeAttribute('aria-current')
   const now=$('room-'+s.room)
   accordion(s.level)
   now.setAttribute('aria-current','true')
   const r=now.getBoundingClientRect(),v=nav.getBoundingClientRect()
   if(r.top<v.top||r.bottom>v.bottom)now.scrollIntoView({block:'nearest'})
   $('floor').textContent=levelTitle(s)
   $('place').textContent=s.title
   $('caption').textContent=s.caption+(s.room==='J'?' · 商场为占位区':'')
   $('jump').value=s.room
   $('id').textContent=s.id
   $('number').innerHTML='<b>'+ordinal(selected+1)+'</b> / '+count
   document.title='POOL-03　'+s.title+' · '+s.caption+'　'+names[mode]
   for(const button of $('modes').children)button.setAttribute('aria-pressed',String(button.dataset.mode===mode))
   $('original').href=src(s,layers.length===1?kind:'clean')
   const pics=layers.map(layer=>{
     const image=new Image()
     image.alt=s.title+' · '+s.caption+' '+names[layer]
     image.decoding='async';image.fetchPriority='high';image.src=src(s,layer)
     return image
   })
   const canvas=$('canvas')
   canvas.setAttribute('aria-busy','true')
   $('notice').hidden=true
   thumbnails()
   try{
     await Promise.all(pics.map(image=>image.decode()))
     if(request!==seq)return
     canvas.replaceChildren(...pics)
     split.hidden=layers.length===1
     $('labelA').textContent=names[layers[0]]
     $('labelB').textContent=names[layers[1]]||''
     canvas.dataset.shot=s.id;canvas.dataset.mode=mode
   }catch{
     if(request!==seq)return
     dirty=true;$('notice').hidden=false;$('notice').textContent='无法读取 '+s.id+'。请将 images 文件夹与审片页放在一起。'
   }finally{
     if(request===seq)canvas.removeAttribute('aria-busy')
   }
 }
 function go(){
   const [name,m]=hash(),i=shots.findIndex(s=>s.id===name)
   show(i<0?0:i,Object.hasOwn(modes,m)?m:'dv',false)
 }
 window.addEventListener('hashchange',go)
 for(const b of $('modes').children)b.onclick=()=>show(selected,b.dataset.mode)
 $('next').onclick=()=>show(selected+1)
 $('prev').onclick=()=>show(selected-1)
 function toggle(){
   const full=document.body.classList.toggle('focus')
   if(!full&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
   if(full)document.documentElement.requestFullscreen?.().catch(()=>{})
   if(full)$('leave').focus();else $('full').focus()
 }
 $('full').onclick=$('leave').onclick=toggle
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('focus')})
 let down
 $('frame').addEventListener('pointerdown',e=>{if(split.hidden)down=[e.clientX,e.clientY];else down=null})
 $('frame').addEventListener('pointerup',e=>{
   if(!down||!split.hidden)return
   const dx=e.clientX-down[0],dy=e.clientY-down[1]
   if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.5))show(selected-Math.sign(dx))
   down=null
 })
 $('canvas').ondblclick=toggle
 document.addEventListener('keydown',e=>{
   if(form.open||e.metaKey||e.ctrlKey||e.altKey||e.target===$('jump'))return
   if(e.target===bar&&(e.key.startsWith('Arrow')||['Home','End'].includes(e.key)))return
   if(/^[1-5]$/.test(e.key))show(selected,Object.keys(modes)[+e.key-1])
   else switch(e.key.toLowerCase()){
    case 'arrowleft':show(selected-1);break
    case 'arrowright':show(selected+1);break
    case 'home':show(0);break
    case 'end':show(count-1);break
    case 'i':info();break
    case 'escape':if(document.body.classList.contains('focus'))toggle();break
    case 'f':toggle();break
    default:return
   }
   e.preventDefault()
 })
 go()
}
