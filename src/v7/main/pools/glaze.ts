import {drawdown,waters} from './data'

// Finish the bright six-inch courses and the smaller steps before the
// BRDF is evaluated. All dimensions are in the local P frame. Leave the
// glazing, solar transport, camera, and 04's separate floor treatment alone.
export const poolGlaze=/* glsl */`
    if(basin==1.&&(m==POOLTILE_ID||m==TILE_ID)){
      bool bath03=p.x>14.756&&p.z> -2.88&&p.z<17.31;
      bool bath02=p.x> -5.43&&p.x<14.41&&abs(p.z)<5.65;
      bool column=p.x< -5.8&&p.x> -37.27&&p.z> -17.19&&p.z< -5.82;
      if(bath03&&m==POOLTILE_ID){
        // Mortar sits below the vitreous edge. The grout absorbs more
        // than the glazed face even in direct sun. Conserve its average
        // below the pixel scale instead of widening the joint at range.
        float resolve=1.-smoothstep(.25,.79,max(delta.x,delta.y));
        float clayBody=hash(id.yx+17.79)-.5;
        float bed=.412+.146*wide+.21*(cloud-.5);
        color*=1.-bed*joint;
        color*=1.+resolve*(1.-joint)*(.064*(variation-.5)+clayBody*vec3(.064,.017,-.049));
        rough+=joint*.107+clayBody*.033*resolve;
        gloss*=1.-.65*joint;
      }
      if(abs(n.y)<.22&&m==POOLTILE_ID){
        if(column&&p.y>.047&&p.y<.239){
          // A broken calcareous fringe at a former 109 mm operating
          // level. The strip down to today's 62 mm line is still wet.
          float front=p.y-.109+.009*wide+.0035*fibre;
          float edge=max(.0026,.62*deriv.y);
          float band=1.-smoothstep(.0,.0042+edge,abs(front));
          float film=1.-smoothstep(-.006,.019,front);
          float crust=band*sat(.476+.58*fibre+.871*wide+.41*joint);
          color*=1.-film*vec3(.26,.16,.129);
          color+=vec3(.29,.223,.141)*crust;
          rough+=.228*crust-.149*film;
          gloss*=1.+film*.71;
        }else if(bath02&&p.y<-.081&&p.y> -2.105&&abs(p.z)>3.752){
          // Wet runnels begin beneath actual bypass ports. The old
          // datum remains as a dark line while the wet edge descends
          // with the gate animation, including every partial drawdown.
          float level02=${waters.well.level}-${drawdown}*drain;
          float seen=smoothstep(.0,.061,p.y-level02);
          float slot=min(min(abs(p.x+3.804),abs(p.x-1.337)),min(abs(p.x-6.501),abs(p.x-10.494)));
          float run=grain(q*vec2(.139,.005))+.62*grain(q*vec2(.475,.027));
          float bleed=smoothstep(-.18,.16,run+.45*wide)*(1.-smoothstep(.125,.322,slot+.039*wide));
          float crust=1.-smoothstep(.018,.131,abs(p.y+.212+.036*wide));
          float wet=seen*sat(.167+.32*wide+.11*run+.54*bleed+.32*crust);
          color*=1.-vec3(.193,.237,.291)*wet;
          color*=1.-vec3(.117,.193,.218)*crust*seen*(.56+.8*run);
          rough+=.194*joint*wet-.178*wet;
          gloss*=1.+.347*wet;
        }
      }else if(n.y>.943&&abs(p.y)<.014){
        // Water carried over the coping is most persistent beside
        // sockets and across the first few steps on the dry side.
        float reach=9.;
        if(bath03){
          float ends=min(length((p.xz-vec2(31.78,-.92))*vec2(1.26,.729)),
                         length((p.xz-vec2(28.86,15.31))*vec2(1.26,.729)));
          float stairs=length((p.xz-vec2(18.4,-.52))*vec2(.793,.634));
          reach=min(min(ends,stairs),length((p.xz-vec2(34.94,7.2))*vec2(.736,1.26)));
        }else if(bath02){
          reach=length((p.xz-vec2(11.93,.0))*vec2(.641,.792));
        }else if(p.x< -4.&&p.z< -4.){
          if(p.z<${waters.columns.t}){
            reach=length((p.xz-vec2(-20.,-17.08))*vec2(.923,.547));
            reach=min(reach,length((p.xz-vec2(-23.39,-20.29))*vec2(1.13,.672)));
          }else if(p.x>${waters.columns.r})reach=length((p.xz-vec2(-5.88,-11.52))*vec2(.621,.94));
          else if(p.z>${waters.columns.b})reach=length((p.xz-vec2(-21.56,-5.96))*vec2(.874,.618));
        }
        if(reach<1.65){
          float retention=.319-.423*reach+1.029*wide+.598*(cloud-.51)+.13*fibre;
          float wet=smoothstep(-.074,.158,retention)*(1.-smoothstep(.871,1.65,reach));
          float wick=wet*joint;
          color*=1.-wick*vec3(.273,.226,.187);
          microBump*=1.-.673*wet;
          slope*=1.-.273*wet;
          puddle=max(puddle,wet*(1.-.82*joint));
        }
      }
    }
`

// On tile only a wetted patch carries the narrow reflected image of a
// window. The path starts on the dry side of the overflow grid.
export const poolFilm=/* glsl */`
  if(basin==1.&&clay<.5&&n.y>.938&&abs(p.y)<.014&&puddle>.024&&R.y>.018&&
      (m==TILE_ID||m==POOLTILE_ID)){
    vec3 image=vec3(.0);
    if(p.x>17.143&&p.x<35.48&&p.z> -2.88&&p.z<17.024&&R.z>.0){
      image=southWindow(p,R,rough,NoV);
    }else if(quality>.4&&p.x>10.861&&p.x<14.432&&abs(p.z)<2.17){
      image=vec3(.684,.762,.834)*lightRail(p,R,rough*rough+.024,2);
    }else if(quality>.4&&p.x< -13.&&p.z< -17.49&&p.z> -20.78){
      image=vec3(.684,.762,.834)*lightRail(p,R,rough*rough+.014,8);
    }
    shine+=image*(.025+.678*pow(1.-NoV,5.))*puddle*branch[8];
  }
`
