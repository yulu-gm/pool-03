import type {Provider,ZoneDef} from '../shared/registry'
import type {Kit} from '../shared/kit'
import {plate} from '../main/structure/finish'
// Two small closed test bays for the three shared interfaces. No retail
// assets, route simulation, collectibles or persistent mall-specific state.
export function stub(id:'M1'|'M−1'):ZoneDef{
  const west=id==='M1',x=west?-35.45:-8.15,z=west?-.1:9.8
  return {id,titles:{phone:'M1 西门电话 · 联调',sorting:'M−1 分拣间 · 联调'},roomAt:()=>west?'phone':'sorting',ambience:{bed:'plant',wet:.24,gain:.1,decay:1.2},
    events:[west?'redial':'dispatch'],
    build(b:Kit){
      const length=west?19.1:13,half=length/2
      b.group(x,0,z,0,q=>{
        const floor={mat:'tile' as const,color:0x9dada5}
        q.box(0,-.11,0,11,.22,length,floor)
        q.walk(0,0,0,11,length,west?'phone':'sorting')
        q.box(0,3.15,0,11,.2,length,'ceiling')
        const wall=(u:number,v:number,w:number,d:number)=>{
          q.box(u,1.55,v,w,3.1,d,'concrete')
          q.block(u,1.55,v,w,3.1,d,'stub:wall')
        }
        for(const s of [-1,1])wall(0,(half-.05)*s,11,.1)
        wall(5.45,0,.1,length)
        if(west){
          // The west shutter is normally fed from the garage. Dispatch is
          // an anomaly and cannot bypass that lock from the telephone side.
          wall(-5.45,-2.36,.1,14.58);wall(-5.45,8.36,.1,2.38)
          q.box(-5.45,2.755,6.05,.1,.69,2.24,'concrete')
          q.motion({key:'power',move:[0,2.45,0],clip:1},m=>{
            m.box(-5.418,1.204,6.05,.052,2.408,2.234,'steel')
            m.block(-5.418,1.204,6.05,.09,2.408,2.234,'stub:J-lock')
            for(let i=1;i<22;i++)m.box(-5.386,.107*i,6.05,.015,.017,2.227,'enamel')
            m.group(-5.375,1.5,6.05,Math.PI/2,k=>plate(k,0,0,0,1.122,.279,'WEST SHUTTER','GARAGE POWER   /   J'))
          })
        }
        else wall(-5.45,0,.1,13)
        for(const s of [-1,1])q.box(0,3,3*s,2,.054,1,'lamp')
        q.group(0,0,west?-2.68:0,0,q=>{
        plate(q,0,2.36,-2.285,3.7,.4,west?'M1  /  WEST TELEPHONE':'M-1  /  SORTING','INTERFACE TEST BAY   -   TEMPORARY')
        q.box(0,1.135,-2.54,4.12,2.27,.5,'paint')
        q.block(0,1.135,-2.54,4.12,2.27,.5,'stub:counter')
        q.box(0,1.41,-2.214,.398,.712,.172,'steel')
        q.box(-.1,1.502,-2.07,.114,.497,.172,'rubber')
        for(let j=0;j<4;j++)for(let i=0;i<3;i++)q.box(i*.051+.004,1.47-j*.056,-2.114,.039,.04,.04,'plastic')
        plate(q,.8,1.62,-2.285,.82,.25,west?'041':'WEST GATE','TEMPORARY LINK')
        })
      })
    }}
}

export function fixtures(add:(id:'M1'|'M−1',p:Provider)=>void,transfer:()=>void){
  for(const id of ['M1','M−1'] as const){
    const def=stub(id)
    add(id,async()=>({...def,connect(api){
      let was=false,ring=false
      const west=id==='M1'
      return {restore(){was=ring=false},update(s){
        const pressed=s.use&&!was;was=s.use
        const p=s.feet,x=west?-35.45:-8.15,z=west?-5:7.58
        const d=Math.hypot(p.x-x,p.z-z)
        api.objective(west?(s.flags.power?'联调区 · 沿 J 通道回到车库。':'联调区 · 到西门话机前接起电话。'):'联调区 · 用分拣台的测试开关抵达西门电话。')
        if(d>1.97||p.z<z||Math.cos(p.yaw)<.12)return
        if(!west){
          api.prompt('E  接口测试 · 前往西门电话')
          if(pressed)transfer()
        }else if(!s.flags.power&&s.flags.night){
          api.prompt(ring||s.flags.call?'E  回拨 041':'E  模拟来电，拿起听筒')
          if(pressed){
            if(s.flags.call)api.rift('redial')
            else if(ring){
              // A test signal may drive the one-way handoff, but must not
              // verify the date of a recording or leak into a real save.
              try{s.flags.call=1;api.rift('redial')}finally{delete s.flags.call}
            }else{
              ring=true
              api.sound({cue:'call',at:[x,1.44,z]})
              api.narrate('联调测试音。请拨回登记处分机 041。')
            }
          }
        }else api.prompt('线路无回音 · 从 J 通道返回')
      }}
    }}))
  }
}
