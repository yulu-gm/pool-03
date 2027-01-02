// Age the three exposed pipe spools in their own circumferential frame.
// Distances are local metres. The arc seam is on the hidden back of each
// pipe. Use analytic footprint derivatives there and at every quadrant.
export const pipeFinish=/* glsl */`
  if(plant&&p.x>.11&&p.x<25.65&&abs(abs(p.z-.35)-4.56)<.328&&kind.w<.5&&trim.w==.0){
    float row=clamp(round((p.y-.77)/.96),0.,2.);
    float side=sign(p.z-.35);
    vec2 section=vec2(p.y-.77-.96*row,abs(p.z-.35)-4.56);
    float r=length(section);
    float joint=clamp(round((p.x-2.84)/6.223),0.,3.);
    float axial=p.x-(2.84+6.223*joint),gap=abs(axial);
    bool barrel=abs(r-.24)<.0024&&abs(n.x)<.04&&trim.y>2.60;
    bool casting=gap<.105&&r>.236&&r<.324&&max(trim.x,trim.y)>.184;
    if(barrel||casting){
      vec3 T=vec3(0.,-section.y,side*section.x)/r;
      vec2 roll=vec2(p.x,.24*atan(section.x,-section.y))+.37*row+.113*side;
      vec2 ds=vec2(dx.x,dot(dx,T)*.24/r),dt=vec2(dy.x,dot(dy,T)*.24/r);
      float pitch=max(length(ds),length(dt)),fine=1.-smoothstep(.0013,.005,pitch);
      vec2 s=vec2(.024,.079);
      vec3 brush=textureGrad(tNoise,roll*s,ds*s,dt*s).rgb-.5;
      s=vec2(.093,.691);
      vec3 peel=textureGrad(tNoise,roll*s,ds*s,dt*s).rgb-.5;
      s=vec2(.738,.132);
      vec3 drip=textureGrad(tNoise,roll*s,ds*s,dt*s).rgb-.5;
      float top=section.x/r;
      float aged=mod(joint*3.+row+(side<.0?2.:0.),5.)<.5?1.:0.;
      // Brush paint tends to skip the toe of the weld, then iron
      // salts track down each side. Keep the clamped gasket dark.
      float lip=gap-.102+.0028*peel.g+.0021*drip.b;
      float reach=(.012+.019*aged)*(1.12-.59*top+.51*drip.r);
      float edge=1.-smoothstep(.001,max(.002,reach),abs(lip));
      float track=1.-smoothstep(.005,.122,max(.0,lip));
      float scale=smoothstep(.068,.385,.274*brush.g+.79*drip.r+.32*peel.b-.17*top);
      float rust=sat(edge*(.49+.93*scale)+track*scale*(.29+.43*aged));
      float grit=sat(.225+.582*wide+.429*brush.x+.917*oxide+.531*max(top,.0)+.337*rust);
      float weld=1.-smoothstep(.0007,.0048+pitch,abs(lip));
      float chips=smoothstep(.22,.53,.37*drip.b+.67*peel.r+.09*edge)*track;
      color*=1.021+.21*wide+.148*brush.x+.132*peel.g-.219*grit;
      color=mix(color,vec3(.139,.047,.014)*(.61+.92*peel.r),rust*.769);
      color=mix(color,vec3(.286,.238,.195),chips*.777+.108*weld);
      float coat=m==STEEL_ID?.189:.137;
      rough=clamp(coat+.204*grit+.095*brush.g+.089*peel.g+.346*rust,.105,.759);
      gloss=mix(m==STEEL_ID?3.46:2.433,.551,sat(.67*grit+.61*rust));
      microBump=.012+.036*rust;
      float pitchX=.45*sign(axial*lip)*fine*weld;
      float rollOff=.029*peel.r+.027*brush.g;
      if(casting){
        rough+=.092;
        gloss*=.792;
        rollOff+=.096*peel.b;
      }else if(row!=1.){
        // A film survives below the cold feed and the low return.
        // Beads are subpixel at aisle distance, where only the pooled
        // roughness should survive. Their highlights follow the lamps.
        float run=smoothstep(.171,.451,.822*drip.r+.45*drip.g+.18*wide);
        float water=smoothstep(.024,.421,.16-.236*top+.313*wide+.43*brush.r+.29*drip.x+.21*run);
        color*=1.-.132*water*run;
        if(row==2.)water*=.46;
        rough=mix(rough,.101,water*.77);gloss+=.783*water;
        if(fine>.0&&quality>.0&&water>.03){
          vec2 cells=roll*vec2(68.,57.);
          cells.x+=fract(floor(cells.y)*.381966);
          float id=hash(floor(cells));
          vec2 q=(fract(cells)-.5)-.597*(fract(id*vec2(41.6,63.4))-.5);
          q.y*=.883;
          float radius=.029+.138*id*id,dist=length(q);
          float span=max(.016,pitch*44.);
          float ball=(1.-smoothstep(radius-span,radius+span,dist))*fine*water;
          q/=max(radius,span);
          color*=1.-ball*(.081+.226*clamp(q.y,-1.,1.));
          q*=.617*ball;
          pitchX+=q.x;rollOff+=q.y;
          rough=mix(rough,.075,ball);gloss+=1.52*ball;
        }
      }
      n=normalize(n+T*rollOff+vec3(pitchX+.023*drip.z,.0,.0));
      pipeResponse=(1.-.72*rust)*(casting?.81:1.);
    }
  }
`
