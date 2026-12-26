// Simulated component video. The image has already gone through the lens,
// exposure, highlight roll-off and tone curve before it gets here. Use the
// two consecutive sensor images, never the postprocessed output, as fields.
export const decodeDV = /* glsl */ `
uniform sampler2D sensor,otherField,tAuto;
uniform vec2 size;
uniform float time,previous,period,mode;
varying vec2 st;
const vec3 k601=vec3(.299,.587,.114);
float Y(vec3 c){return dot(c,k601);}
float dice(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
void main(){
 // Deinterlacing and chroma horizontal registration are visual emulations.
 // 'tape' uses 576 visible lines, 'dv' preserves extra detail on a wide screen.
 float sp=mode-1.;
 vec2 px=1./size;
 float rows=min(size.y,mix(860.,576.,sp));
 vec2 fieldPixel=vec2(size.y/size.x,1.)/rows;
 vec2 unit=vec2(fieldPixel.x*mix(1.,1.065,sp),fieldPixel.y);
 vec2 pixel=st/unit;
 vec2 discrete=(floor(pixel)+.5)*unit;
 float clock=floor(time*29.97);
 float parity=mod(floor(pixel.y),2.);
 vec2 mid=mix(st,discrete,.082+.29*sp);
 vec2 X=vec2(unit.x,0.),Yp=vec2(0.,unit.y);
 vec3 c=texture2D(sensor,mid).rgb;
 vec3 n=texture2D(sensor,mid+Yp*.71).rgb;
 vec3 s=texture2D(sensor,mid-Yp*.71).rgb;
 vec3 w=texture2D(sensor,mid-X*.82).rgb;
 vec3 e=texture2D(sensor,mid+X*.82).rgb;
 vec3 a=texture2D(sensor,mid-X*2.24).rgb;
 vec3 b=texture2D(sensor,mid+X*1.98).rgb;
 vec3 d=texture2D(sensor,mid-X*4.1).rgb;

 // A low-pass luma aperture followed by the edge peaking in consumer cameras.
 float raw=Y(c);
 float luma=mix(raw,Y((n+s)*.302+(w+e)*.198),.168+.312*sp);
 float wide=Y((a+b)*.298+(n+s)*.202);
 float detail=clamp(luma-wide,-.19,.19);
 float gain=smoothstep(.9,3.34,texture2D(tAuto,vec2(.5)).r);
 luma+=detail*(.325+sp*.085-.083*gain)*smoothstep(.0,.023,abs(detail));

 // Chroma is recorded at a lower bandwidth than luma. Keep small saturated
 // features legible by weighting the two central taps, lag Cb a hair more.
 vec3 narrow=c*.225+(n+s)*.086+w*.203+e*.146+a*.124+b*.099+d*.031;
 vec3 spread=mix(narrow,w*.20+a*.23+b*.20+c*.16+d*.13+e*.08,.28+.43*sp);
 vec2 uv=(spread.br-Y(spread))*vec2(.564334,.713267);
 uv.x+=.059*((d.b-Y(d))-(b.b-Y(b)));
 uv*=1.022-.048*gain;

 // Only a little of the preceding field survives motion-adaptive deinterlacing.
 // The time factor also limits ghosting at low refresh rates and around cuts.
 if(previous>.0001){
   vec3 last=texture2D(otherField,mid+Yp*(parity-.5)*.45).rgb;
   float value=Y(last);
   float diff=abs(value-raw);
   // Bright light boxes and freshly uncovered surfaces have no valid
   // history. Reject their previous colour in both luma and chroma, even
   // on a single field, before it can leave a second edge on the ceiling.
   float bright=max(value,max(raw,max(Y(n),Y(s))));
   float conf=(1.-smoothstep(.047,.192,diff))*(1.-smoothstep(.66,.878,bright));
   float age=previous*clamp(.01668/period,.0,1.)*conf;
   vec3 low=min(c,min(min(n,s),min(e,w)))-.016;
   vec3 high=max(c,max(max(n,s),max(e,w)))+.016;
   last=clamp(last,low,high);
   value=Y(last);
   float weave=mix(.022,.184+.135*sp,parity)*age;
   luma=mix(luma,value,weave);
   uv=mix(uv,(last.br-value)*vec2(.564334,.713267),age*(.14+.08*sp));
 }

 // Amplifier noise accumulates in shadows. The chroma and block residuals
 // have a coarser footprint and a lower update rate than the luma readout.
 vec2 p=floor(pixel);
 vec2 cell=floor(p/vec2(3.,2.));
 vec2 shift=vec2(mod(clock,691.),mod(clock,173.));
 float noise=dice(p+shift*vec2(3.28,4.95))+dice(p.yx*.663-shift)-1.;
 float dark=1.-smoothstep(.05,.86,luma);
 float amount=(1.+.34*sp)*(.013+.021*dark+.02*gain);
 float block=dice(floor(p*.125)+floor(shift*.5))-.5;
 float fixedPattern=dice(vec2(p.x,131.1))-.5;
 float readout=dice(vec2(p.y,shift.x))-.5;
 luma+=noise*amount+block*(.005+.006*sp)+(.0039+.004*gain)*(fixedPattern+readout);
 uv+=(vec2(dice(cell+shift),dice(cell.yx-shift.yx))-.5)*amount*.418;
 float precisionY=mix(254.,218.,sp);
 luma=floor(luma*precisionY+.5)/precisionY;
 vec3 rgb=vec3(luma)+vec3(1.402*uv.y,-.344136*uv.x-.714136*uv.y,1.772*uv.x);
 gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
}
`
