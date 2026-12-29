// Coordinates and derivatives are computed before wrapping. Sampling the
// neighbouring 32-texel margin makes the edge of a roll invisible even
// at oblique angles. At distance converge to the mean of a single tile.
export const finishes = /* glsl */ `
uniform sampler2D tCraft;
vec3 finishTile(vec2 p,vec2 quadrant){
  vec2 centre=(quadrant+.5)*.5;
  vec2 dx=dFdx(p)*.475,dy=dFdy(p)*.475;
  float span=max(length(dx),length(dy));
  float far=smoothstep(.025,.17,span);
  vec2 uv=centre+(fract(p)-.5)*.475*(1.-far*.836);
  return textureGrad(tCraft,uv,dx,dy).rgb;
}
// Pressed brass has linear tool marks and a colder cast below the
// clear coat. Light oxide collects in pits and along the cut edge.
vec3 sheetStock(vec2 p){
 vec3 pit=texture2D(tField,p*4.142).rgb;
 float mill=texture2D(tField,p*vec2(.578,16.295)+.048*pit.rg).g;
 float cloud=texture2D(tField,p*.83).r;
 float bloom=smoothstep(.548,.752,.34*pit.r+.319*mill+.412*cloud);
 vec3 metal=vec3(.214+.22*(mill-.5)+.107*(pit.g-.5)+.193*(cloud-.5));
 return metal+vec3(.171,.031,-.064)*bloom;
}
vec3 walnut(vec2 grain,float id,vec3 base,out vec2 textureSlope){
  // Rip alternating boards from either side of one flitch. The growth
  // rings are continuous between pores, including on the edge moulding.
  vec2 offset=vec2(id*.833,id*3.425);
  vec2 uv=grain*vec2(.383,.923)+offset;
  vec3 wood=finishTile(uv,vec2(1.,0.));
  float pores=texture2D(tField,vec2(4.36,61.79)*grain+offset).r-.5;
  float grainLine=texture2D(tField,vec2(.893,10.08)*grain-offset).g-.5;
  float ray=wood.r-.501;
  float capillary=wood.b-wood.g;
  textureSlope=vec2(.009*pores,.127*ray+.157*capillary+.054*pores);
  float variation=1.+.256*(id-.5);
  vec3 growth=exp2(vec3(1.773,2.253,2.736)*(ray+.25*grainLine+.212*pores));
  return base*growth*variation;
}
float distribution(vec3 incident,vec3 n,vec3 v,float rough,float radius){
  // Normalised GGX with a finite source radius for the frosted diffuser.
  vec3 h=normalize(v+incident);
  float nv=max(.03,dot(n,v)),nl=max(.0,dot(n,incident));
  float nh=max(.0,dot(n,h));
  float a=rough*rough+radius*.44;
  float r=a*a;
  float d=1.+(r-1.)*nh*nh;
  float visibility=.5/max(.02,nl*sqrt(nv*nv*(1.-r)+r)+nv*sqrt(nl*nl*(1.-r)+r));
  return nl*r*visibility/(d*d);
}
vec3 specLamp(vec3 delta,vec3 n,vec3 v,float rough,float radius,vec3 watts){
  float r2=max(.024,dot(delta,delta));
  vec3 L=delta*inversesqrt(r2);
  float solid=radius*inversesqrt(r2);
  return watts*distribution(L,n,v,rough,solid)/r2;
}
vec3 hallwaySpec(vec3 p, vec3 n, vec3 v,float rough){
  bool front=p.z<35.;
  vec3 ray=reflect(-v,n);
  vec3 sum=vec3(.0);
  float first=clamp(floor((p.x-11.78)/4.54),.0,7.);
  for(int k=0;k<2;k++){
    float index=first+float(k);
    vec3 d=nearestDome(11.78+index*4.54,front);
    vec3 arm=vec3(d.x,2.921,d.y)-p;
    float cutoff=1.-smoothstep(3.941,4.51,abs(arm.x));
    sum+=cutoff*d.z*vec3(.839,.726,.553)*specLamp(arm,n,v,rough,.294,vec3(.114+.886*sat(normalize(arm).y)));
  }
  for(int j=0;j<2;j++){
    if(!front&&j==1)break;
    float s=j==0?1.:-1.;
    float i=clamp(floor(.5+(p.x-11.7-s*1.13)/7.36),.0,4.);
    if(i==2.||(front?(s>.0&&i==4.):i==1.))continue;
    vec3 wall=vec3(11.7+s*1.13+7.36*i,2.001,front?(j==0?26.591:29.352):41.289)-p;
    // At low angles the lamp is seen through woven cotton. The open
    // lower rim only exposes the frosted bulb to high-angle rays.
    float slope=normalize(wall).y;
    float transmission=.249+.186*smoothstep(.489,.913,abs(slope));
    float mask=1.-smoothstep(2.441,3.64,abs(wall.x));
    sum+=mask*transmission*specLamp(wall,n,v,rough,.126,vec3(.134,.095,.054));
  }
  // Reflection of the courtyard door. Integrate over the solid angle
  // of the opening, with a widening lobe on old lacquer.
  float toCourt=(front?29.621:41.019)-p.z;
  float run=toCourt/(abs(ray.z)<.00001?.00001:ray.z);
  if(run>.0&&run<13.){
    vec2 spot=p.xy+run*ray.xy-vec2(front?15.38:19.06,1.227);
    float spread=rough*rough*run;
    // At glancing incidence the near and far edges subtend almost
    // the same angle. Integrate their difference instead of letting
    // a sub-pixel sliver flash at full strength on a mitred bead.
    vec2 size=vec2(.823,1.21);
    vec2 lens=(spread+.016)/max(vec2(.001),sqrt(max(vec2(.0),1.-ray.xy*ray.xy)));
    vec2 a=smoothstep(-lens,lens,size-spot);
    vec2 b=smoothstep(-lens,lens,-size-spot);
    vec2 weight=a-b;
    float facing=abs(ray.z)/max(.001,abs(ray.z)+.728*rough*rough);
    sum+=vec3(.292,.389,.506)*facing*weight.x*weight.y/(1.+spread*spread)*smoothstep(.18,.74,run)*(1.-smoothstep(9.,12.9,run));
  }
  return sum/(1.+sum*.124);
}
`
export const paperAndPanels = /* glsl */ `
   // The paper meets a real cap at 986 mm. Chamfered stiles and beads
   // project in front of the recessed vertical-grain panels.
   if(P.y<.972){
     vec2 cut=vec2(P.y,q.x);
     vec2 slope;
     float stock=hash21(floor(vec2(q.x*.641,dot(P,n)*2.)));
     a=walnut(cut,stock,vec3(.094,.049,.031),slope);
     float wipe=exp(-73.*abs(P.y-.653+.082*medium.x))*(.35+.65*dust.g);
     float chip=step(.64,grain.r+.23*medium.x)*wipe;
     a*=.912+.133*medium.g-.306*foot;
     a+=vec3(.046,.033,.022)*chip;
     if(inPassage(P)){
        vec3 N=normalize(n+vec3(slope.y,slope.x,slope.y));
        spec=hallwaySpec(P,N,view,.336+.041*grain.g)*(.029+.242*fresnel);
     }
   }else{
     vec2 roll=vec2(q.x+.364*dot(P,n),P.y)/1.04;
     vec2 pair=floor(vec2(2.*roll.x,dot(P,n)));
     float batch=hash21(pair);
     roll.y+=.009*batch;
     float grime=texture2D(tField,q*vec2(.852,.216)).r;
     vec3 silk=finishTile(roll,vec2(0.,1.));
     float seamX=fract(roll.x*2.+.5)-.5;
     float joint=edge(abs(seamX)-.0026,dd.x/.52)*min(1.,.004/(.0005+dd.x));
     float lane=.79+.21*smoothstep(.01,.322,P.y-.984);
     float nicotine=exp(-4.1*max(.0,3.062-P.y))*(.09+.081*dust.g);
     float glue=exp(-98.*abs(seamX))*smoothstep(.29,.78,.57*grime+.48*medium.g);
     float mildew=smoothstep(.573,.791,.549*dust.g+.21*medium.g+.249*grime+.098*grain.r);
     float nap=(grain.g-.5)*.074+(medium.g-.476)*.103;
     a=silk*silk*vec3(.895,.999,1.146);
     a*=(.951+.058*batch+nap-.227*joint-.193*glue)*lane;
     a*=1.-vec3(.633,.871,1.137)*(nicotine+.179*mildew);
     a+=.043*pow(1.-sat(dot(n,view)),3.)*a;
   }
`
export const runner = /* glsl */ `
   // The border is woven into the goods. Tension pulls it off the
   // centre line by millimetres, permanently around the two entrances.
   float z=P.z-(P.z<35.?27.97:42.67);
   float direction=sign(z);
   float path=abs(z)+.0036*(dust.g-.5)+.0027*sin(P.x*1.63);
   vec2 loom=vec2(P.x-9.71,path)/1.344;
   float wear=smoothstep(.13,.83,abs(z-.068*sin(P.x*.63)-.126*(medium.g-.5)));
   float lane=exp(-33.*sq(path-.34+.068*dust.g+.036*grain.g));
   float turn=length(vec2(P.x-(P.z<35.?15.38:19.06)-.12*medium.r,path-.873));
   float shoe=(1.-smoothstep(.31,1.078,turn));
   float nap=texture2D(tField,vec2(.427,6.276)*q).r;
   float row=texture2D(tField,vec2(17.31,41.19)*q).r-.5;
   vec3 dye=finishTile(loom,vec2(0.));
   float contact=smoothstep(1.336,1.347,path);
   vec3 border=vec3(.234,.142,.131)*(.693+.474*medium.r+.153*grain.b);
   dye=mix(dye,border,contact);
   dye+=vec3(.184,.134,.089)*edge(abs(path-1.396)-.004,dd.y);
   float fade=(1.-wear)*(.183+.143*lane)+.192*shoe;
   float warp=1.+.18*(nap-.5)+.332*row+.18*(medium.g-.5)+.21*(dust.g-.5);
   float tide=smoothstep(.537,.722,.187*grain.g+.41*medium.r+.466*dust.x);
   a=pow(dye,vec3(2.17))*vec3(.937,1.129,1.088);
   a=mix(a,vec3(dot(a,vec3(.32,.47,.21))),.087+fade);
   a*=warp*(1.-.146*tide-.223*smoothstep(1.429,1.65,path));
   float glint=.71+.28*sin(P.x*4.62+direction*2.)+.038*cos(P.x*17.5+.234*grain.b);
   a+=(.008+.024*fresnel)*vec3(1.,.813,.638)*glint*max(.0,warp-.287);
   a+=vec3(.014,.012,.009)*fade;
`
