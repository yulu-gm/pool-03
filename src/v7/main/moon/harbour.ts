// Three maintenance sites along the breakwater. The centre slip stays
// low behind the service launch so the rigging reads against the headland.
import * as T from 'three'
import type {Kit,Surface} from '../../shared/kit'
import {pi,paint as finish,rng,small,side,out,tube} from '../craft/shop'
import {lens} from './fittings'
import {oceanHeight as sea} from './apertures'

// These are 50–75 m away even from the nearest arch. Reserve high
// resolution charts for contacts on the actual landing and the wheelhouse.
const paint=(m:Surface['mat'],color:number,rough?:number):Surface=>({
  ...finish(m,color,rough),density:2
})
const concrete=paint('concrete',0x657071),lime=paint('concrete',0x93948b)
const pad=paint('concrete',0x50544f),tar=paint('rubber',0x303031,.781)
const metal=paint('paint',0x667779,.682),oxide=paint('paint',0x735146,.668)
const slate=paint('paint',0x3a494a,.534),reed=paint('paint',0x666355,.552)
const rail=small(paint('enamel',0x79817c,.448)),lead=small(paint('paint',0x525d5d))
const pale=small(paint('paint',0xb1aaa0)),pine=small(paint('wood',0x60594d))
const dark=lens(0x6c7f8f,.057),off=lens(0x4f656f,.056),dim=lens(0xf6cc97,.177)
// One local datum at each hard standing. Timber rubbing strips reach
// well below the cut-off plane, leaving the receding water mark exposed.
function landing(k:Kit,width:number,i:number){
  const beta=rng(952513+i*371)
  k.box(0,-.836,-6.89,width,1.672,13.72,pad)
  k.box(0,-.22,.031,width-.051,.446,.125,concrete)
  k.box(0,-.582,.017,width,.259,.122,slate)
  k.box(0,-.078,.06,width+.042,.141,.182,lime)
  const count=Math.round(width/2.16)
  for(let j=0;j<count;j++){
    const x=width*((j+.5)/count-.5),h=.276+.223*beta()
    k.box(x,h*.5-.671,.196,.219,1.332+h,.228,pine)
    k.box(x,h-.039,.196,.263,.131,.247,rail)
    if(j%3===1||!j){
      k.cyl(x,.104,-.335,.143,.235,slate,7)
      k.cyl(x,.252,-.335,.197,.067,metal,8)
      k.cyl(x,-.422,.352,.418,.147,tar,13,out)
      k.cyl(x,-.42,.434,.197,.034,pad,11,out)
    }
  }
  for(const sideSign of side){
    for(let j=0;j<14;j++){
      const x=sideSign*(width*.5+beta()*1.612),s=.419+.891*beta()
      k.ball(x,-1.004,-beta()*5.451,s,beta()>.5?concrete:pad,5)
    }
  }
}
function strip(k:Kit,x:number,y:number,z:number,w:number,val:number){
  k.box(x,y,z,w,.474,.116,tar)
  const dx=(w-.184)/val
  for(let j=0;j<val;j++){
    const u=x-w*.5+(j+.5)*dx+.092
    k.box(u,y,z+.069,dx-.084,.313,.042,(j+val)%5===1?off:dark)
  }
}
function conduit(k:Kit,x:number,z:number,h:number){
  k.cyl(x,h*.5,z,.096,h,metal,7)
  for(const y of [.65,h*.69,h-.116])k.cyl(x,y,z,.142,.076,rail,7)
  k.box(x,h+.018,z,.243,.127,.273,slate)
}
function berthLight(k:Kit,x:number,z:number,tall:number,warm:boolean){
  k.box(x,.163,z,.326,.326,.342,lime)
  k.cyl(x,(tall+.28)*.5,z,.071,tall-.267,metal,7)
  k.rod(x,tall-.093,z,x,tall+.233,z+.766,.064,rail,7)
  k.box(x,tall+.223,z+.882,.482,.174,.654,lead)
  k.box(x,tall+.117,z+.868,.357,.059,.54,lens(warm?0xffb662:0xafd4ff,warm?.516:.678))
  k.light({x,y:tall+.082,z:z+.868,w:.357,d:.54,power:warm?.494:.802,
    id:'harbour:quay',color:warm?0xffb66b:0xb4d7f8,circuit:9})
}
// Eastern transit shed with its steel shutter part way down.
function boatHouse(k:Kit){
  const roof=paint('paint',0x465854,.543)
  k.box(-1.37,2.116,-6.076,9.054,4.237,7.814,metal)
  const triangle=new T.Shape([new T.Vector2(-4.527,0),new T.Vector2(4.527,0),new T.Vector2(0,1.439)])
  const g=new T.ExtrudeGeometry(triangle,{depth:7.812,bevelEnabled:false})
  g.deleteAttribute('uv')
  k.mesh(g,-1.37,4.228,-9.984,metal)
  for(const d of side){
    k.box(-1.37+d*2.372,4.961,-6.012,5.028,.171,8.471,roof,[0,0,-d*.308])
    k.box(-1.37+d*2.392,4.909,-1.765,5.041,.185,.137,rail,[0,0,-d*.308])
    k.box(-1.37+d*4.711,4.116,-6.098,.155,.192,8.563,rail)
    conduit(k,-1.37+d*4.511,-1.992,4.124)
    k.box(-1.37+d*4.632,3.939,-2.003,.211,.189,.214,lead)
  }
  k.box(-1.37,5.711,-5.986,.266,.173,8.667,metal)
  k.box(-1.37,4.661,-2.121,1.918,.449,.121,slate)
  for(const y of [4.51,4.657,4.804])k.box(-1.37,y,-2.029,1.998,.066,.091,rail)
  for(const x of [-3.974,1.209]){
    k.box(x,1.813,-2.021,.328,3.626,.31,lime)
    k.box(x,1.721,-1.832,.198,3.444,.117,slate)
  }
  k.box(-1.382,1.724,-2.054,5.013,3.449,.254,tar)
  k.box(-1.382,1.922,-1.881,4.921,3.038,.109,slate)
  for(let i=0;i<=8;i++)k.box(-1.382,.455+i*.357,-1.806,4.841,.048,.064,lead)
  strip(k,-1.382,2.452,-1.768,4.988,6)
  k.box(-1.382,3.615,-1.862,5.797,.198,.781,metal)
  k.box(-1.382,3.456,-1.559,5.799,.141,.122,lead)
  k.box(-1.382,.168,-1.904,4.708,.223,.052,lens(0xb69269,.085))
  for(const x of [-3.039,-2.791,-.322,-.021,.236])k.box(x,.167,-1.852,.102,.331,.067,slate)
  k.light({x:-1.382,y:.163,z:-1.866,normal:[0,0,1],w:4.705,d:.225,id:'harbour:roller',circuit:9,color:0xffb969,power:.132})
  for(const x of [-3.894,1.201]){
    k.cyl(x,.496,-1.298,.096,.992,oxide,7)
    k.cyl(x,.784,-1.298,.099,.14,pale,7)
  }
  for(let j=0;j<5;j++)k.box(-5.626+j*.302,1.907,-2.097,.072,3.817,.18,lead)
  k.box(2.388,1.205,-2.114,1.113,2.411,.178,reed)
  k.box(2.388,1.74,-1.976,.869,.461,.098,off)
  k.box(2.388,2.511,-1.795,1.463,.233,.721,slate)
  k.box(3.795,.735,-3.513,1.267,1.471,1.583,oxide)
  k.rod(4.79,0,-4.24,4.79,5.71,-4.24,.143,slate,8)
  k.rod(4.79,5.63,-4.24,4.79,6.5,-4.24,.086,rail,7)
  k.box(4.851,5.653,-4.24,1.729,.113,.186,lead)
  for(const u of [4.339,4.72,5.343])k.cyl(u,5.799,-4.24,.056,.25,pale,7)
  // Incoming mains to a ceramic service head under the eaves.
  for(let j=0;j<3;j++){
    const x=[4.339,4.72,5.343][j],z=-3.427-j*.34
    tube(k,[[x,5.86,-4.24],[x*.78+.641,5.062-j*.093,-4.034],
      [3.819,4.468-j*.068,z-.089],[3.178,4.364,z]],.023,tie,9,5)
    k.cyl(3.135,4.378,z,.088,.093,rail,7)
  }
  for(const d of side)k.rod(4.79,5.524,-4.24,4.79+d*1.34,0,-4.24,.027,tie,5)
  berthLight(k,6.473,-1.571,3.73,false)
}
const tie=small(paint('enamel',0x485354))
// Two low service ranges with a clerestory and a pumping stack.
function works(k:Kit){
  k.box(-3.673,1.342,-6.165,12.167,2.685,7.263,slate)
  k.box(-3.673,2.748,-6.165,12.669,.184,7.858,tar)
  k.box(-4.185,3.183,-6.723,8.932,.779,2.564,metal)
  strip(k,-4.185,3.181,-5.423,8.481,12)
  k.box(-4.185,3.623,-6.733,9.315,.152,2.917,slate)
  k.box(-3.966,2.538,-2.118,12.433,.256,.996,lead)
  for(let i=0;i<9;i++)k.box(-9.899+i*1.474,1.216,-2.091,.162,2.449,.178,rail)
  for(let i=0;i<6;i++){
    const x=-8.956+i*1.802
    const lit=i===5
    k.box(x,1.039,-2.473,1.264,2.099,.218,i%2?lead:pad)
    k.box(x,1.554,-2.299,1.044,.379,.146,lit?dim:off)
    k.box(x,1.559,-2.192,.051,.427,.099,tie)
  }
  k.box(6.957,1.104,-5.629,7.593,2.208,5.672,reed)
  k.box(6.957,2.248,-5.629,8.166,.16,6.213,metal,[0,0,.017])
  k.box(4.107,2.579,-6.213,.631,2.163,.582,oxide)
  k.box(4.107,3.659,-6.213,.762,.164,.755,slate)
  for(let j=0;j<4;j++)k.box(3.832+2.066*j,.965,-2.617,1.246,1.925,.381,slate)
  strip(k,6.916,1.451,-2.379,6.991,9)
  for(let i=0;i<3;i++){
    k.cyl(-10.945-i*.592,1.71,-4.152,.201,3.421,metal,8)
    k.cyl(-10.945-i*.592,3.471,-4.152,.273,.166,lead,8)
  }
  k.cyl(12.068,2.244,-4.373,.329,4.41,oxide,9)
  for(const y of [2.139,3.766,4.062,4.371])k.cyl(12.068,y,-4.373,.381,.178,rail,9)
  k.box(12.068,.418,-4.373,1.04,.836,1.156,concrete)
  berthLight(k,-12.216,-1.422,3.876,true)
}
function pump(k:Kit){
  const tile=paint('paint',0x34454b,.538)
  k.box(.318,1.539,-5.082,7.384,3.087,6.441,lime)
  k.box(.318,3.112,-5.093,7.954,.224,6.978,slate)
  k.box(1.341,4.492,-6.982,3.748,2.877,2.657,concrete)
  k.box(1.341,5.767,-6.982,4.08,.693,2.971,tile)
  k.box(1.341,6.159,-6.982,4.411,.118,3.257,lead)
  for(const x of [-.141,.582,1.305,2.028,2.751])
    k.box(x,5.729,-5.438,.602,.321,.152,x<1?off:dim)
  conduit(k,-3.227,-1.698,3.221)
  k.box(.43,1.292,-1.824,4.796,2.59,.254,tile)
  for(let i=0;i<11;i++)k.box(.42,.17+i*.218,-1.638,4.704,.085,.183,metal)
  k.box(.412,2.729,-1.38,5.269,.158,.927,tile)
  k.box(-4.701,.862,-2.959,2.587,1.726,2.392,metal)
  k.box(-4.701,1.787,-2.959,2.663,.167,2.661,pad)
  const x=5.756
  k.cyl(x,1.842,-2.563,.882,3.686,reed,13)
  for(const h of [.531,1.839,3.136,3.651])k.cyl(x,h,-2.563,.92,.137,lead,13)
  for(const x of [-1.058,2.115])k.rod(x,.139,-1.153,x,.139,0,.069,rail,7)
  for(const x of [-1.058,2.115])k.rod(x,.139,0,x,-1.138,5.776,.069,rail,7)
  berthLight(k,-6.907,-1.576,3.06,true)
}
export function harbour(b:Kit){
  for(const [i,[theta,r,w]] of [[.132,65.6,18.35],[.643,64.68,28.75],[1.305,67.2,18.35]].entries()){
    b.group(r*Math.cos(theta),sea+.889,r*Math.sin(theta),-pi*.5-theta,k=>{
      landing(k,w,i)
      const build=[boatHouse,works,pump][i]
      build(k)
      const d=i===1?1:-1
      k.light({x:d*3.911,y:i===2?8.319:6.113,z:2.293,w:11.02,d:8.348,normal:[-.24*d,-.764,-.595],
        transfer:true,circuit:9,id:'harbour:headland',color:0x93afd4,power:i===1?.763:1.13})
      const lamp=i===0?-w*.5+1.14:w*.5-1.22
      k.cyl(lamp,.519,-.682,.081,.992,lead,8)
      k.cyl(lamp,.087,-.682,.137,.174,slate,8)
      k.cyl(lamp,1.047,-.682,.108,.173,lens(i===1?0x65cb9e:0xff6339,.632),10)
      k.cyl(lamp,1.166,-.682,.132,.069,slate,10)
    })
  }
}
