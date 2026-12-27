// Test the near and far jambs independently. The thickness of the arch
// matters at grazing incidence and while facing back into the hall.
export const saltLight = /* glsl */ `
const vec3 moonRay=normalize(vec3(-.860645,.21344,-.46297));
const vec3 lunarTint=vec3(.628,.808,.938);
float vault(vec3 samplePos,float x,float softness){
 float travel=max(.0,(x-samplePos.x)/moonRay.x);
 vec2 yz=samplePos.yz+travel*moonRay.yz;
 float center=abs(mod(yz.y+55.96,5.056)-2.528);
 float cut=length(vec2(center,max(0.,yz.x-4.493)))-1.9365;
 return (1.-smoothstep(-softness,softness,cut))*smoothstep(-.06,.06,yz.x)
       *smoothstep(-55.95,-55.57,yz.y)*(1.-smoothstep(-31.1,-30.7,yz.y));
}
float moonShade(vec3 p){
 float w=.046+.023*max(0.,p.x-22.);
 float open=vault(p,22.807,w)*vault(p,21.667,w);
 if(p.x>28.44){
   vec2 z=p.z+55.96-(p.x-vec2(28.47,29.612))*.53794;
   float blocked=abs(mod(.5*(z.x+z.y)+2.528,5.056)-2.528);
   open*=mix(1.,smoothstep(.851-w,.928+w,blocked),smoothstep(28.46,29.02,p.x));
 }
 return open;
}
float sconceOffset(float z){
 float a=z+43.32;
 return sign(a+.001)*(abs(a)>8.185?10.67:5.70)-a;
}
float wallSconce(float z){return abs(sconceOffset(z));}
vec3 harborLight(vec3 p,vec3 n,vec3 v,float gloss){
 vec3 r=reflect(-v,n);
 float open=moonShade(p+n*.023);
 vec3 c=lunarTint*open*(.014+.375*max(.0,dot(n,moonRay)));
 c+=gloss*lunarTint*open*(.071*pow(sat(dot(r,moonRay)),23.)+.76*pow(sat(dot(r,moonRay)),515.));
 float endWall=abs(p.z+43.32)-12.64;
 if(endWall> -1.4&&abs(p.x-26.92)<2.){
    vec3 toward=vec3(clamp(26.92-p.x,-.413,.413)+(26.92-p.x)*.3,2.951-p.y,-(endWall+.257)*sign(p.z+43.32));
    float lit=exp(-1.89*pow(abs(p.x-26.92),2.6)-1.23*abs(endWall))*smoothstep(-.02,.297,toward.y);
    c+=vec3(.209,.146,.077)*lit*(.31+.69*max(.0,dot(n,normalize(toward))))/(.336+dot(toward,toward));
 }
 vec3 diff=vec3(32.32-p.x,1.71-p.y,sconceOffset(p.z));
 float d=dot(diff,diff);
 float key=1.-smoothstep(.03,3.91,d);
 c+=vec3(.173,.068,.022)*key*(.42+.58*max(.0,dot(n,normalize(diff+.0001))))/(.073+d);
 return c;
}
`

// Both camera passes reconstruct an offshore point from the eye and
// intersect the displaced water a second time before evaluating glints.
export const beyond = /* glsl */ `
float coastNoise(vec2 p){return textureLod(tField,p,0.).r;}
vec2 ridge(float angle){
 float a=angle*.217;
 float top=.049+.037*(coastNoise(vec2(a,.554))-.47)+.019*(coastNoise(vec2(a*2.76,.413))-.5)+.005*(coastNoise(vec2(19.45*a,.42))-.5);
 float low=.016+.024*(coastNoise(vec2(a*1.54,.284))-.5)+.0039*(coastNoise(vec2(a*8.12,.788))-.5);
 return vec2(top*(smoothstep(.28,.76,angle)+.55*smoothstep(.81,1.18,-angle)),low*smoothstep(.049,.473,angle));
}
float swell(vec2 p){
 vec2 u=p*vec2(.81,1.);
 float w=.078*sin(1.276*u.x+.292*u.y-3.235*time+.36*sin(.702*u.y-.313*time))+.059*sin(.746*u.x+.817*u.y-3.16*time);
 w+=.039*sin(2.791*u.x-.912*u.y-4.79*time+.4*sin(u.x-u.y))+.011*sin(5.911*u.x+3.126*u.y-7.26*time);
 return w;
}
float beamClock(){
 float q=mod(time+1.92,8.45);
 return .21+.98*exp(-sq(q-.78)*38.)+.81*exp(-sq(q-2.18)*44.);
}
vec3 outsideWater(vec3 dir,float ang,float pixel){
 float slope=max(.00005,-dir.y);
 float t=(cameraPosition.y+4.4)/slope;
 vec2 pos=cameraPosition.xz+t*dir.xz;
 float farField=smoothstep(25.,513.,t);
 float stepSize=clamp(.021+t*.00064,.015,.37);
 float height=swell(pos)*(1.-farField);
 pos-=dir.xz*(height/slope);
 float a=swell(pos);
 vec2 grad=(vec2(a)-vec2(swell(pos+vec2(stepSize,0.)),swell(pos+vec2(0.,stepSize))))*(1.-farField)/stepSize;
 float level=clamp(log2(max(.99,pixel*t*8.7/sqrt(slope))),.0,5.8);
 vec4 first=textureLod(tWave,pos*vec2(.074,.046)-vec2(.065,-.007)*time,level);
 vec4 second=textureLod(tWave,pos*.16+first.w*.033-vec2(.082,.025)*time,level+.58);
 vec2 tiny=textureLod(tWave,pos*.496-vec2(.291,.034)*time,level+1.38).rg;
 grad+=.536*(first.rg-.5)+.321*(second.rg-.5)+.254*(tiny-.5);
 vec3 normal=normalize(vec3(grad.x,1.,grad.y));
 vec3 r=reflect(dir,normal);
 float mu=max(.0,dot(-dir,normal));
 vec3 deep=vec3(.0026,.0089,.0125)*(.61+2.16*first.b+.35*a);
 vec3 glint=mix(vec3(.023,.036,.051),vec3(.004,.012,.024),smoothstep(.0,.31,r.y));
 float fresnel=.026+.974*pow(1.-sat(mu),5.);
 vec3 c=mix(deep,glint,max(.047,fresnel));
 vec3 h=normalize(moonRay-dir);
 float lit=max(.0,dot(h,normal));
 float spec=pow(lit,mix(490.,51.,farField));
 vec2 axis=normalize(moonRay.xz);
 float across=dot(dir.xz,vec2(axis.y,-axis.x));
 float streak=(.028+.064*first.b)*exp(-sq(across*7.6))*(1.-smoothstep(.184,.43,slope));
 c+=lunarTint*(spec*(.123+fresnel)*3.39+streak)*smoothstep(-.09,.16,r.y);
 float crest=smoothstep(.552,.68,first.a+.097*(second.a-.5)+a*.187)*max(.0,a+.036);
 c+=vec3(.037,.061,.064)*crest;
 float spread=(ang-.214+.15*grad.y)/(.012+.102*slope);
 c+=vec3(.236,.048,.019)*beamClock()*exp(-spread*spread-slope*31.)*(.13+.87*first.b);
 float mist=1.-exp(-t*.00116);
 vec3 haze=vec3(.028,.041,.062)+lunarTint*.031*exp(-sq(across*4.));
 return mix(c,haze,.88*mist);
}
vec3 midnight(vec3 d){
 vec3 dir=normalize(d);
 float ang=atan(dir.z,-dir.x);
 float pixel=clamp(length(fwidth(dir)),.00027,.012);
 float horizon=exp(-max(.0,dir.y)*9.93);
 vec3 sky=mix(vec3(.0024,.0068,.016),vec3(.037,.058,.081),horizon);
 vec2 uv=dir.zy/(.668+abs(dir.x))+.06;
 float r=distance(dir,moonRay);
 // Thin, broken cloud lit through from above, with a lower drifting bank.
 vec2 wind=vec2(.00161,-.00017)*time;
 vec2 cloudP=uv*vec2(.57,1.747)+wind+vec2(.418,.135);
 float billow=coastNoise(cloudP);
 float bank=.516*billow+.31*coastNoise(cloudP*2.59+wind)+.174*coastNoise(cloudP*5.22-.039*billow);
 float bankMask=smoothstep(.429,.677,bank)*(.748+.32*horizon);
 float gauze=smoothstep(.363,.73,coastNoise(uv*vec2(.721,3.2)+.19+.47*wind));
 float rim=.03*exp(-r*2.)*(1.-bankMask);
 float width=.0112;
 vec2 disc=(dir.zy-moonRay.zy)/width;
 float maria=.638*coastNoise(disc*.123)+.362*coastNoise(disc*.361+.13);
 float silver=(1.-smoothstep(width-.43*pixel,width+.47*pixel,r))*(3.27+2.41*maria);
 vec2 cell=uv*119.;
 vec2 id=floor(cell);
 float star=smoothstep(.964,.999,hash21(id))*exp(-58.*sq(length(fract(cell)-.49)))*smoothstep(.075,.293,dir.y);
 sky+=star*.109*(1.-.86*gauze);
 sky+=lunarTint*(.071*exp(-5.92*r)+.192*exp(-28.*r)+.31*exp(-96.*r)+silver);
 vec3 clouds=vec3(.0021,.0065,.012)+lunarTint*(rim*.561+.062*exp(-6.*r)+.008*billow);
 sky=mix(sky,clouds,min(.975,bankMask*.916+.27*gauze));
 vec2 hills=ridge(ang);
 vec2 edges=1.-smoothstep(hills-vec2(.0017),hills+.0018,vec2(dir.y));
 sky=mix(sky,vec3(.018,.031,.047),edges.x*.77);
 sky=mix(sky,vec3(.007,.014,.021),edges.y*.88);
 vec3 c=sky;
 if(dir.y<pixel){
   vec3 sea=outsideWater(dir,ang,pixel);
   c=mix(sea,sky,smoothstep(-pixel,pixel,dir.y));
 }
 // A few unsteady lamps on the breakwater, almost lost through the haze.
 float strip=(ang+.19)*207.;
 float q=hash21(vec2(floor(strip),26.6));
 vec2 light=vec2((fract(strip)-.5)/207.,dir.y-.0011-.00476*q);
 float diameter=.000768+pixel*.446;
 float points=smoothstep(.812,.95,q)*exp(-dot(light,light)/(diameter*diameter))*smoothstep(.19,.51,ang);
 c+=mix(vec3(.438,.266,.129),vec3(.37,.441,.48),smoothstep(.951,.964,q))*points;
 float tower=length(vec2(ang-.214,dir.y-.0107));
 c+=vec3(1.,.133,.023)*beamClock()*(.132*exp(-tower*149.)+.974*exp(-sq(tower/(.00186+.31*pixel))));
 return max(c,vec3(.0));
}
`
