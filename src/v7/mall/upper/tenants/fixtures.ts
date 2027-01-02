import { k, PI, type Joinery } from '../../../../galleria/kit.ts'
import { obstacle, type Survey } from '../../../shared/space.ts'
import { type Fit, steel, bronze, brass, black, belt, grey, buff, chalk, sides, line } from '../../shops/millwork.ts'

// Cylindrical pedestals, hems and turned edges follow a circular footprint,
// while a cabinet keeps the manufacturing width and depth of its panels.
export function round(f:Fit, s:Survey, id:string, x:number,z:number,r:number,top:number,low=0) {
  const [u,y,v]=f.g.here(x,0,z)
  s.block({...obstacle('shop:'+f.room.id+':'+id,u,v,2*r,2*r,y+top,y+low),radius:r})
}

export function print(g:Joinery,id:string,x:number,y:number,z:number,w:number,h:number,px:number,py:number,power=0) {
  g.sign('t2:'+id,x,y,z,w,h,px,py,power ? k.neon : k.print,0xffffff,power || 1)
}

export function sheet(g:Joinery,id:string,x:number,y:number,z:number,w:number,d:number,px:number,py:number,power=0){
  const u=w*.5,v=d*.5
  g.panel([x-u,y,z+v],[x+u,y,z+v],[x+u,y,z-v],[x-u,y,z-v],
    0xffffff,power?k.neon:k.print,undefined,g.card('t2:'+id,px,py),power || 1)
}

export function frame(g:Joinery,id:string,w:number,h:number,px:number,py:number,colour=bronze) {
  g.box(0,0,.018,w+.084,h+.084,.036,colour,k.wood,61)
  g.front(0,0,.0368,w+.044,h+.044,0xc6b594,k.laminate)
  print(g,id,0,0,.0378,w,h,px,py)
  for (const s of sides) {
    g.box(s*(w/2+.03),0,.049,.025,h+.084,.026,colour,k.wood,61)
    g.box(0,s*(h/2+.03),.049,w+.035,.025,.026,colour,k.wood,61)
    g.box(s*(w/2+.015),0,.041,.006,h+.036,.011,brass,k.brass,61)
    g.box(0,s*(h/2+.015),.041,w+.024,.006,.011,brass,k.brass,61)
  }
  g.front(0,0,.044,w+.024,h+.024,0xb7aca3,k.glass)
}

// A rear customer display on a swivel post, thermal paper slot and sloped
// key field. The cashier faces the customer; key travel faces the clerk.
export function till(f:Fit,x:number,y:number,z:number,receipt='slip'){
  const {g}=f
  g.place(x,y,z,PI,()=>{
    f.solid('till',0,0,.463,.415,.43)
    g.box(0,.013,0,.394,.026,.346,black,k.rubber,15)
    g.box(0,.065,0,.457,.078,.409,buff,k.enamel)
    g.box(0,.063,.203,.423,.057,.008,belt,k.rubber)
    g.box(0,.064,.211,.405,.05,.009,0xaca28c,k.enamel)
    g.box(0,.079,.222,.149,.012,.025,grey,k.rubber)
    g.rod([.142,.064,.214],[.142,.064,.221],.011,brass,k.brass,8,.011,true)
    g.box(0,.105,-.004,.444,.013,.392,steel,k.steel)
    g.box(0,.183,-.123,.438,.144,.159,buff,k.enamel)
    g.box(0,.238,-.051,.416,.084,.055,grey,k.enamel)
    print(g,'lcd',.043,.244,-.022,.197,.043,146,32,.31)
    g.box(-.096,.271,-.119,.169,.036,.139,0xafa287,k.enamel)
    g.box(-.099,.289,-.113,.104,.005,.011,belt,k.rubber)
    g.panel([-.139,.29,-.11],[-.059,.29,-.11],[-.059,.369,-.149],[-.139,.369,-.149],
      0xffffff,k.print,undefined,g.card('t2:'+receipt,80,96))
    g.panel([-.139,.29,-.114],[-.139,.369,-.151],[-.059,.369,-.151],[-.059,.29,-.114],chalk,k.paint)
    const top=(d:number)=>.193-d*.36
    g.panel([-.215,top(.192),.192],[.215,top(.192),.192],[.215,top(-.04),-.04],[-.215,top(-.04),-.04],grey,k.enamel)
    for (const s of sides) {
      const X=.215*s,near=s>0?.192:-.04,far=s>0?-.04:.192
      g.panel([X,.111,near],[X,.111,far],[X,top(far),far],[X,top(near),near],buff,k.enamel)
      for(let i=0;i<6;i++)g.box(.219*s,.176,-.169+.014*i,.004,.058,.006,belt,k.rubber,15)
    }
    g.box(0,.119,.19,.431,.022,.008,buff,k.enamel)
    for(let j=0;j<4;j++)for(let i=0;i<9;i++){
      const x=(i-4)*.044,z=.16-.051*j
      g.box(x,top(z)+.012,z,.04,.025,.044,i===8?0x913f34:i===4?0x42716e:i<4?chalk:grey,k.resin,31)
      g.flat(x-.006,x+.006,z-.002,z+.002,top(z)+.025,i<4?grey:chalk,k.paint)
    }
    g.rod([.113,.242,-.147],[.113,.39,-.147],.015,grey,k.enamel)
    g.box(.113,.402,-.147,.21,.07,.069,buff,k.enamel)
    g.place(.113,.402,-.183,PI,()=>print(g,'lcd',0,0,0,.197,.052,146,32,.34))
    g.rod([.27,.001,-.096],[.27,.008,-.096],.026,steel,k.steel,8,.025,true)
    line(g,[[.219,.165,-.159],[.245,.165,-.159],[.266,.14,-.15],[.274,.058,-.123],[.27,.008,-.096]],.004)
  })
}

// Weathered anodised cassette with a removable off-white acrylic light box.
export function marquee(g:Joinery,id:string,width:number,h:number,px:number,py:number,col:number) {
  g.box(0,0,.066,width,h,.132,col,k.enamel,61)
  g.front(0,0,.133,width-.024,h-.024,black,k.enamel)
  print(g,id,0,0,.136,width-.092,h-.068,px,py,.81)
  for(const s of sides) {
    g.box(0,s*(h*.5-.02),.15,width+.004,.038,.047,brass,k.brass,61)
    g.box(s*(width*.5-.028),0,.147,.048,h-.076,.043,bronze,k.brass,61)
    for (const t of sides) g.rod([s*(width*.5-.029),t*h*.32,.167],[s*(width*.5-.029),t*h*.32,.172],.006,steel,k.steel,6,.005,true)
  }
}
