// Codes 63–71 are reserved for the inhabitants. Use coordinates attached
// to each swept strand or each skinned plate rather than a world-space noise
// which would otherwise crawl through the body as it moved.
export const dermis = 63,
  chitin = 64,
  wet = 65,
  cornea = 66,
  horn = 67,
  twill = 68,
  skin = 69,
  rubber = 70,
  ivory = 71
export const organic = /* glsl */ `
 if(m>62.5&&m<71.5){
   vec3 bed=texture2D(tField,tc*vec2(1.,1.7)).rgb;
   vec3 local=texture2D(tField,tc*vec2(3.,5.3)).rgb-.5;
   vec3 grooves=texture2D(tSteel,vec2(tc.x*2.,tc.y*.31+.04*bed.y)).rgb;
   vec3 relief=(local+.46*(bed-.5));
   float edgeLight=pow(1.-sat(dot(n,v)),3.);
   float discolor=smoothstep(.343,.81,bed.x*.52+.39*bed.z+.24*local.x+.16*grooves.y);
   float ridges=sin(6.283185*(tc.x*22.+.472*bed.r+.087*local.b))*(1.-smoothstep(.008,.04,fwidth(tc.x)));
   if(m<63.5){
     c*=.56+.55*bed.r+.39*grooves.r+.14*ridges+.13*local.g;
     c+=vec3(.041,.024,.016)*discolor;
     n=normalize(n+relief*.193);
     shine=.031+.12*discolor+.029*edgeLight;
   }else if(m<65.5){
     float film=smoothstep(.17,.84,bed.y+.21*local.b);
     c*=.662+.492*bed.r+.36*grooves.g+.19*local.g+.054*ridges;
     c=mix(c,c.bgr,.143*discolor);
     c+=vec3(.027,.022,.016)*film*edgeLight;
     n=normalize(n+relief*(m<64.5?.091:.052));
     shine=(m<64.5?.096:.249)+.168*film;
   }else if(m<66.5){
     shine=.713;
   }else if(m<67.5){
     float enamel=smoothstep(.083,.867,tc.y+.24*local.g);
     c*=.58+.24*bed.g+.31*enamel+.04*ridges;
     c=mix(c,c*vec3(.583,.397,.279),.68*discolor);
     n=normalize(n+.053*relief);shine=.127;
   }else if(m<68.5){
     float thread=texture2D(tField,tc*vec2(6.,1.9)).g;
     float seam=sin(47.12*tc.y+2.*sin(25.13*tc.x)+bed.z*.751);
     c*=.635+.201*bed.x+.216*bed.y+.17*local.g+.19*thread+.055*ridges+.029*seam;
     c*=mix(vec3(1.),vec3(.83,.746,.637),smoothstep(.55,.875,bed.g+.071*bed.r+.084*grooves.r)*smoothstep(.2,.66,c.r));
     c+=vec3(.027,.019,.014)*discolor+.026*edgeLight;
     n=normalize(n+.137*relief);shine=.012;
   }else if(m<69.5){
     c*=.75+.32*bed.g+.139*local.x;
     c*=1.-.478*smoothstep(.409,.621,tc.y);
     c=mix(c,c*vec3(.804,.49,.377),.64*discolor);
     n=normalize(n+.088*relief);shine=.049;
   }else if(m>70.5){
     // Spherical coordinates on the cast face. The brow under the visor
     // stays in shadow when the camera lamp skims the cheek.
     vec2 face=vec2(cos(tc.x*6.2832),sin((tc.y-.5)*3.14159));
     float front=smoothstep(.09,.81,sin(tc.x*6.2832));
     vec2 pit=(vec2(abs(face.x),face.y)-vec2(.36,-.103))*vec2(3.64,6.44);
     float socket=exp(-dot(pit,pit))*front;
     float brim=front*smoothstep(-.325,-.123,face.y+.069*face.x+.016*noise2(tc*16.));
     vec2 hollow=vec2(face.x*2.747,(face.y+.525-.044*face.x)*13.77);
     float scar=exp(-dot(hollow,hollow))*front;
     float pore=texture2D(tField,tc*vec2(7.3,5.91)).x;
     float fleck=smoothstep(.39,.756,bed.x*.74+grooves.r*.333+local.z*.12);
     c*=mix(vec3(.895,.894,.916),vec3(1.,.827,.748),fleck)*(.916+.166*pore+.132*local.x);
     c*=1.-.647*brim-.27*socket-.364*scar;
     float jaw=front*(1.-smoothstep(-.9,-.56,face.y));
     c*=1.-jaw*.22*(.42+fleck)+.018*front;
     c*=1.-.18*exp(-67.*pow(abs(face.y+.358),2.))*exp(-79.*pow(abs(face.x-.112),2.))*front;
     c*=.53+.47*smoothstep(-1.,-.735,face.y);
     n=normalize(n+relief*.118);
     shine=.028+.026*fleck;
   }else{
     c*=.87+.126*bed.g+.09*local.b;
     n=normalize(n+.036*relief);shine=.174;
   }
 }else`
export const translucence = /* glsl */ `
 if(m>62.5&&m<71.5){
    beam/=1.+(.079+.294*step(67.5,m))*max(.0,beam.g-.19);
    if(m>70.5){
       beam/=1.+.778*max(0.,beam.g-.128);
       lum+=.127*diffuseAt(P,-n)*vec3(1.,.513,.352);
    }
    if(abs(m-66.)<.25){
       // Eye shine is directional and falls off with the incident beam.
       emit+=vec3(.47,.385,.23)*pow(sat(dot(n,v)),14.)*(.121*lum+.23*beam+.274*diffuseAt(P,vec3(0.,1.,0.)));
    }
    if(abs(m-67.)<.25)lum+=.135*diffuseAt(P,vec3(0.,1.,0.));
    if(abs(m-69.)<.25||abs(m-70.)<.25){
       lum+=.167*diffuseAt(P,-n)*vec3(1.,.56,.38);
    }
 }`
