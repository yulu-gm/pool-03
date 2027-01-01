import {upperHides} from './upperHides.js'
import {retailHides} from './retailHides.js'
import {officeHides} from './officeHides.js'
import {marketHides} from './marketHides.js'

export const hides={M2:upperHides,M1:retailHides,'L0':officeHides,'M−1':marketHides}
export const toFloor=(h,x,z)=>[h.x+x*Math.cos(h.a)+z*Math.sin(h.a),h.z+z*Math.cos(h.a)-x*Math.sin(h.a)]
export const fronts=h=>h.kind==='desk'?[toFloor(h,0,1.5),toFloor(h,0,-1.5)]:[toFloor(h,0,1.4)]
const sides=[-1,1],lip=0x305951,metal=0x71928b,ivory=0xf6f4e8,stripe=0xe6a345

export function fitShelters(r,b,sites=hides[r.f]||[]){
 for(const h of sites)if(h.room===r.id){
   // Child batches have a local pivot. Closed is the actual navigation and
   // occlusion pose; inspection only takes a skin off the display model.
   b.animate('site-'+h.id,c=>{
      if(h.kind==='locker')wardrobe(h,c);else bench(h,c)
   },g=>{
      g.name=h.id
      g.position.set(h.x,0,h.z)
      g.rotation.y=h.a
   })
 }
}

function wardrobe(h,b){
 const {box}=b
 box(0,.067,0,1.22,.134,.92,'dark')
 box(0,.138,0,1.22,.024,.92,metal)
 box(0,1.17,-.429,1.22,2.06,.062,metal)
 for(const s of sides){
   box(.58*s,1.16,0,.06,2.03,.92,metal)
   box(.578*s,1.16,.434,.066,2.03,.052,lip)
   box(.529*s,1.96,.046,.035,.061,.654,'stone')
 }
 box(0,2.035,-.015,1.1,.041,.794,'stone')
 box(0,2.205,0,1.22,.07,.92,lip)
 box(0,2.134,.421,1.12,.081,.058,metal)
 box(0,2.136,.454,.317,.04,.008,stripe)
 for(let j=0;j<2;j++)box(-.291,2.075+.052*j,-.012,.34,.048,.38,j?'white':'chalk')
 for(const s of sides){
   const pieces=b.animate('hide-'+h.id,c=>{
     c.box(-s*.272,1.126,0,.539,1.94,.044,0x9cbbb2)
     c.box(-s*.273,1.126,.024,.475,1.87,.012,0xabc7bd)
     for(const y of [.39,1.765])for(let i=0;i<5;i++){
       c.box(-s*.276,y+i*.036-.074,.035,.286,.017,.011,lip)
       c.box(-s*.276,y+i*.036-.065,.038,.289,.01,.018,'stone')
     }
     c.box(-s*.273,1.532,.052,.196,.095,.026,lip)
     c.box(-s*.273,1.53,.066,.16,.066,.007,ivory)
     for(const y of [.372,1.866])c.cyl(0,y,.016,.023,.137,'steel',9)
     c.box(-s*.451,1.134,.048,.074,.265,.029,'dark')
     for(const t of sides)c.rod(-s*.451,1.133+t*.075,.057,-s*.451,1.133+t*.075,.106,.015,ivory)
     c.rod(-s*.451,1.058,.107,-s*.451,1.208,.107,.017,ivory)
     c.box(-s*.454,.978,.043,.029,.048,.02,stripe)
   },(g,v)=>{g.position.set(s*.546,0,.422);g.rotation.y=s*v*1.68})
   b.animate('inspect-'+h.id,()=>{},(_,v)=>{pieces.visible=!v})
 }
}
function bench(h,b){
 for(const s of sides){
   b.box(1.178*s,.552,0,.109,.937,1.226,metal)
   b.box(1.178*s,.5,0,.118,.708,1.112,0x96b3ac)
   b.box(1.178*s,.106,0,.13,.118,1.23,lip)
   for(const t of sides)b.cyl(1.178*s,.039,t*.48,.05,.078,'dark')
   b.box(1.178*s,.96,0,.13,.076,1.22,lip)
 }
 b.animate('inspect-'+h.id,c=>{
   c.box(0,1.058,0,2.48,.084,1.26,ivory)
   for(const z of [-.58,.58]){
     c.box(0,.962,z,2.25,.118,.072,metal)
     c.box(0,.958,z*1.072,.326,.06,.01,stripe)
     for(const s of sides)c.box(s*.785,.89,z, .557,.211,.094,metal)
   }
   if(h.id==='sorting-bench'){
     for(const [x,z,w,d,t] of [[-.81,0,.57,.58,.46],[.57,-.12,.72,.53,.34],[.74,.32,.62,.3,.23]]){
       c.box(x,1.1+t/2,z,w,t,d,0xc7aa7c)
       c.box(x,1.107+t,z,.056,.015,d,'white')
       c.box(x+w*.19,1.1+t*.5,z+d/2,.145,.073,.012,'white')
     }
   }else{
     for(const s of sides){
       for(let i=0;i<3;i++)c.box(.833*s,1.12+i*.035,-.18,.41,.032,.54,i===0?'stone':'white',s*.032*i)
       c.box(.83*s,1.18,-.31,.26,.009,.049,'steel')
     }
     c.box(-.12,1.11,.29,.38,.019,.417,'white',.12)
     if(h.id==='typingDesk'||h.id==='street-repairs'){
       c.box(.06,1.195,-.218,.694,.19,.42,'steel')
       c.box(.06,1.309,-.278,.512,.067,.252,'dark')
       for(let row=0;row<3;row++)for(let i=0;i<9;i++)c.box(i*.061-.206,1.305,-.017-row*.047,.05,.03,.036,ivory)
       c.box(.046,1.473,-.376,.418,.316,.025,'chalk')
     }else{
       c.cyl(.56,1.204,.3,.078,.208,metal)
       for(let i=0;i<3;i++)c.cyl(.52+i*.034,1.33,.3,.009,.122,'dark')
     }
   }
 },(g,v)=>{g.visible=!v})
}
