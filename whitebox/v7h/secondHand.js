// All coordinates are in metres on the existing basement datum. The new
// storefronts stop at either cheek of N, leaving the entire escalator bay free.
function suite(id,label,left,right,north=-17.15,south=-6.65){
 return [id,label,(left+30.45)/7,(north+6.65)/7,(right-left)/7,(south-north)/7]
}
export const annexRooms=[
 suite('watchFix','修表铺',-30.45,-21.9),
 suite('spares','配件行',-21.9,-13.7),
 suite('serviceLab','电器维修',-13.7,-1.05),
 suite('supplyLane','备货后巷',-30.45,-1.05,-20.65,-17.15),
 suite('salvage','拆机库',14.35,22.4),
 suite('sortingBay','旧机回收',22.4,30.45),
 suite('rearBay','拆件后场',14.35,30.45,-20.65,-17.15)
]
// Splayed shop fronts, staggered rear doors. Each transit passes at
// least one full-height shelf before turning into the common stock aisle.
const openings=[
 ['market','watchFix',-23.95,-6.65,2.6],['market','spares',-19.85,-6.65,2.48],
 ['market','serviceLab',-3.45,-6.65,2.75],
 ['watchFix','supplyLane',-27.6,-17.15,2.1],['spares','supplyLane',-15.9,-17.15,1.95],
 ['serviceLab','supplyLane',-10.15,-17.15,2.24],
 ['second','salvage',15.98,-6.65,2.45],['second','sortingBay',28.77,-6.65,2.42],
 ['salvage','rearBay',19.85,-17.15,2.2],['sortingBay','rearBay',24.65,-17.15,2.18]
]
export const annexEdges=openings.map(([a,b])=>[a,b])
export const annexGates=Object.fromEntries(openings.map(([a,b,...v])=>[a+b,v]))

// The raised skirt, the counter and the rear fire door are three distinct
// thresholds. No solid flanking panel spans an opening in the floor plan.
export function openFront(box,x,span,width,n=1){
 const ink='dark',trim='stone',slats='steel'
 const cheek=(span-width)*.5
 for(const side of [-1,1]){
   box(x+side*(width+cheek)/2,1.13,-6.32,cheek,2.26,.26,trim)
   box(x+side*(width/2+.045),1.18,-6.17,.085,2.36,.14,ink)
 }
 box(x,2.50,-6.32,span,.53,.58,ink)
 for(let i=0;i<4;i++)box(x,2.25+i*.096,-6.014,width,.075,.054,slats)
 box(x,2.236,-5.978,width+.05,.083,.09,trim)
 box(x,2.83,-6.232,span-.1,.43,.66,0x3b766f)
 for(let j=0;j<n;j++)box(x+(j-(n-1)/2)*.185,2.82,-5.88,.12,.2,.035,'white')
 for(const s of [-1,1])box(x+s*(span*.5-.4),2.83,-5.88,.18,.09,.035,'brass')
}
export function annexObjects(r,b,box,load){
 const sign=[-1,1],teal=0x43817a,graphite='dark',canvas='stone',rim='steel',milk='white'
 const rod=(x,y,z,u,v,w,...args)=>b.rod(x-r.x,y,z-r.z,u-r.x,v,w-r.z,...args)
 const disc=(x,y,z,s,c)=>rod(x,y,z-.04,x,y,z+.04,s,c)
 function shelf(x,z,w,h=2.14,tiers=4,depth=.79){
   for(const s of sign)for(const t of sign) box(x+s*(w-.055)*.5,h*.5,z+t*(depth-.06)*.5,.065,h,.065,graphite)
   const count=Math.ceil(w/.91),pitch=(h-.15)/tiers
   for(let j=0;j<=tiers;j++){
     const y=.12+j*pitch
     box(x,y,z,w,.075,depth,rim)
     if(j===tiers)continue
     for(let i=0;i<count;i++){
       const px=x+((i+.5)/count-.5)*w,high=pitch*(.49+.09*((i+2*j)%4))
       box(px,y+.04+high/2,z,w/count-.094,high,depth-.11,(i+j)%3===0?canvas:milk)
       box(px,y+.04+high/2,z+(depth-.09)*.5,w/count*.42,.087,.027,j%2?rim:teal)
     }
   }
 }
 function display(x,z,w){
   box(x,.369,z,w-.11,.714,.815,canvas)
   box(x,.109,z,w,.148,.903,rim)
   box(x,.764,z,w,.083,.934,teal)
   for(const s of sign)for(const t of sign)box(x+s*(w/2-.048),.932,z+t*.397,.075,.35,.07,rim)
   for(let i=0;i<Math.floor(w/.44);i++){
     const px=x-w/2+.30+i*.43
     box(px,.862,z,.248,.107,.51,milk)
     box(px,.927,z,.15,.045,.24,graphite)
   }
   box(x,1.14,z,w+.04,.093,.946,'glass')
 }
 function tv(x,y,z,w,old=false){
   box(x,y+w*.375,z,w,w*.75,.67*w,old?graphite:canvas)
   box(x-.057*w,y+w*.391,z+w*.34,w*.783,w*.57,.07,old?rim:graphite)
   for(const s of sign)disc(x+.404*w,y+w*(.47+s*.096),z+w*.36,w*.052,old?canvas:rim)
   for(let i=0;i<3;i++)box(x+w*.407,y+(.14+i*.046)*w,z+w*.35,w*.104,.016,.029,graphite)
 }
 function bench(x,z,w){
   for(const s of sign)box(x+s*(w*.5-.19),.47,z,.23,.94,.78,rim)
   box(x,.94,z,w,.117,.9,canvas)
   box(x,.91,z+.454,w,.058,.033,teal)
 }
 // Servicing and loading aisles have their own exposed utilities. Nothing
 // below 2.10 m intrudes into the 1.9 m passing strip in the middle.
 function trunk(){
   for(const s of sign)rod(r.l+.2,3.06,-20.04+s*.153,r.right-.2,3.06,-20.04+s*.153,.084,s>0?rim:teal)
   for(let x=r.l+1.5;x<r.right-.8;x+=3.27){
     box(x,2.94,-20.04,.09,.097,.76,graphite)
     box(x,3.25,-19.715,.065,.59,.065,rim)
   }
 }
 switch(r.id){
 case 'watchFix':
   display(-27.55,-8.95,3.89)
   // The other half of this work island is a real pass-through repair bench.
   shelf(-24.93,-12.12,3.2,2.1,4)
   bench(-24.47,-16.32,3.52)
   for(const [i,x] of [-25.73,-24.51,-23.29].entries()){
     disc(x,2.02,-16.954,.48,teal);disc(x,2.02,-16.867,.421,milk)
     rod(x,2.02,-16.817,x+.03,2.38,-16.817,.027,graphite)
     rod(x,2.02,-16.807,x+.27*(i-1),1.88,-16.807,.036,graphite)
   }
   for(const z of [-14.91,-10.7]){
     box(-29.91,1.14,z,.53,2.27,1.68,canvas)
     for(let j=0;j<8;j++)box(-29.625,.19+j*.273,z,.108,.21,1.56,j%2?milk:rim)
   }
   return true
 case 'spares':
   shelf(-16.85,-9.02,4.9,2.17,5)
   shelf(-18.58,-12.76,4.18,2.05,4)
   shelf(-19.05,-16.34,4.39,2.22,5)
   box(-14.12,1.19,-13.25,.4,2.38,3.86,canvas)
   for(let j=0;j<5;j++)box(-14.38,.326+.432*j,-13.25,.22,.329,3.57,rim)
   return true
 case 'serviceLab':
   // A paper log, a disconnected telephone and its two-prong lead.
   bench(-7.2,-12.15,4.82)
   box(-7.2,1.038,-12.15,.86,.072,.412,milk,-.14)
   box(-7.21,1.084,-12.15,.046,.023,.407,teal,-.14)
   box(-8.21,1.115,-12.08,.5,.221,.37,graphite)
   box(-8.21,1.282,-12.115,.648,.114,.19,teal)
   for(const s of sign)box(-8.21+s*.248,1.241,-12.116,.172,.153,.222,rim)
   rod(-8.438,1.18,-12.22,-8.78,1.025,-12.31,.019,graphite)
   tv(-5.52,1.0,-12.12,.92)
   shelf(-7.61,-16.36,2.07,2.14,4)
   load(-3.78,-16.13,3.11,1.36,1.91,3)
   display(-7.45,-8.85,4.12)
   for(const z of [-11.02,-8.14])load(-12.34,z,1.58,1.31,1.84)
   box(-1.79,1.07,-11.41,.72,2.14,5.48,canvas)
   for(let j=0;j<6;j++)box(-2.164,1.12,-13.68+j*.91,.084,2.017,.822,rim)
   return true
 case 'supplyLane':
   trunk()
   for(const [x,w] of [[-23.37,3.35],[-12.76,2.47],[-7.03,2.65]])shelf(x,-20.02,w,2.07,3,.72)
   load(-3.17,-19.01,2.83,2.07,1.44,3)
   load(-29.52,-18.73,1.16,1.45,1.96,1)
   return true
 case 'salvage':
   // Paired stacks of CRTs close the diagonal from the street to the door.
   box(18.86,.136,-10.43,4.15,.261,1.21,rim)
   for(let i=0;i<4;i++)for(let j=0;j<(i===3?1:2);j++)tv(17.38+i*.977,.27+j*.703,-10.43,.932,(i+j)%2===0)
   load(18.53,-11.51,3.27,.91,2.02,3)
   shelf(17.65,-16.37,2.08,2.12,4)
   box(21.65,1.1,-12.31,.67,2.2,4.53,canvas)
   for(let j=0;j<4;j++)box(21.286,.38+j*.49,-12.31,.077,.366,4.4,teal)
   return true
 case 'sortingBay':
   bench(25.42,-8.29,4.18)
   for(let j=0;j<3;j++)tv(24.12+j*1.2,1,-8.29,.83,j%2===0)
   shelf(25.81,-11.23,4.71,2.27,3,1.12)
   load(28.27,-15.82,3.19,1.75,1.84,3)
   box(23.02,.77,-14.59,.56,1.54,3.18,teal)
   return true
 case 'rearBay':
   trunk()
   load(16.86,-18.61,3.31,1.75,1.99,3)
   shelf(22.11,-20.02,3.01,2.3,4,.61)
   load(28.37,-19.05,2.87,2.13,1.67,2)
   return true
 }
 return false
}
