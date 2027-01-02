import {roofBank,eastBank,head188} from './collector'
import type {Vector3} from 'three'
const v=(x:Vector3)=>'vec3('+x.toArray().map(q=>q.toFixed(7)).join(',')+')'

// Louver foil is below one pixel over most of a move. Resolve it on the
// emitter, behind the independently mounted glass and steel. Use the same
// angular transform for the solar image and the physical transfer plate.
export const collectorFoil=/* glsl */`
      if(kind.w>1.5){
        bool overhead=p.y>14.;
        vec3 normal=overhead?${v(roofBank.normal)}:${v(eastBank.normal)};
        vec3 ruling=overhead?${v(roofBank.across)}:${v(eastBank.across)};
        sunward=reflect(${v(roofBank.sun)},normal);
        vec3 centre=overhead?vec3(1.75,14.45,-8.387):vec3(26.703,4.501,-7.35);
        if(overhead&&abs(n.y)<.6){
          // The translucent monitor walls see the bright sheet above and
          // the shadowed gutter below. No solar image on the return.
          vec3 at=p-centre;
          vec2 outlet=at.xz-at.y*(sunward.xz/sunward.y);
          float h=${head188}-${roofBank.rise}*dot(outlet,ruling.xz);
          float v=sat((at.y-.0895)/max(.22,h-.0895));
          float bay=abs(n.z)>abs(n.x)?outlet.x/2.162:outlet.y/2.074;
          pane=hash(vec2(floor(bay),sign(n.x+n.z)))-.5;
          // A folded flashing and its old seal at the bottom.
          gasket=1.-smoothstep(.044,.326,at.y-.0895+.023*fogging);
          color*=mix(vec3(.631,.681,.744),vec3(1.223,1.198,1.141),v);
          sunward=vec3(0.,-1.,0.);
        }else{
          // Measure pitch in the plane of the exit pupil, not along
          // the slope of the folded monitor.
          float pitch=overhead?${roofBank.pitch}:${eastBank.pitch};
          vec3 plane=overhead?vec3(0.,1.,0.):vec3(1.,0.,0.);
          vec3 rulingUV=(ruling-plane*dot(sunward,ruling)/dot(plane,sunward))/pitch;
          float k=dot(p-centre,rulingUV);
          float blur=abs(dot(dx,rulingUV))+abs(dot(dy,rulingUV));
          float ripple=cos(6.2831853*k)*(1.-smoothstep(.097,.643,blur));
          // The press seams share a weathering band with the folded
          // carrier. Average the projected width once it is subpixel.
          float width=overhead?18.:22.;
          float frame=abs(fract(k/width+.5)-.5)*width;
          float a=.38+.5*blur;
          float flange=(1.-smoothstep(0.,2.*a,frame))*.38/a;
          flange=mix(flange,.76/width,smoothstep(.14,.47,blur/width));
          float lobes=pow(sat(dot(-V,sunward)),102.);
          float band=grime(vec2(k*.024,overhead?p.z*.38:p.y*.94));
          // Trace the eye back through the polished face. The low
          // aperture sees a grey exterior return below the horizon.
          // On the other side of the ruling it sees the back of a fold.
          // Keep the diffuse part independent of the solar image.
          vec3 outside=reflect(-V,normal);
          float clear=overhead?${roofBank.clear.toFixed(6)}:${eastBank.clear.toFixed(6)};
          float openSky=smoothstep(-.048,.115,outside.y)*smoothstep(-.03,.21,dot(outside,normal));
          float overcast=min(1.13,.745+.79*max(0.,outside.y));
          vec3 exterior=mix(vec3(.196,.217,.241),vec3(.932,.983,1.047)*overcast,openSky);
          color*=mix(vec3(1.),exterior,clear*(1.-.53*lobes));
          up=mix(up,smoothstep(-.06,.8,outside.y),clear);
          pane+=.69*band+.46*ripple;
          color*=mix(vec3(.884,.949,1.04),vec3(1.21,1.035,.776),lobes);
          color*=1.-.69*flange;
          float blink=pow(sat(dot(-V,sunward)),884.);
          color*=1.+.51*blink;
        }
      }
`
