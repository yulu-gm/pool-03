// Each leaf carries its own finish, in metres in the door plane. The paint
// on locker 17 travels with the hinge, even during a recorded close-up.
// 90..92: rectifiers. 94: disconnect. 100..123: PBX. 130..137: bath lockers.
export const leafFinish = { rectifier: 90, cutout: 94, exchange: 100, locker: 130 } as const

export const enamelAge = /* glsl */ `
 if(cabinet){
   float id=floor(m+.5);
   bool bath=id>=130.;
   bool pbx=id>=100.&&!bath;
   bool fuse=id==94.;
   bool supply=id<=92.;
   vec2 size=bath?vec2(.424,1.766):pbx?vec2(.713,1.971):supply?vec2(.824,1.727):vec2(.575,.687);
   vec2 d=(tc-.5)*size;
   float seed=hash21(vec2(3.013,id));
   float traffic=hash21(vec2(id,23.7));
   float weather=hash21(vec2(8.148,id));
   vec2 s=d+vec2(seed,weather)*2.72;
   vec3 sheetScan=texture2D(tSteel,mat2(1.041,.667,-.667,1.041)*s).rgb;
   vec3 orange=texture2D(tField,mat2(4.748,-2.342,2.342,4.748)*s+.048*sheetScan.gb).rgb;
   vec3 speck=texture2D(tField,mat2(10.827,4.481,-4.481,10.827)*s+.036*orange.rb).rgb;
   vec3 pores=texture2D(tPaint,s*2.043+.024*sheetScan.rg).rgb;
   float pit=clamp((.64-pores.g)*3.84,-.3,.91);
   vec3 drift=texture2D(tField,vec2(1.574,.343)*s+.047*sheetScan.rg).rgb;
   vec3 flow=texture2D(tField,vec2(5.327,.291)*s+.014*vec2(drift.x,orange.g)).rgb;
   float trickle=texture2D(tField,vec2(19.073,.574)*s+.041*drift.rb).r;
   float patchy=.47*drift.r+.36*orange.x+.17*speck.g;
   float chalk=.35*flow.x+.31*drift.r+.216*orange.r+.124*trickle;
   float aa=clamp(max(fwidth(d.x),fwidth(d.y)),.00014,.02);
   vec2 limits=size*.5-abs(d);
   float bottom=d.y+size.y*.5;
   float gap=min(limits.x,limits.y);
   float fold=1.-smoothstep(.0,.018,gap);
   float toe=1.-smoothstep(-.035,.175+.13*weather,bottom+.046*(drift.r-.5));
   float salt=1.-smoothstep(.007,.086+.044*drift.r,bottom+.049*(orange.x-.5)+.055*(drift.x-.5));
   vec2 handle=bath?vec2(.148,-.032):pbx?vec2(.279,-.029):supply?vec2(.324,-.141):vec2(.0,-.147);
   vec2 grip=d-handle;
   vec2 act=grip+vec2(.018,.015);
   // Greasy crescent on the latch side. A thumb polishes the inner arc.
   float reach=length(act*vec2(1.,.63))+.021*(orange.g-.5)+.039*(drift.x-.5);
   float palm=(1.-smoothstep(.046,.118+.043*traffic,reach))*(.55+.45*traffic);
   float ring=exp(-29.*abs(reach-.081))*(.24+.79*flow.r)*smoothstep(.17,.76,orange.x);
   float clean=(1.-smoothstep(.029,.074,reach))*traffic;
   // Wicking at both corners of the punched slot. Dust below the grille
   // follows the louvers, then separates into streaks down the enamel.
   float slot=bath?.68:pbx?.566:supply?.714:.193;
   float xSlot=bath?.127:pbx?.245:supply?.306:.223;
   float sx=abs(d.x)-xSlot;
   float lipX=abs(sx+.009*(drift.r-.5));
   float down=slot-d.y;
   float blower=(1.-smoothstep(-.01,.048,sx))*smoothstep(-.018,.023,down);
   float air=blower*exp(-down*5.7)*(.49+.42*weather);
   float drip=exp(-104.*lipX)*smoothstep(-.018,.008,down)*
               (1.-smoothstep(.057,.248+.241*weather,down+.036*(trickle-.5)));
   if(fuse){air=0.;drip=0.;}
   float ledge=(1.-smoothstep(.032,.113,size.y*.5-d.y))*(.22+.68*weather);
   float soils=.142*ledge+.477*air*(.31+.723*flow.r+.4*trickle)+.341*drip*(.417+.92*orange.r)
              +.28*toe*(.53+.72*drift.x)+.187*ring+.421*palm*(.381+.61*flow.r+.39*speck.x)-.189*clean;
   vec3 tint=vec3(.768,.912,1.);
   c*=vec3(1.)-tint*min(.746,soils);
   c*=.768+.382*sheetScan.g+.147*orange.g+.173*(drift.r-.3)+.231*(flow.g-.45)-.314*pit;
   // Remnant of an old service ticket. Some leaves only have a cleaner,
   // slightly greener square where its paper once screened the sunlight.
   vec2 sticker=d-vec2((.5-seed)*size.x*.486,(bath?.208:.091)+.168*weather);
   sticker=mat2(1.,.17*(seed-.5),.17*(.5-seed),1.)*sticker;
   vec2 stickerSize=vec2(.037+.061*seed,.021+.026*traffic);
   vec2 exterior=abs(sticker)-stickerSize;
   float contour=max(exterior.x,exterior.y)+.0027*(speck.x-.5);
   float hasTape=step(.454,traffic)*step(.26,weather)*(.64+.34*seed);
   float adhesive=(1.-smoothstep(-aa,aa,contour))*hasTape;
   float paper=adhesive*smoothstep(.521,.65,patchy+.18*sticker.x/stickerSize.x+.38*pit);
   float ghost=exp(-117.*abs(contour))*hasTape*(.58+.53*orange.g);
   if(pbx||bath){
     c*=1.+.21*adhesive-.284*ghost;
     c=mix(c,vec3(.462,.387,.211)*(.47+.73*flow.x),.714*paper);
   }
   float oxide=.398*chalk+.221*orange.r+.136*speck.x+.27*pit+.319*max(.0,sheetScan.r-sheetScan.b);
   // Blisters grow in clusters where the folds and hinge screws trap moisture.
   float hingeY=abs(abs(d.y)-(bath?.697:pbx?.66:supply?.686:.216));
   vec2 hinge=vec2(d.x+.5*size.x-.026+.004*(flow.x-.5),hingeY);
   float hingeBleed=exp(-69.*abs(hinge.x))*exp(-12.*hinge.y)*1.194;
   float wetEdge=exp(-33.*max(.0,gap))*(.55+.63*weather);
   float leak=smoothstep(.278,.649,.45*drift.r+.46*flow.r+.21*weather);
   float dampSpot=.327+.817*leak;
   float pressure=(.188*wetEdge+.056*fold+.092*toe+.082*salt)*dampSpot
                 +.164*drip+.138*hingeBleed+.138*palm+.071*air+.042*(bath?1.:weather)+.045*(traffic-.5);
   if(pbx||supply){
     // One or two small pockets keep water after the enamel has dried.
     // The rest of the fold is only dulled, leaving sound paint between.
     float origin=pbx&&id==110.?.147:(seed-.5)*size.x*.812;
     float offset=d.x+.021*(orange.r-.5);
     float basin=exp(-sq((offset-origin)/(.049+.097*weather)));
     basin+=.792*exp(-sq((offset+.692*origin+.149)/(.027+.058*seed)))*smoothstep(.31,.739,traffic);
     float shelter=1.-smoothstep(.018,.094,bottom);
     pressure+=shelter*(.045*sat(basin)-.217*(1.-sat(basin))-.038*(1.-traffic));
     pressure+=.046*hingeBleed*smoothstep(.281,.736,drift.g);
   }
   float corrosion=oxide+pressure;
   float bleed=smoothstep(.543,.791,corrosion)*(.554+.496*chalk);
   float rust=smoothstep(.66,.715,corrosion);
   float primer=smoothstep(.619,.663,corrosion)-rust;
   float pitCore=smoothstep(.736,.847,corrosion);
   if(supply&&id==91.)bleed+=.27*toe;
   c=mix(c,vec3(.183,.068,.023)*(.748+.624*patchy),sat(.666*bleed));
   c=mix(c,vec3(.283,.223,.134),(pbx?.206:.376)*primer);
   c=mix(c,mix(vec3(.16,.052,.018),vec3(.042,.016,.009),pitCore)*(.568+.913*speck.g),.88*rust);
   // Narrow, discontinuous cart and shoe scrapes pass across the paint.
   float dist=d.x+(.5-seed)*.327;
   float level=bottom-(.118+.337*traffic)+dist*(.139*weather-.047)+.006*(speck.g-.5);
   float lengthX=abs(dist)-(.035+.167*seed);
   float mark=max(lengthX,abs(level)-.002-.012*weather);
   float streak=(1.-smoothstep(-aa,aa,mark+.027*(orange.r-.5)+.012*pit))*step(.28,seed);
   streak+=.62*(1.-smoothstep(-aa,aa,max(lengthX+.035,abs(level-.018)-.002)))*step(.57,seed);
   float key=length((grip-vec2(.0,.054))*vec2(.806,1.));
   float score=exp(-227.*abs(key-.084+.012*(speck.g-.5)))*step(.59,traffic)*sat(.0035/aa)*
      smoothstep(.026,.059,-grip.x)*smoothstep(.21,.657,orange.x)*smoothstep(.012,.042,grip.y);
   float scratch=sat(streak*.795+score*.83)*(.471+.55*speck.x);
   c=mix(c,vec3(.051,.042,.029)*(.567+.81*patchy),.876*scratch);
   c*=1.-.23*fold;
   n=normalize(n+.044*(sheetScan-.26)+(.038+.185*rust+.159*scratch)*(speck-.5)+.061*(orange-.5));
   shine=clamp(.423+.361*clean+.121*fold+.159*palm-.231*air-.32*rust-.138*toe+.086*(drift.g-.5),.066,.878);
 }else `
