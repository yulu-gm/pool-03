import { type Joinery,k,TAU } from '../../../galleria/kit.ts'
import { obstacle,type Survey } from '../../shared/space.ts'
import { marquees } from '../shell/marquees.ts'
import { alloy,bone,both,bronze,coal,enamel,ivory,rivet } from './hardware.ts'

export const tenants: Record<string, string> = {
  lab:'ONE HOUR PHOTO',optics:'Pacific Optical', gifts:'From the Coast', disc:'B • SIDE  RECORDS',
  watch:'ALDER   TIME',arcade:'PIER  9   ARCADE',books:'Seaside Books',electro:'NORTHSTAR   TV & HI-FI',
}
const brands = ['Portland Shoes','Cascade', '', 'COVE  JEWELERS','', 'SUNDAYS','Rose & Finch','THE  ANCHOR','',
  'Seafarer', 'Sea Glass', 'MARINER', '', '', 'Blackbird', 'TRAVEL   HOUSE', 'WINDWARD', '', 'CAROUSEL',
  'Driftwood', 'BAYSIDE', '', 'Gulls & Co.', '', 'HARBOR   LIGHTS']
for (const [i,name] of brands.entries()) tenants['foam-'+String(i+1).padStart(2,'0')]=name

export function identity(g:Joinery,s:Survey) {
  g.group('wayfinding:fascias')
  for (const {id,x,y,z,yaw,w,h} of marquees) g.place(x,y,z,yaw,()=>{
    const publicShop=!id.startsWith('foam-')
    const light=['lab','arcade','disc','foam-01','foam-16','foam-23'].includes(id)
    if(tenants[id]) {
      const width=Math.min(w-.15,tenants[id].length*(publicShop?.338:.245)+.95)
      g.sign('store:'+id,0,0,.002,width,h-.036,publicShop?896:576,96,light?k.neon:k.ink,0xffffff,light?1.29:1)
      if(light)g.lamp(0,-.13,.12,0xffd799,.103,.15,0)
    } else {
      // Former lease. Cap the old conduit and show the pattern of the
      // missing sign's stud anchors without filling every bay with words.
      for(let j=-3;j<=3;j++)for(const t of both) {
        const u=j*.414+t*.030, v=t*.096
        g.front(u,v,.001,.041,.025,0x5b5142,k.enamel)
        rivet(g,u,v,.002,.011,coal)
      }
      g.box(.115,0,.018,.126,.128,.04,alloy,k.enamel)
    }
  })
  g.group('wayfinding:public')
  // Canopy graphics follow the orientation of each doorway, not the viewer.
  function hanging(x:number,z:number,y:number,top:number,yaw:number,w:number,key:string,back:string){
    g.place(x,y,z,yaw,()=>{
      for(const t of both) {
        const u=t*w*.361
        g.rod([u,.21,0],[u,top-y,0],.0112,alloy,k.steel,7)
        g.box(u,top-y-.026,0,.112,.052,.112,0x766452,k.steel)
        g.box(u,.239,0,.069,.072,.075,bronze,k.steel)
      }
      g.box(0,0,0,w,.451,.112,coal,k.enamel)
      for(const t of both) {
        g.place(0,0,.059*t,t===1?0:Math.PI,()=>{
          g.sign('path:'+(t===1?key:back),0,0,0,w-.064,.389,640,112,k.print)
          for(const q of both)g.box(0,.212*q,0,w-.008,.015,.012,bronze,k.brass,49)
        })
      }
    })
  }
  hanging(-34.07,4.1,2.934,4.8,0,3.08,'WEST 735','COURT 831')
  hanging(-4.43,-10,2.884,4.8,-Math.PI/2,2.68,'EAST 210','WEST 626')
  hanging(12.11,-25.45,3.021,4.8,-Math.PI/2,2.78,'EAST 421','WEST 202')
  hanging(15.05,-6.204,3.13,4.8,Math.PI,3.014,'MARKET B','WHITE 106')
  hanging(31.85,-6.82,3.041,4.8,0,3.4,'CINEMA E','COURT 041')
  hanging(-10.15,-6.883,3.117,5.05,0,3.426,'SHOPS N','FOUNTAIN 1')
  g.sign('path:CINEMA K',-14.55,8.71,-7.794,2.678,.342,640,96,k.neon,ivory,1.3)
  g.place(-27.646,0,5.95,Math.PI/2,()=>{
    g.box(0,3.312,.156,4.38,.713,.182,enamel,k.enamel)
    g.sign('path:WEST TEL',0,3.313,.25,4.129,.513,768,96,k.neon,0xfffff8,.942)
  })
  g.place(22.756,0,5.95,Math.PI/2,()=>{
    g.box(0,3.187,.142,5.216,.72,.168,0x325268,k.enamel)
    g.sign('store:white',0,3.187,.228,4.762,.619,768,112,k.ink)
  })
  // Printed vinyl in the existing east-wall tension track. Keep the
  // two bare hire bays, cut bolts and redundant upper picture lights.
  g.group('foam:east-track')
  g.place(7.239,7.386,5.95,-Math.PI/2,()=>{
    for(const i of [-1,0,1]){
      const x=4.264*i
      for(const t of both) {
        g.box(x,t*1.378,.025,4.236,.067,.077,alloy,k.steel)
        for(let j=-2;j<=2;j++) rivet(g,x+j*.91,t*1.378,.068,.014)
        g.box(x+t*1.84,1.738,.018,.098,.15,.05,alloy,k.steel)
        g.rod([x+t*1.84,1.74,.038],[x+t*1.84,1.65,.344],.016,coal,k.steel,7)
        g.box(x+t*1.84,1.639,.36,.221,.124,.211,0x525342,k.enamel)
        g.flat(x+t*1.84-.098,x+t*1.84+.098,.28,.435,1.576,i===-1?0x625d49:ivory,i===-1?k.steel:k.bulb,true,1.48)
        if(i!==-1)g.lamp(x+t*1.84,1.51,.437,0xffd299,.212,.146,1)
      }
    }
    g.box(0,0,.035,8.332,2.685,.057,0x514a39,k.enamel)
    g.sign('coast:regatta',0,0,.066,8.284,2.638,1216,384,k.print)
    for(const t of both){
      g.box(t*4.165,0,.061,.064,2.673,.04,bronze,k.brass)
      for(let i=-4;i<=4;i++)rivet(g,t*4.165,i*.298,.082,.012)
    }
  })
  // Hand-set glass mural under the south balcony. Original tide clock,
  // stepped reveal, discoloured brass and a movement stopped at 23:10:32.
  g.group('foam:mural')
  s.block(obstacle('relief',-10.15,19.713,12.96,.178,4.34,1.19))
  g.place(-10.15,2.74,19.8,Math.PI,()=>{
    g.box(0,0,.035,12.95,3.106,.071,0x4d5549,k.stone)
    g.sign('coast:mural',0,0,.073,12.814,2.926,1728,400,k.print)
    for(const t of both) {
      g.box(0,1.484*t,.084,12.909,.042,.052,bronze,k.brass)
      g.box(6.437*t,0,.084,.052,2.946,.052,bronze,k.brass)
      for(let i=1;i<=4;i++) {
        g.box((6.47+i*.079)*t,0,.053,.055,3.176-i*.301,.111,i%2?bronze:enamel,k.brass)
      }
    }
    g.rod([0,.103,.073],[0,.103,.174],.888,0x7f643c,k.brass,64,.855,true,true)
    g.rod([0,.103,.175],[0,.103,.184],.827,0x33433f,k.enamel,64,.826,true)
      // A single pressed dial with printed minute marks. A fan of caps
      // creates 64 separate irradiance seams under the moving hands.
      g.detail(58,()=>g.sign('coast:dial',0,.103,.192,1.602,1.602,456,456,k.print))
      for (let i=0;i<60;i+=5) {
      const a=i*TAU/60
      const tick=(r:number):[number,number,number]=>[r*Math.sin(a),.103+r*Math.cos(a),.201]
        g.rod(tick(.61),tick(.749),.015,0x434034,k.brass,8,.015,true)
    }
    for (const [a,len,r,col,offset] of [[11.176/12,.419,.032,coal,0],[10.5333/60,.65,.022,coal,.019],[32/60,.693,.009,0xa54c36,.041]]) {
      const point=(d:number):[number,number,number]=>[Math.sin(a*TAU)*d,.103+Math.cos(a*TAU)*d,.239+offset]
      g.rod(point(-.117),point(len),r,col,k.enamel,8,.009,true)
    }
    g.rod([0,.103,.195],[0,.103,.294],.054,bronze,k.brass,16,.044,true,true)
    for(const t of both) {
      for(let i=0;i<2;i++){
        const x=t*(1.718+3.744*i)
        g.box(x,1.586,.082,.394,.164,.161,bronze,k.steel)
        g.rod([x,1.586,.118],[x,1.586,.492],.027,bronze,k.brass,9)
        g.box(x,1.586,.506,1.122,.134,.184,0x626e5b,k.enamel)
        g.flat(x-.522,x+.522,.449,.576,1.517,0xffdfaa,k.bulb,true,2.4)
        g.lamp(x,1.476,.497,0xffd59b,.632,.18,1)
      }
    }
  })
}
