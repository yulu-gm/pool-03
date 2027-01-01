// West stair bypass. Both sightlines turn a corner rather than aim at a door.
// X = +/-6, Z = +/-4.8. Two clear cross-aisles, north and south of the ticket office.
export function waiting(r,b){
 if(r.id!=='wait')return false
 const {box,cyl,rod}=b
 // Disused payment window. The closed return wall hides someone doubling back.
 box(-.3,1.16,-.13,5.82,2.32,1.41,'white')
 box(-.3,2.38,-.13,6.02,.17,1.57,'steel')
 box(-.3,.14,-.13,5.9,.27,1.48,'steel')
 for(const s of [-1,1]){
  const z=-.13+s*.77
  box(-.26,1.56,z,4.9,.87,.092,'glass')
  box(-.26,1.12,z+s*.22,5.49,.096,.62,'chalk')
  for(let i=0;i<5;i++)box(-2.73+i*1.23,1.59,z+s*.045,.079,.96,.124,'stone')
  for(let i=0;i<4;i++)box(-2.11+i*1.23,1.19,z+s*.17,.39,.07,.28,'steel')
 }
 box(-.21,2.21,.594,2.94,.295,.069,'accent')
 for(const x of [-4.2,4.2]){
   for(let j=0;j<2;j++){
     const u=x-.4+j*.8
     box(u,.45,3.88,.7,.11,.65,'stone')
     box(u,.77,4.18,.71,.64,.095,'glass')
     box(u,.21,3.94,.12,.42,.16,'steel')
   }
   box(x,.07,3.91,1.52,.1,.24,'steel')
 }
 // The two rails of the old queue face the long return lane.
 for(let i=0;i<4;i++){
   const x=-1.92+i*1.21
   cyl(x,.48,3.78,.04,.96,'steel')
   cyl(x,.055,3.78,.21,.082,'steel')
   if(i<3)rod(x,.9,3.78,x+1.21,.9,3.78,.033,'accent')
 }
 for(let i=0;i<4;i++)box(-2.72+i*1.54,.027,-2.84,.69,.021,.087,'accent')
 return true
}
