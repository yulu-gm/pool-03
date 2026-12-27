import { rackRows } from './levels'

// These marks belong to the building. Coordinates are in metres on the
// slab and do not restart at mesh, light chart or texture boundaries.
export const wearFunctions = /* glsl */ `
float wornArc(vec2 offset, float r, float width, vec2 normal, float limit, float aa){
   float d=abs(length(offset)-r);
   float last=dot(offset,normal)-limit;
   return edge(d-width,aa)*smoothstep(-.044,.049,last)*sat(1.6*width/aa);
}
float rectBorder(vec2 d,vec2 bounds){
   vec2 side=abs(d)-bounds;
   return length(max(vec2(.0),side))+min(.0,max(side.x,side.y));
}
// An interrupted edge of dried mop water and loose scale at a metal base.
// A little water is pulled down the joints and stays after the centre dries.
float plinth(inout vec3 a,vec2 d,vec2 size,float grout,float aa,vec3 sand,vec3 oil,float pit){
   float toe=rectBorder(d,size);
   float corner=length(abs(d)-size);
   float pocket=1.-smoothstep(.045,.302,corner);
   float broken=.53*sand.r+.25*oil.b+.22*sand.b;
   float trail=.036+.072*oil.r+.062*(sand.g-.48)+.081*pocket+
               .051*pit+.052*grout;
   float tide=toe-trail;
   float line=edge(abs(tide)-.004,aa+.004)*smoothstep(.33,.586,broken);
   float dirt=edge(tide,.023+.051*oil.g)*sat(.37+pit+.71*broken);
   float iron=smoothstep(.553,.66,broken+.183*pocket+.273*pit-.731*max(.0,toe));
   float scale=sat(dirt*iron+.27*line);
   a*=1.-.34*dirt-.27*line-.24*exp(-24.*abs(toe))-.12*pocket;
   a=mix(a,vec3(.157,.059,.017)*(.51+.936*oil.g),.67*scale);
   a+=.059*edge(abs(tide-.014)-.003,aa+.003)*smoothstep(.47,.71,broken)*sat(.013/aa);
   return sat(scale+dirt);
}
`

const nearestFrame = rackRows
  .map((x) => 'abs(P.x-' + x.toFixed(3) + ')')
  .reduce((l, r) => 'min(' + l + ',' + r + ')')
export const vinylWear = /* glsl */ `
    // Burnishing is uneven. At a loose seam the adhesive picks up grit,
    // then a thin lip is pulled back to expose the brown backing.
    float aa=max(px,.0001);
    vec3 grit=texture2D(tField,P.xz*5.167+.071*grain.rb).rgb;
    vec3 veil=varied(tField,mat2(.849,.593,-.593,.849)*P.xz+.053*medium.rb);
    float fold=min(ends.x,ends.y);
    float chipBed=smoothstep(.485,.69,.46*veil.r+.231*grain.g+.226*grit.g+.175*medium.b);
    chipBed*=.38+.62*smoothstep(.358,.677,.68*veil.g+.32*dust.b);
    float loss=edge(fold-.014*chipBed,aa+.002)*chipBed;
    a*=1.-.57*loss-.174*exp(-27.*fold)*sat(.19+.267*grain.g+.724*chipBed);
    a+=.048*edge(abs(fold-.017*chipBed)-.002,aa)*chipBed*sat(.006/aa);
    float matte=0.;
    float grip=0.;
    float lane=0.;
    float ground=.51*grain.x+.27*medium.r+.22*grit.b;
    if(!high){
       if(P.z>8.68&&P.z<16.15){
          vec2 delta=vec2(${nearestFrame},abs(abs(P.z-12.48)-1.74));
          matte=plinth(a,delta,vec2(.357,1.135),border,aa,grit,grain,rot);
          float aisle=abs(P.z-12.467+.127*(dust.r-.5));
          lane=1.-smoothstep(.126,.591,aisle+.146*(grain.b-.52));
          grip+=wornArc(P.xz-vec2(40.622,11.936),.461,.014,vec2(.714,.70),.399,aa);
          grip+=.82*wornArc(P.xz-vec2(49.496,11.787),.709,.015,vec2(.32,.951),.58,aa);
          // A ribbed rubber heel pivots on the wax. Keep the curved ends
          // and the two parallel lines on the outside of the turn.
          vec2 scuff=P.xz-vec2(44.516,12.217);
          grip+=wornArc(scuff,.246,.029,vec2(-.38,.925),.196,aa);
          grip+=.88*wornArc(scuff,.286,.006,vec2(-.37,.928),.252,aa);
       }else if(P.z<8.68){
          float stripe=abs(P.x-50.537+.051*(P.z-2.13));
          float track=edge(abs(stripe-.244)-.018,aa)*edge(abs(P.z-2.31)-.916,.29);
          grip=.56*track+wornArc(P.xz-vec2(49.737,3.788),.84,.014,vec2(.951,-.31),.693,aa);
          grip+=wornArc(P.xz-vec2(49.888,3.713),.729,.009,vec2(.995,-.1),.68,aa);
          float door=abs(P.z-2.06);
          float oxidised=exp(-door*3.2)*smoothstep(.38,1.28,stripe);
          a*=1.-vec3(.219,.312,.414)*oxidised*(.69+.743*grain.r);
          lane=1.-smoothstep(.187,1.131,stripe+.21*(medium.r-.51));
          matte=plinth(a,P.xz-vec2(52.99,.175),vec2(.235,1.342),border,aa,grit,grain,rot);
       }else{
          vec2 chair=P.xz-vec2(44.057,20.765);
          float rub=length(chair*vec2(.892,1.));
          matte=edge(rub-.67,.22);
          lane=matte*.8;
          grip=wornArc(chair,.399,.014,vec2(.831,-.561),.208,aa)
             +.66*wornArc(chair+.012,.451,.019,vec2(-.64,-.77),.171,aa)
             +.743*wornArc(chair+vec2(.17,.247),.381,.017,vec2(.497,-.868),.143,aa);
       }
    }else{
       vec2 foot=P.xz-vec2(26.814,26.979);
       float track=abs(abs(foot.x)-.589);
       grip=.87*edge(track-.018,aa)*edge(abs(foot.y-.286)-.435,.126);
       grip+=wornArc(foot-vec2(-1.317,.251),.729,.019,vec2(.907,.422),.604,aa);
       grip+=wornArc(foot-vec2(-1.317,.251),1.903,.016,vec2(.945,.326),1.799,aa);
       lane=1.-smoothstep(.268,.984,abs(P.z-28.033+.221*(dust.b-.5)));
       matte=plinth(a,P.xz-vec2(23.545,26.67),vec2(.116,.36),border,aa,grit,grain,rot);
    }
    // Sporadic shoe transfers tend to build at changes of direction.
    // Each cell is much larger than a sole, with a different bearing.
    vec2 station=P.xz/1.07+vec2(.339,.867);
    vec2 pick=sampleOrigin(floor(station));
    vec2 heel=(fract(station)-.5)*1.07+.58*(pick-.5)+vec2(.06,-.159);
    float across=dot(heel,normalize(vec2(.735-pick.x,.421-pick.y)+.0001));
    float along=sqrt(max(.0,dot(heel,heel)-across*across));
    float rub=max(abs(across-6.*along*along)-.021-.014*pick.x,along-.046-.035*pick.y);
    float scuff=edge(rub+.015*(grit.b-.5),aa)*step(.544,pick.x)*(.34+.66*lane);
    grip=sat(grip+.75*scuff)*smoothstep(.314,.675,.674*ground+.326*veil.g+.058*rot);
    float wear=lane*(.54+.51*medium.x+.39*grit.r);
    a*=1.-.557*grip-.111*wear+.047*wear*grit.g;
    // Mop trails pull a dirty film into protected edges. Wax is pale
    // and cloudy around the turn, little remains on the walking line.
    float bloom=smoothstep(.476,.713,.54*veil.x+.18*grit.g+.14*grain.x+.19*dust.b+.071*rot);
    a*=1.-vec3(.138,.165,.207)*bloom*(1.21+.27*matte-.241*lane);
    a+=vec3(.061,.052,.048)*smoothstep(.543,.721,.43*veil.b+.312*grain.b+.261*medium.g)*(.83+.32*wear);
    haze=sat(haze+.097*wear-.627*grip-.43*matte-.604*loss);
`

export const stairWear = /* glsl */ `
    float banister=abs(P.x-33.912+.112*sin(P.z*1.62));
    float lane=1.-smoothstep(.196,.864,banister+.149*(medium.r-.5));
    float sanding=smoothstep(.41,.744,.49*grain.g+.25*medium.x+.16*chipped.g+.487*rot+.189*lane);
    float band=edge(lip-.06,dd.y)*sat(.95-.61*dirt-.794*sanding);
    a=mix(a,vec3(.526,.346,.146)*damage,band);
    float side=min(P.x-32.84,35.52-P.x);
    float heel=edge(.033-min(side,.42-lip)+.013*(grain.g-.5),px);
    a*=1.-.66*edge(abs(lip-.081)-.018,dd.y)-.124*lane-.139*sanding;
    a*=1.-(.383+.31*grain.r)*(.89-.61*lane)*(1.-heel);
    a*=1.-.273*exp(-11.*max(.0,side))-.246*exp(-9.*abs(.42-lip));
`

export const riserWear = /* glsl */ `
    if(P.x>32.836&&P.x<35.528&&P.z>16.196&&P.z<26.276&&n.z<-.99){
      float index=floor((P.z-16.2)/.42+.5);
      vec2 mark=sampleOrigin(vec2(index,1.264));
      float below=4.25+index*.17-P.y;
      float dx=P.x-33.413-.997*mark.r;
      float level=below-.045-.069*mark.g-.69*dx*dx+.092*(mark.r-.46)*dx;
      float hit=edge(max(abs(dx)-.039-.074*mark.g,abs(level)-.013+.041*(grain.r-.5)),px);
      hit+=.443*edge(max(abs(dx+.043)-.048,abs(level+.017)-.004),px);
      a*=1.-.41*exp(-24.*abs(below-.171))-.376*exp(-36.*abs(below-.023));
      a*=1.-.47*sat(hit)*step(.52,mark.g)*smoothstep(.289,.654,grain.g+.09*rot);
    }
`

export const cartWear = /* glsl */ `
    if(high&&abs(P.z-26.28)<.012){
      vec2 d=vec2(P.x-26.814,h-.192);
      float edgeHit=max(abs(d.x)-.802,abs(d.y+.017*d.x)-.023);
      float scrape=edge(edgeHit+.047*(grain.r-.44),px)*smoothstep(.28,.646,grain.g+.08*rot);
      float outer=edge(max(abs(abs(d.x)-.571)-.021,abs(h-.73)-.482),px);
      a*=1.-.68*scrape-.322*outer*smoothstep(.314,.648,grain.x+.19*rot);
      a+=vec3(.15,.109,.059)*scrape*smoothstep(.43,.67,medium.g+rot*.17);
    }
`
