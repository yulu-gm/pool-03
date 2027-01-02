import * as T from 'three'
import type {Kit,XYZ} from '../../shared/kit'
import {pi,side,paint,round,small,skin,turned,screw,ring} from '../craft/shop'
import {pin,black,iron,lens} from './fittings'

const bronze=paint('brass',0x977f53,.385)
const pressed=paint('enamel',0x31403f,.369)
const beam=paint('stone',0xc9c7b7,.441,.004)

// Centre and edge transmission are part of the shade. The areas that
// light the room are independent of that finish. No additive halos.
function opal(k:Kit,p:XYZ,rows:[number,number,number][],tint:number,flux:number){
  const shell=new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),24)
  const n=shell.attributes.position.count,c=new Float32Array(3*n)
  for(let i=0;i<n;i++){
    const strength=rows[i%rows.length][2]
    c.set([strength,strength**1.12,strength**1.32],i*3)
  }
  shell.setAttribute('color',new T.BufferAttribute(c,3))
  k.mesh(shell,...p,lens(tint,flux))
}

function cage(b:Kit,x:number,z:number,yaw:number,power:number){
  b.group(x,1.936,z,yaw,k=>{
    const centre=.145
    k.block(0,0,.126,.203,.449,.248,'lamp:cage')
    skin(k,[0,0,0],[[.201,.444,.026,0],[.201,.444,.026,.019],[.189,.432,.021,.025]],black,0)
    k.box(0,0,.029,.124,.415,.008,round(bronze,.003))
    for(const s of side){
      k.box(0,s*.178,.058,.08,.039,.066,round(black,.005))
      turned(k,[0,0,centre],[
        [.096,.16],[.098,.183],[.092,.19],[.065,.197],[.039,.197],[.039,.204],[0,.204]
      ],pressed,20,s>0?0:[pi,0,0])
      k.cyl(0,s*.157,centre,.1,.011,bronze,24)
      k.cyl(0,s*.205,centre,.031,.008,small(bronze),12)
      k.cyl(0,s*.215,centre,.014,.013,pin,6)
      for(const t of side)screw(k,s*.079,t*.18,.025,.006,pin)
    }
    opal(k,[0,0,centre],[
      [.074,-.154,.074],[.079,-.148,.136],[.08,-.136,.291],[.08,-.091,.606],
      [.08,-.015,.96],[.08,.074,.752],[.08,.132,.317],[.079,.148,.126],[.074,.154,.082]
    ],0xffdbb5,1.81)
    for(const theta of [-1.97,-.97,0,.97,1.97]){
      const u=.09*Math.sin(theta),v=centre+.09*Math.cos(theta)
      k.cyl(u,0,v,.0038,.31,small(bronze),6)
    }
    for(const s of side)ring(k,[0,s*.119,centre],.09,.0029,bronze,undefined,20)
    const lamp={y:0,circuit:9,color:0xffd8ad,d:.284}
    k.light({...lamp,x:0,z:centre+.083,w:.129,normal:[0,0,1],power:power*.93})
    // The sides are open, so light also falls back across the tiled wall.
    for(const s of side)k.light({...lamp,x:s*.081,z:centre,w:.079,normal:[s,0,-.083],power:power*.101})
  })
}

function dome(b:Kit,z:number,power:number,color:number){
  b.group(-8.384,3.374,z,0,k=>{
    // A 228 mm mounting flange fits under the 252 mm beam. The shell
    // steps out below the beam and ends in a rolled lip over the shade.
    k.cyl(0,-.012,0,.114,.024,pressed,28)
    turned(k,[0,0,0],[
      [.179,-.089],[.21,-.089],[.211,-.069],[.204,-.061],[.17,-.056],
      [.143,-.031],[.109,-.024],[.097,-.024],[.097,-.038],[.179,-.089]
    ],pressed,32)
    ring(k,[0,-.084,0],.211,.005,bronze,undefined,32)
    opal(k,[0,0,0],[
      [0,-.18,.56],[.036,-.179,.896],[.099,-.171,.96],[.143,-.161,.8],
      [.17,-.15,.62],[.184,-.138,.43],[.184,-.132,.29],[.191,-.13,.473],
      [.193,-.101,.38],[.192,-.089,.135],[.179,-.082,.083]
    ],color,2.34)
    k.cyl(0,-.182,0,.023,.008,small(bronze),18)
    k.cyl(0,-.191,0,.011,.011,small(iron),8)
    for(const s of side)k.rod(s*.206,-.075,0,s*.216,-.075,0,.006,pin,8)
    k.light({x:0,y:-.194,z:0,w:.34,d:.34,color,power,circuit:9})
  })
}

export function waitingLights(b:Kit){
  for(const s of side){
    cage(b,-15.45,1.2375+s*2.074,pi/2,.327)
    cage(b,-7.9+s*3.215,-4.1625,0,.198)
    cage(b,-1.3,1.2375+s*1.791,-pi/2,.157)
  }
  b.box(-8.384,3.487,1.2125,.252,.226,10.75,beam)
  dome(b,-2.167,.49,0xffefd5)
  dome(b,4.076,.266,0xdceeea)
}
