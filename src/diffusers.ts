// The bake integrates the total flux of a luminaire. Viewed from the
// room, its radiance varies across the lens, with dark electrode ends,
// a folded metal retainer and the tiny diamonds of the prismatic plastic.
export const diffusers = /* glsl */ `
float lampGrid(vec2 cell,float halfWidth){
 vec2 d=abs(fract(cell+.5)-.5);
 vec2 px=max(fwidth(cell),vec2(.00002));
 vec2 bands=(1.-smoothstep(vec2(halfWidth)-.5*px,vec2(halfWidth)+.5*px,d))*min(vec2(1.),2.*halfWidth/px);
 return max(bands.x,bands.y);
}
vec3 troffer(vec2 uv,vec2 metres,vec3 source,float cosV){
 vec2 rim=min(uv,1.-uv);
 vec2 dx=max(fwidth(uv),vec2(.0001));
 float retainer=min(rim.x*2.,rim.y);
 float frame=smoothstep(.009,.018+min(.023,dx.y*.5),retainer);
 float spring=smoothstep(.024,.046,retainer);
 float warm=clamp(1.-source.b/max(.01,source.g),.0,.8);
 float end=smoothstep(.007,.113,rim.x);
 vec2 t=metres*65.;
 float honey=lampGrid(vec2(t.x+t.y,t.y-t.x),.065)*(1.-smoothstep(.17,.82,fwidth(t).x+fwidth(t).y));
 float lamp=abs(uv.y-.5);
 float tube=exp(-sq((lamp-.207)*9.71));
 float power=smoothstep(1.7,6.1,source.g);
 float weak=mix(.121,1.,power);
 float lit=tube*(uv.y>.5?.963:weak);
 float heat=smoothstep(.004,.133,mix(1.-uv.x,uv.x,step(.5,uv.y)))*smoothstep(.037,.22,rim.y);
 float rib=.94+.081*texture2D(tField,metres*.772).r-.284*honey;
 float lampAge=.56+.44*heat;
 vec3 yellow=vec3(.938,1.,1.117)-warm*vec3(.0,.029,.131)*(1.-heat);
 float bloom=mix(.65,1.,smoothstep(.0,.481,cosV));
 // Broad scatter between the two hot cores on a yellowed lens.
 float scatter=exp(-sq((lamp-.205)*4.35))*mix(.23,1.,power);
 float glass=(.062+.394*lit+.027*power+.051*scatter)*rib*bloom*mix(1.,.484,smoothstep(8.9,17.9,source.g))*(.492+.508*end)*lampAge;
 vec3 body=source*yellow*glass*(.52+.48*spring);
 float rimL=.054+.059*smoothstep(.002,.006,retainer);
 return mix(vec3(.85,.857,.831)*rimL,body,frame);
}
// A cast glass block has a pressed rim and a hollow centre. Glass groups
// share a daylight colour, but their die, thickness and mineral deposits vary.
vec3 castGlass(vec2 uv,vec2 cells,vec3 power,vec2 v,float roof){
 vec2 g=uv*cells,band=fwidth(g);
 vec2 t=fract(g)-.5;
 vec2 edge=.5-abs(t);
 float border=min(edge.x,edge.y);
 float e=hash21(floor(g)+3.28);
 float near=1.-smoothstep(.091,.48,max(band.x,band.y));
 vec3 diffusion=texture2D(tField,g*.251+e*.241).rgb;
 vec2 wav=t+.063*diffusion.gr;
 float crease=length(wav*vec2(.784,1.162));
 float caust=sin(31.*crease+v.x*3.+diffusion.g*5.21)*cos(wav.y*32.+3.*v.y);
 float bubbles=texture2D(tField,g*1.342).g;
 float r=smoothstep(.012,.089,border);
 float flange=(1.-r)*(.424+.376*e+.26*diffusion.x);
 float pin=exp(-sq((border-.072)*38.));
 float dirt=(1.-smoothstep(.0,.24,edge.y))*.11*smoothstep(.385,.651,bubbles);
 float seam=lampGrid(g,.019);
 float intensity=.715+.191*e+.18*(diffusion.g-.5)+.048*(bubbles-.31)+.064*caust*near;
 intensity*=mix(1.,1.-flange-dirt+.235*pin,near);
 float falloff=smoothstep(.0,.056,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 vec3 color=power*vec3(.844+.103*e,.944,.979-e*.039)*max(.071,intensity)*(.443+.56*falloff);
 return mix(color,vec3(.079,.091,.086),seam*mix(.934,.292,roof));
}
`
