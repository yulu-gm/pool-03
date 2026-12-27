// The structure is surveyed in metres. Pours and tie sockets stay on their
// construction grid. Rain, salt and old paint have no reason to share it.
export const concreteFinish = /* glsl */ `
vec2 sampleOrigin(vec2 id){
  return vec2(hash21(id),hash21(id+vec2(21.38,-6.55)));
}
// Interpolate three shifted sections of a seamless scan on a triangular
// lattice. Derivatives stay in the original projection, including at edges.
vec3 varied(sampler2D scan,vec2 p) {
  vec2 grid=mat2(1.,0.,-.57735027,1.15470054)*p*1.65;
  vec2 corner=floor(grid);
  vec2 f=fract(grid);
  float s=step(1.,f.x+f.y);
  f=mix(f,1.-f.yx,s);
  vec3 w=vec3(1.-f.x-f.y,f);
  w=w*w*(3.-2.*w);
  w/=w.x+w.y+w.z;
  vec2 dx=dFdx(p),dy=dFdy(p);
  vec3 a=textureGrad(scan,p+sampleOrigin(corner+s),dx,dy).rgb;
  vec3 b=textureGrad(scan,p+sampleOrigin(corner+vec2(1,0)),dx,dy).rgb;
  vec3 c=textureGrad(scan,p+sampleOrigin(corner+vec2(0,1)),dx,dy).rgb;
  return a*w.x+b*w.y+c*w.z;
}
vec3 garageWall(vec3 concrete,vec2 q,vec2 dd,vec3 n,bool pier){
  float px=max(dd.x,dd.y);
  float seed=dot(P.xz,n.xz);
  vec2 s=q+seed*vec2(.61,-.33);
  vec3 chalk=varied(tField,mat2(.177,.073,-.074,.187)*s);
  vec3 coat=varied(tField,mat2(.617,-.741,.741,.617)*s+.055*chalk.rb);
  vec3 cured=varied(tPaint,mat2(.621,.316,-.316,.621)*s);
  vec3 grit=texture2D(tField,mat2(3.71,-2.26,2.26,3.71)*s+.071*coat.rg).rgb-.5;
  float pits=clamp((.636-cured.g)*3.7,-.26,.72);
  float y=q.y+.0033*grit.g+.006*(coat.r-.5)+.004*chalk.x;
  vec2 form=q/vec2(2.4,1.22);
  vec2 fw=dd/vec2(2.4,1.22);
  float board=hash21(floor(form)+seed);
  float joint=max(seam(form.x,.0016,fw.x),seam(form.y,.0026,fw.y));
  vec2 tie=floor(form*2.+.5);
  float plug=hash21(tie+vec2(.71,seed));
  vec2 d=(form*2.-tie)*vec2(1.2,.61);
  float radius=length(d)+.003*grit.g+.003*coat.g;
  float bore=edge(radius-.015,px)*sat(.021/max(px,.001));
  float plugFill=edge(radius-(.019+.019*plug),px);
  // Leaks emerge at isolated points along the soffit. The narrow runs
  // follow gravity. A second tide rises from the damp cove at floor level.
  vec2 flow=s*vec2(.615,.049);
  flow.x+=.015*(chalk.g-.5)+.009*(coat.r-.5);
  vec3 stream=varied(tField,flow);
  float groove=texture2D(tField,vec2(s.x*3.153+stream.x*.16+s.y*.018,s.y*.129)).x;
  float wet=smoothstep(.461,.926,.63*stream.r+.282*chalk.x+.159*groove+.146*pits);
  float tide=1.-smoothstep(.057,.33+.24*chalk.r,y+.124*coat.r+.061*grit.r);
  float lengthwise=abs(fract(form.x+.5)-.5)*2.4;
  float channel=exp(-34.*abs(lengthwise-.031+.014*coat.x))*(.51+.62*groove);
  float stain=.31*wet+.61*stream.r+.42*groove+.161*pits+.297*channel;
  float tear=smoothstep(.55,.931,stain)*smoothstep(1.224,3.714,y+.76*stream.r-.191*coat.r+.335*chalk.r);
  float drip=exp(-61.*abs(d.x-.029+.012*chalk.g))*.39*step(.35,plug)*
    smoothstep(-.24,-.012,d.y+.079*coat.x)*step(d.y,.0);
  float weep=exp(-abs(d.x+.011*(coat.x-.5))*114.)*step(.73,plug)*
    smoothstep(-.28,-.025,d.y+.061*coat.r)*step(d.y,.0);
  vec3 cement=concrete*(.739+.129*board+.24*chalk.r+.137*coat.r+.143*grit.g-.747*pits);
  cement*=1.-(.081+.152*chalk.x)*joint-.127*plugFill*(.27+plug)-(.284+.35*plug)*bore*(1.-step(.623,plug));
  cement*=1.-vec3(.243,.293,.361)*(tear*(.53+.81*groove)+.76*weep+.125*wet+.16*channel+drip);
  // Most of the original oil paint survives. The substrate breaks
  // through by the wheels, the plugs, and the damp foot of the wall.
  float stripe=edge(abs(y-1.15)-.0224,dd.y);
  float toe=edge(y-.182,dd.y);
  vec3 base=pier?vec3(.591,.373,.048):vec3(.101,.235,.231);
  if(pier){
    float diagonal=seam((q.x*sign(n.x-n.z)+q.y*.72)/.401,.234,(dd.x+dd.y)*2.49);
    base=mix(base,vec3(.018,.021,.023),diagonal*step(y,.722)*step(.217,y));
  }else{
    // Short, mismatched roller repairs. Edges skip across the aggregate.
    float bay=floor((q.x+.371)/1.81);
    vec2 old=sampleOrigin(vec2(seed,bay));
    float mask=abs(fract((q.x+.371)/1.81)-.48)-(.191+.226*old.x);
    float lip=max(mask,abs(y-.597-.209*old.x)-.128-.239*old.y);
    float repair=edge(lip+.029*grit.g+.086*pits+.022*(coat.r-.5),px)*step(.58,old.y);
    base=mix(base,vec3(.097,.197,.184),.78*repair);
  }
  float blush=.36*chalk.r+.297*coat.r+.185*grit.b;
  base=base*(.632+1.012*blush-.539*pits);
  base=mix(base,vec3(.021,.047,.043)*(.699+.745*blush),max(stripe*.873,toe*.923));
  float lineGrime=exp(-34.*abs(y-.188-.027*(coat.x-.5)));
  float alkali=smoothstep(.13,.37,.611*chalk.r+.276*stream.x+.126*coat.g-.74*y);
  float blister=.171*lineGrime+.13*channel+.099*stripe*coat.r+.047*joint;
  float flaw=.31*chalk.x+.298*coat.r+.186*grit.g+.46*pits+.187*wet+.175*tide+.156*plugFill+
             blister+.102*alkali+.082*groove;
  float chip=smoothstep(.675,.745,flaw);
  float salt=smoothstep(.612,.675,flaw)-chip;
  base*=1.-.123*joint-.186*bore-.265*wet*stream.r-.28*tide-.093*channel-.077*lineGrime;
  base+=salt*vec3(.07,.074,.063)+alkali*vec3(.015,.012,.009);
  // Black rubber dragged against the low band. One broad transfer and
  // fragments above and below it, at a different height in each stall.
  float cell=(q.x-.56)/3.52;
  vec2 hit=sampleOrigin(vec2(floor(cell),seed+1.391));
  float dx=3.52*(fract(cell)-.25-.49*hit.x);
  float course=y-.362-.251*hit.y+.041*dx-.065*hit.y*dx+.003*grit.r;
  float smear=max(abs(dx)-.11-.434*hit.y,abs(course)-.008-.015*hit.x);
  float scuff=edge(smear+.019*grit.g+.036*(coat.x-.5)+.086*pits,px);
  scuff+=.54*edge(abs(course+.047)-.004,px)*edge(abs(dx+.096)-.236,px);
  base*=1.-.632*sat(scuff)*smoothstep(.174,.532,hit.y)*(.587+.669*coat.r);
  if(pier){
     vec2 pa=abs(P.xz-vec2(43.68,-12.54)), pb=abs(P.xz-vec2(50.72,-19.62));
     float impact=min(max(pa.x,pa.y),max(pb.x,pb.y));
     float turn=min(abs(min(pa.x,pa.y)-.319),abs(min(pb.x,pb.y)-.362));
     float h=y-.353+.043*turn+.017*(coat.y-.55);
     float grind=max(turn-.228,abs(h)-.026+.031*grit.g);
     float hit=(1.-smoothstep(.398,.467,impact))*smoothstep(.347,.728,.331*grit.r+.462*coat.g+.267*chalk.r+.36*pits+.218);
     float gouge=exp(-7.*turn)*exp(-16.*abs(h))*hit;
     chip=sat(chip+.258*edge(grind,px)*hit+.572*gouge);
     base*=1.-.346*exp(-17.*abs(h+.039))*hit;
     base+=vec3(.121,.081,.047)*exp(-112.*abs(h-.038))*hit*smoothstep(.42,.713,coat.x+.42*grit.g);
  }
  base=mix(base,cement*(.67+.497*coat.r),.727*chip);
  return mix(cement,base,edge(y-1.27,dd.y));
}
`
