import { ductHangers, ductRuns } from './levels'

// Ventilation trunk. A folded diagonal stiffens each sheet. Dust survives
// longest on the crown and in the strip protected by the joint. Pins, the
// stain beneath them and the profile all use the same hanger stations.
export const sheetMetal = /* glsl */ `
 if(m>78.5&&m<80.5){
   bool trim=m>79.5;
   float run=P.x<42.?${ductRuns[0]}:P.x<54.?${ductRuns[1]}:${ductRuns[2]};
   vec2 local=vec2(P.x-run,P.y-2.802);
   float station=(P.z+${(-ductHangers[0] - 0.11).toFixed(3)})/1.77;
   float seamDist=abs(fract(station+.5)-.5)*1.77;
   float id=hash21(vec2(floor(station),run));
   float rib=1.-smoothstep(.022,.096,seamDist);
   float crown=smoothstep(.67,.974,n.y);
   float flank=abs(n.x);
   float lipDistance=.442-abs(local.x);
   vec2 plan=vec2(P.z,abs(n.y)>.6?P.x:P.y);
   vec3 metal=texture2D(tSteel,mat2(.714,-.403,.403,.714)*plan+.017*wear.rb+id*.31).rgb;
   vec3 zinc=texture2D(tField,mat2(1.67,-1.137,1.137,1.67)*plan+.082*wear.rr).rgb;
   vec3 oxide=texture2D(tField,plan*vec2(1.63,.483)+.057*zinc.rg).rgb;
   float drag=texture2D(tField,plan*vec2(.217,7.52)+.14*wear.b).g;
   float dust=smoothstep(.178,.828,.256*wear.x+.27*zinc.r+.374*oxide.g+.164*drag+.196*rib);
   float rust=smoothstep(.41,.81,.13*wear.r+.182*zinc.g+.146*patina+.25*oxide.g+.255*rib+(trim?.122:.0));
   float bleed=1.-smoothstep(.006,.029,abs(seamDist-.043+.012*(oxide.g-.5)));
   rust+=bleed*flank*smoothstep(-.109,.119,local.y+.073*wear.y)*.539;
   float wiped=exp(-43.*abs(lipDistance-.033+.008*(oxide.r-.5)))*smoothstep(.334,.613,wear.x);
   float grain=.158*noise.g+.174*wear.g+.316*drag+.339*metal.g+.211*zinc.x;
   c*=.646+grain-.346*patina;
   c=mix(c,vec3(.423,.397,.329)*(.521+grain),crown*dust*(trim?.383:.728));
   c=mix(c,vec3(.158,.067,.029)*(.492+grain),sat(rust)*.83);
   c*=1.-.318*rib-.164*crown*wiped;
   if(!trim){
     vec2 relief=vec2(2.*fract(station)-1.,local.x/.442);
     float line=abs(relief.x)-abs(relief.y);
     float fold=smoothstep(-.069,.069,line);
     float contour=(1.-smoothstep(.0,.075,abs(line)))*abs(n.y);
     c*=1.+abs(n.y)*(.064*fold*sign(relief.x)+.055*(1.-fold)*sign(relief.y))-.083*contour;
     n.xz+=abs(n.y)*vec2((1.-fold)*sign(relief.y),.58*fold*sign(relief.x))*.049;
     float turn=exp(-58.*max(.0,lipDistance));
     c*=1.-.294*turn*crown-.276*flank*smoothstep(.074,.126,local.y);
     c*=.873+.199*id;
   }
   n=normalize(n+.047*(zinc-.5)+.041*(metal-.27)+.031*noise);
   shine=clamp(.514+.222*drag-.34*dust*crown-.281*rust+.236*wiped,.093,.823);
 }else if(abs(m-82.)<.23) {
   // Primer shows through the hand-polished side of the ochre rail.
   vec2 tube=vec2(P.z+P.x*.191,P.x+P.y*.731);
   vec3 iron=texture2D(tSteel,tube*2.32+.011*wear.gr).rgb;
   float scales=texture2D(tField,tube*vec2(2.13,5.86)).r;
   float worn=.258*wear.r+.292*scales+.16*noise.g+.294*patina+.21*iron.g+.083*n.y;
   float hand=exp(-sq((P.z+12.064)*4.179))+exp(-sq((P.z+13.433)*7.36));
   worn+=.131*hand+.046*smoothstep(.382,.644,wear.b+noise.r*.318);
   float peel=smoothstep(.562,.659,worn);
   float edge=smoothstep(.512,.561,worn)-peel;
   vec3 steel=mix(vec3(.091,.044,.019),vec3(.263,.257,.207),wear.x*.8+.2*noise.g);
   c=mix(c*(.749+.36*iron.g+.146*wear.b+.167*noise.g),steel,peel);
   c*=1.-.39*edge-.257*sat(-n.y);
   n=normalize(n+noise*(.033+.217*edge));
   shine=.271+.224*scales+.162*n.y-.168*edge;
 }else `
