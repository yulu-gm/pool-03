import { plantLights } from './fixtures'
import { switchLights, switchAisle } from './architecture'

// Casing and pipe iron. Gravity accumulates grime below the split line
// and chalk on the crown. Use survey coordinates so flaking paint holds
// its scale on a short reducer, a long pipe or a small valve bonnet.
export const castIron = /* glsl */ `
 if(abs(m-72.)<.22||abs(m-75.5)<.74){
   vec2 face=vec2(P.x+P.z,P.y+.437*P.z-.324*P.x);
   vec3 scale=hotelPart?sheetStock(face*1.19+.021*wear.gr):texture2D(tSteel,face*.812+.021*wear.gr).rgb;
   vec3 sand=texture2D(tField,face*4.63).rgb-.5;
   // Gravity fixes the direction of the stain. A second projection on
   // the oblique flank keeps chips from stretching around a ninety.
   vec2 crossGrain=vec2(P.x-P.z,P.y+.413*P.x+.337*P.z);
   vec3 enamel=texture2D(tField,crossGrain*1.532+.023*wear.xy).rgb-.5;
   float bleed=texture2D(tField,vec2((P.x+P.z)*1.67+.014*noise.r,P.y*.205)).g;
   float fleck=.411*wear.x+.318*scale.r+.221*noise.r+.392*patina+.238*bleed-.084*n.y;
   float weather=smoothstep(.424,.832,fleck);
   float flaw=fleck+1.844*(.285-scale.g)+.249*enamel.r+.17*sand.g+.18*noise.b;
   float joint=0.;
   if(abs(m-75.)<.22){
     // TubeGeometry's U follows the bend. Blackening and blisters sit
     // beside each socket, broken up by paint left under the clamp.
     float t=min(tc.x,1.-tc.x);
     float creep=smoothstep(.37,.971,.573*wear.r+.417*enamel.r+.269*bleed+.327*scale.g);
     joint=1.-smoothstep(.065,.277,t+.072*noise.r-.193*creep);
     flaw+=.156*joint+.407*creep+.174*enamel.g;
     c*=.928+.352*(scale.g-.283)-.239*joint-.194*creep;
   }else if(abs(m-76.)<.22){
     flaw+=.183+.137*enamel.r;
     c*=.844+.45*noise.r+.38*wear.x;
   }
   float peel=smoothstep(.657,.718,flaw);
   float rim=smoothstep(.588,.659,flaw)-peel;
   vec3 iron=mix(vec3(.069,.038,.018),vec3(.184,.082,.037),smoothstep(.69,.88,flaw));
   float crown=smoothstep(.59,.948,n.y);
   float track=texture2D(tField,vec2((P.x+P.z)*1.149+.002*noise.r,P.y*.283)).r;
   float weep=smoothstep(.551,.846,.7*track+.18*weather+.196*enamel.r+.131*wear.g);
   c*=clamp(.692+.59*scale.g+.322*wear.g+.239*noise.b-.182*weather,.39,1.34);
   c*=1.-weep*vec3(.17,.258,.423);
   c=mix(c,iron*(.389+1.966*scale.g+.381*sand.r),peel*.938);
   c*=.975+.142*sand.r-.345*rim-.161*sat(-n.y)*(.52+bleed);
   c+=vec3(.029,.025,.019)*crown*(.64+wear.r+enamel.r+.29*noise.r);
   n=normalize(n+.103*sand+.104*noise+vec3(scale.gr-vec2(.286,.329),.0)*.237+rim*enamel*.62);
   shine=clamp(.336+.126*wear.r+.162*noise.g-.174*weather-.147*peel-.149*crown-.071*rim-.126*joint,.032,.537);
 }else `

// Only a strip in the current chase can be seen in the enamel. Use the
// source's physical footprint, including the two rotated cross lights.
const colors = ['vec3(.748,1.,.923)', 'vec3(1.,.76,.473)', 'vec3(1.,.486,.24)']
function source(x: number, z: number, i: number) {
  const span = x < 40 || x === 48.66 ? '.0815,.715' : '.715,.0815'
  return (
    'strip(r,vec3(' + x.toFixed(3) + ',2.48,' + z.toFixed(3) + ')-P,vec2(' + span + '),gloss)*' + colors[i]
  )
}
function row(column: number) {
  return plantLights
    .filter(([x]) => x === column)
    .map(([x, z, i]) => source(x, z, i))
    .join('+')
}
export const chaseGlints = /* glsl */ `
 // Integrate a rough reflection over the diffuser's projected outline.
 // Seen at a shallow angle the emitted solid angle becomes very small.
 vec3 relayGlint(vec3 r,vec3 n,float gloss) {
   if(r.y<=.018||P.y>=7.261)return vec3(.0);
   float path=(7.261-P.y)/r.y;
   vec2 hit=P.xz+path*r.xz;
   float blur=.018+path*(.043+.225*sq(1.-min(1.,gloss)));
   vec2 radii=vec2(.094,.747);
   vec2 sigma=sqrt(radii*radii*.35+blur*blur);
   vec3 result=vec3(.0);
   const vec4 tubes[${switchLights.length}]=vec4[](${switchLights.map(([x, c]) => 'vec4(' + [x, ...c].join(',') + ')').join(',')});
   for(int j=0;j<${switchLights.length};j++){
     vec4 lamp=tubes[j];
     vec2 source=vec2(lamp.x,${switchAisle});
     if(abs(source.x-P.x)>3.45)continue;
     vec2 offset=(hit-source)/sigma;
     result+=lamp.yzw*exp(-.5*dot(offset,offset));
   }
   float area=radii.x*radii.y*.35/(sigma.x*sigma.y);
   return result*area*smoothstep(.0,.46,r.y)*smoothstep(.0,.14,dot(n,r));
 }

 vec3 plantStrip(vec3 r,float gloss) {
   if(r.y<.038 || P.y>=2.48)return vec3(.0);
   if(P.x<40.84&&P.z>11.74&&P.z<14.94)return ${row(35.89)};
   if(P.x>44.4&&P.x<51.6&&P.z>13.67&&P.z<17.38)return ${row(48.66)};
   if(P.x>=51.6)return ${row(54)};
   return ${row(42.54)};
 }
`
