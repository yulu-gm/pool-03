import * as T from 'three'
import { lightCommon } from './surfaces'
import { waterTransfer } from './tracks'

// A repeat woven into both the stair runner and the flock wallpaper.
// Draw the half of a palmette, then reflect it about each warp thread.
export function floral() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#281816'
  g.fillRect(0, 0, 512, 512)
  const stroke = (path: string, fill: string, line: string, w: number) => {
    const p = new Path2D(path)
    if (fill) {
      g.fillStyle = fill
      g.fill(p)
    }
    g.strokeStyle = line
    g.lineWidth = w
    g.stroke(p)
  }
  function motif(x: number, y: number, k: number) {
    g.save()
    g.translate(x, y)
    g.scale(k, k)
    for (const side of [1, -1]) {
      g.save()
      g.scale(side, 1)
      const flax = '#dbb770',
        tan = '#876041',
        silk = '#ac8b5a'
      stroke(
        'M0 -221 Q18 -154 96 -130 Q185 -98 134 -6 C118 23 51 5 73 -31 Q89 -49 104 -30 Q92 -59 73 -49 C29 -22 61 49 96 86 L0 140',
        '#542626',
        tan,
        6
      )
      stroke(
        'M0 -161 Q8 -112 37 -97 C99 -71 101 -141 42 -115 Q90 -109 68 -86 Q18 -63 0 -161',
        '#8e3c2c',
        silk,
        3
      )
      stroke(
        'M0 177 C20 119 96 120 123 41 Q103 68 80 60 Q66 42 98 40 C79 23 30 50 59 82 Q41 73 48 38 C-11 62 55 103 0 135',
        '#473e35',
        flax,
        4
      )
      stroke('M0 112 C14 30 46 23 40 -33 Q34 -48 20 -27 Q25 -62 0 -94', '#a45539', flax, 3)
      stroke('M0 73 Q52 -28 17 -10 L0 34', '#5d3026', tan, 2)
      stroke(
        'M11 190 Q93 137 126 107 C163 92 198 107 199 144 Q172 119 151 133 C143 146 185 169 169 181 Q147 157 124 168 C132 198 90 208 74 193 Q102 191 114 170 Q54 167 11 190',
        '#8a4935',
        silk,
        4
      )
      stroke('M102 -96 C122 -90 149 -40 123 -12 Q137 -75 83 -75 Z', '#bb7951', silk, 2)
      for (let i = -4; i < 5; i++) {
        const a = i * 0.176
        g.beginPath()
        g.ellipse(145 * Math.cos(a) + 23, Math.sin(a) * 123, 5, 8, a, 0, Math.PI * 2)
        g.fillStyle = tan
        g.fill()
      }
      g.restore()
    }
    g.restore()
  }
  for (const x of [0, 512]) for (const y of [0, 512]) motif(x, y, 0.58)
  motif(256, 256, 1)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

import { beyond, saltLight } from './coast'
export const wingLight =
  saltLight +
  /* glsl */ `
uniform float emergency, blackout;
uniform vec3 warden;
uniform float corridor;
uniform float candle;
float failingTube(vec3 p){
 float dist=length(p.xz-vec2(47.32,-8.96));
 float t=fract(.164*time);
 float flick=1.-.79*step(.905,t)*smoothstep(.0,.24,sin(68.*time));
 float buzz=mix(flick,1.,smoothstep(1.1,5.,dist));
 if(p.x>56.78&&p.z>5.12){
   float slope=.76+.19*sin(2.74*time-p.z*.67);
   float chase=mix(1.,.027,smoothstep(0.,2.7,(abs(corridor)-p.z)*sign(corridor)));
   buzz*=slope*mix(1.,chase,emergency);
 }
 if(p.x>36.55&&p.z< -30.265&&p.z>= -37.16){
   float bars=smoothstep(0.,.94,blackout);
   float glow=.011+.0091*(1.-smoothstep(.12,1.211,p.y));
   if(p.y>2.31)glow=.000047;
   buzz*=mix(1.,glow,bars);
 }
 if(p.x<9.6&&p.z>26.32)buzz*=mix(.24,1.,candle);
 return buzz;
}
vec3 airOf(vec3 color,vec3 p){
 float d=distance(p,cameraPosition);
 vec3 dust=p.x>36.45&&p.z< -30.1?(p.z< -37.?vec3(.078,.061,.032):vec3(.009,.017,.014)):p.z< -30.?vec3(.027,.041,.049):p.z>26.16&&p.x<50.?vec3(.127,.088,.055):p.x>56.8&&p.z>5.16?vec3(.247,.014,.009):vec3(.072,.094,.104);
 float k=1.-exp(-d*d*(p.z< -30.?(p.x>21.&&p.x<36.4?.00053:.00123):p.z>5.&&p.z<26.&&p.x>32.?.00119:.000562));
 return mix(color,dust,k*.71);
}
`

export const nightFrag =
  lightCommon +
  waterTransfer +
  wingLight +
  /* glsl */ `
uniform sampler2D tLight,tCeramic,tDamage,tSheen,tPaint,tPile,tFloral,tMirror;
uniform mat4 mirrorVP;
uniform float floorMirror;
uniform float flicker;
varying vec3 P,N,col;
varying vec2 uvM,uvL;
varying vec4 props;
float seam(float p,float hw,float aa){
 float d=abs(fract(p+.5)-.5);
 return (1.-smoothstep(hw-aa*.5,hw+.5*aa+.00003,d))*min(1.,2.*hw/max(.0001,aa));
}
float edge(float d,float aa){
 return 1.-smoothstep(-aa,aa+.00001,d);
}
${beyond}
vec3 reflection(vec3 base,vec2 micro,float amount,float rough,float fresnel){
 if(mirror>.5||amount<.002||floorMirror<.002)return base;
 vec4 a=mirrorVP*vec4(P.x,-P.y,P.z,1.);
 vec2 pt=a.xy/a.w*.5+.5;
 vec2 f=min(pt,1.-pt);
 float fade=smoothstep(.0,.056,min(f.x,f.y));
 vec2 coord=pt+micro*mix(.0011,.019,rough);
 vec3 incoming=texture2D(tMirror,coord).rgb;
 vec2 spread=vec2(.0014,.0042)*(1.+rough*4.);
 if(quality>.5){
   incoming=(incoming*2.+texture2D(tMirror,coord-spread).rgb+texture2D(tMirror,coord+spread).rgb+
      texture2D(tMirror,coord-spread*vec2(1.,-1.)).rgb+texture2D(tMirror,coord+spread*vec2(1.,-1.)).rgb)/6.;
 }
 return mix(base,min(incoming,vec3(2.4)/(1.+rough*4.8)),amount*(.052+.83*fresnel)*fade*floorMirror);
}
void main(){
 if(mirror>.5 && P.y<-.116)discard;
 vec3 n=normalize(N),view=normalize(cameraPosition-P);
 float m=props.x;
 vec2 face=props.yz;
 vec2 q=uvM;
 vec2 dd=fwidth(q);
 if(m>42.5&&m<44.5&&abs(n.y)<.5)q.y=mod(P.y+.012,4.08);
 float px=max(dd.x,dd.y);
 float up=n.y;
 float pulse=failingTube(P)*(.993+.007*flicker);
 if(abs(m-45.)<.2){gl_FragColor=vec4(col*(.854+.21*noise2(q*.129)),1.);return;}
 if(abs(m-36.)<.2){gl_FragColor=vec4(midnight(-view),1.);return;}
 if(abs(m-37.)<.2||abs(m-9.)<.2){
   vec2 rim=min(face,1.-face);
   float led=1.;
   if(m<10.){
     vec2 along=fwidth(face);
     float band=max(along.x,along.y);
     float coord=along.x>along.y?face.x:face.y;
     led=.76+.314*cos(coord*12.566);
     led*=1.-.41*seam((along.x>along.y?face.y:face.x)*22.,.026,22.*min(along.x,along.y));
   }else{
     led*=.87+.16*noise2(q*1.2);
     // A diffuse, back-lit shadow belongs to the selected pane, not the screen.
     if(warden.z>.001 && abs(P.z-40.659)<.01 && abs(P.x-14.1275)<.852 && abs(P.y-warden.y)<.824){
       vec2 w=P.xy-vec2(14.1275+warden.x,warden.y);
       float rock=sin(time*2.24)*.018;
       float head=length((w-vec2(.046+rock,.197+rock*.33))*vec2(1.,.729))-.127;
       float neck=max(abs(w.x-.017)-.078,abs(w.y+.016)-.114);
       float body=length((w-vec2(.0,-.747))*vec2(.991,.374))-.259;
       float arm=max(abs(w.x-.32+.15*w.y)-.061,abs(w.y+.34)-.31);
       float hand=length((w-vec2(.33,.037))*vec2(1.,.663))-.072;
       float h=min(min(arm,hand),min(head,min(body,neck)));
       led*=mix(1.,.049,warden.z*(1.-smoothstep(-.047,.057,h)));
     }
     if(up<-.97 && P.z>26.&&P.x>9.6 && (P.z<29.6||P.z>41.)){
        if(length(face-.5)>.483)discard;
     }
   }
   float bevel=.52+.48*smoothstep(.0,.072,min(rim.x,rim.y));
   gl_FragColor=vec4(col*pulse*led*bevel,1.);return;
 }
 vec3 lamp=(exp2(texture2D(tLight,uvL).rgb*8.)-1.)/30.;
 vec3 a=col;
 vec3 dust=texture2D(tField,q*.138+n.xz*.17).rgb;
 vec3 medium=texture2D(tField,q*.472+.16).rgb,grain=texture2D(tField,q*2.14+vec2(.42,.128)).rgb;
 vec3 scan=texture2D(tPaint,q*.378+n.xz*.26).rgb;
 float rot=clamp((.639-scan.g)*3.29,-.279,.851);
 float pit=texture2D(tPaint,q*.928).g-.636;
 vec3 chipped=texture2D(tCeramic,q*.468).rgb;
 vec2 scratch=texture2D(tDamage,q*.536).rg-.5;
 float polish=texture2D(tSheen,q*.378).r;
 float dirt=smoothstep(.485,.782,medium.r*.43+dust.g*.47+rot*.34+.127*grain.b);
 float foot=1.-smoothstep(.0,.31,abs(P.y));
 float damage=.76+.227*medium.g+.231*grain.b+.112*dust.r;
 float dark=.0,gloss=.0,rough=.0;
 float fresnel=pow(1.-sat(dot(view,n)),4.);
 vec3 spec=vec3(.0);
 vec2 smear=(grain.rg-.5)*.46+(medium.rg-.5)*.89+scratch*.95;
 bool wall=abs(up)<.1;
 if(m>46.5){
   if(m<47.5){
     a*=.45+.81*medium.g+.47*grain.r+.21*dust.r-.48*rot;
     a*=1.-.26*seam(q.x/1.206,.003,dd.x/1.206);
     if(wall){
       a*=1.-.39*edge(P.y-.224,dd.y)-.265*edge(abs(P.y-1.43)-.094,dd.y);
       a*=1.-.407*dirt;
     }else if(up>.9){
       gloss=.613*polish;rough=.434;
     }
   }else if(m<48.5){
     vec3 carpet=texture2D(tPile,q*.771).rgb;
     float crosshatch=seam((q.x+q.y)*2.3,.021,px*2.4)*seam((q.x-q.y)*2.3,.169,px*2.4);
     float border=abs(abs(P.x-47.16)-1.413);
     float stripe=edge(abs(border-.086)-.021,px);
     a*=.547+.77*carpet.g+.367*grain.r+.16*medium.y+.181*crosshatch-.24*rot;
     a=mix(a,vec3(.31,.216,.083),stripe*.91);
     a*=1.-.347*edge(border-.053,px)-.304*dirt;
   }else if(m<49.5){
     a*=.744+.179*grain.r+.27*medium.g+.04*hash21(floor(q*1.6))-.31*rot+pit;
     a*=1.-.19*seam(q.x/.74,.002,dd.x/.74)-.311*foot-.164*dirt;
     if(P.y<.152||P.y>3.484)a=vec3(.081,.043,.021);
     if(P.z< -55.91&&P.x>44.48&&P.x<49.843){
        a*=.71+.27*seam(q.x*9.6,.041,dd.x*9.6);
     }
   }else{
     float grain=texture2D(tField,q*vec2(1.62,.096)).g;
     a*=.43+grain*.58+.14*medium.x;
     if(P.z< -39.94&&P.z> -50.969&&abs(n.x)>.9){
        float shelf=fract((P.y-.164)/.322);
        a*=.41+.485*sin(shelf*3.1416);
        a*=1.-.61*exp(-abs(shelf-.87)*6.);
     }
   }
 }else if(m>41.5&&m<47.){
   if(m>42.5&&m<44.5){
     float y=mod(P.y+.01,4.08);
     bool halfFloor=P.z>37.66;
     float approach=sat((P.z-32.58)/5.28);
     float height=2.04*(P.x<43.11?approach:2.-approach);
     float rel=mod(y-height+.08,4.08);
     if(wall&&m<43.5){
        a=vec3(.397,.417,.374);
        float low=edge(rel-1.22,px);
        vec3 green=vec3(.106,.242,.243);
        a=mix(a,green,low);
        a*=1.-.578*edge(abs(rel-1.22)-.027,px);
        a*=1.-.56*edge(rel-.187,px);
        float hard=seam(q.x*.367,.0013,dd.x*.367);
        a*=1.-.331*hard;
        a*=.92+grain.g*.19+pit*2.23-.47*rot;
        a*=1.-vec3(.23,.337,.387)*dirt;
        a*=1.-.189*texture2D(tField,q*vec2(1.18,.039)).g;
     }else{
        a*=.65+.302*grain.g+.349*chipped.x+pit*.689-.24*rot;
        if(up>.9&&P.z>32.573&&P.z<37.862){
          float tread=mod((P.x<43.106?1.:-1.)*(P.z-32.58),.44);
          float mark=edge(tread-.056,dd.y);
          float paint=mark*(.986-.62*dirt-.48*rot);
          a=mix(a,vec3(.687,.503,.149),paint);
          a*=1.-.51*edge(abs(tread-.063)-.006,dd.y);
        }
        if(wall)a*=.512;
     }
   }else if(m<42.5){
     vec2 tile=q/vec2(.464,.258);
     tile.x+=.5*floor(tile.y);
     float grout=max(seam(tile.x,.006,dd.x/.464),seam(tile.y,.012,dd.y/.258));
     float weather=texture2D(tField,q*vec2(.623,.044)).r;
     float drain=smoothstep(.66,.93,.634*weather+.294*medium.x+.24*rot+.162*grain.g);
     float belt=seam((P.y-.18)/3.21,.018,dd.y/3.21);
     a*=.722+.14*hash21(floor(tile))+.16*grain.g+.161*medium.z;
     a*=1.-.256*grout-.219*belt-.242*rot+pit*1.24-.297*drain-.22*foot;
     a*=1.-.31*exp(-abs(mod(P.y,3.21)-.18)*6.);
     if(P.y<1.078)a*=vec3(.473,.567,.572);
   }else{
     float line=max(seam(q.x/.823,.005,dd.x/.823),seam(q.y/.823,.005,dd.y/.823));
     a*=.743+.36*grain.r+.18*medium.y-.38*dirt+pit-.287*rot-.43*line;
     if(up>.8){
        float pool=smoothstep(.379,.569,medium.r*.524+dust.x*.367+.178*polish);
        gloss=.197+.719*pool;
        rough=.568-.455*pool;
        a*=1.-.371*pool;
     }
   }
 }else if(m>=21.5&&m<26.5){
   // Cast concrete form joints, plugged ties, diagonal stalls and abraded paint.
   vec2 form=q/vec2(2.4,1.22);
   vec2 fw=dd/vec2(2.4,1.22);
   float line=max(seam(form.x,.0019,fw.x),seam(form.y,.003,fw.y));
   float board=hash21(floor(form));
   float plug=length((fract(form*2.+.5)-.5)*vec2(1.2,.61));
   float band=seam(q.x*9.,.036,dd.x*9.);
   a*=.73+.126*board+medium.g*.257+grain.y*.136-.29*line-.066*band;
   a*=1.+pit*1.91-.43*rot-.247*dirt;
   if(wall){
     float runoff=texture2D(tField,q*vec2(1.14,.054)).r;
     float streak=smoothstep(.614,.964,.68*runoff+.64*dust.x+.24*rot);
     a*=1.-streak*vec3(.276,.314,.379)-.23*foot;
     a*=1.-.51*edge(plug-.016,px)*sat(.021/max(px,.001));
     if(m<24.5){
       bool pier=m>23.5;
       float z=P.y+.006*(grain.g-.5);
       float paint=smoothstep(.42,.642,.731*grain.x+.327*medium.g+.41*rot);
       float high=step(z,1.27);
       vec3 yellow=vec3(.591,.373,.048);
       float border=step(z,.182)+step(1.127,z)*step(z,1.174);
       vec3 base=pier?yellow:vec3(.108,.274,.28);
       if(pier){
         float diagonal=seam((q.x*sign(n.x-n.z)+q.y*.72)/.401,.234,(dd.x+dd.y)*2.49);
         base=mix(base,vec3(.018,.021,.023),diagonal*step(z,.722)*step(.217,z));
       }
       a=mix(a,base*damage,high*(.952-.45*paint));
       a*=1.-.67*border;
     }else if(m<25.5){
       vec2 block=q/vec2(.452,.214);
       block.x+=.5*floor(block.y);
       float brick=max(seam(block.x,.008,dd.x/.452),seam(block.y,.018,dd.y/.214));
       a*=.842+.246*hash21(floor(block))-.51*brick;
       a=mix(a,a*vec3(.274,.593,.514),smoothstep(.01,.03,1.285-P.y)*(.91-.36*dirt));
       a*=1.-.59*exp(-abs(P.y-1.391)*58.);
     }
   }
   if(abs(m-23.)<.2&&up>.99){
     vec2 pos=P.xz;
     float park=step(pos.y,5.12);
     float lane=abs(mod(pos.y+26.7+3.54,7.08)-3.54);
     float div=seam((pos.x-36.64)/3.52,.0135,dd.x/3.52);
     float mark=max(div*(1.-smoothstep(2.5,2.58,lane)),edge(abs(lane-2.57)-.045,dd.y));
     float wear=smoothstep(.26,.79,grain.r*.56+medium.g*.27+.56*rot+.16*dirt);
     float skid=seam((pos.x+.75*sin(pos.y*.249))/7.04,.177,dd.x/7.04);
     float tyre=texture2D(tField,pos*vec2(.93,.073)).r;
     a*=.813+.258*chipped.g+.31*grain.r-.27*skid*smoothstep(.362,.719,tyre);
     a=mix(a,vec3(.702,.656,.472)*damage,mark*park*(.89-.81*wear));
     vec2 cuts=pos/vec2(3.52,3.54)+.031;
     a*=1.-.57*max(seam(cuts.x,.0015,dd.x/3.52),seam(cuts.y,.0015,dd.y/3.54));
     float wetness=dust.x*.37+medium.r*.477+polish*.16+grain.g*.04;
     float tide=smoothstep(.434,.468,wetness);
     gloss=.116+.88*tide;
     rough=.64-.568*tide;
     a*=1.-.332*tide;
     a+=.054*edge(abs(wetness-.457)-.006,.013);
     smear*=.983-.84*tide;
   }
 }
 else if(m<28.5&&m>26.5){
   if(wall){
     a*=damage+pit*2.-rot*.43-.31*dirt;
     float band=1.-smoothstep(1.04,1.053,P.y);
     a*=1.-band*vec3(.45,.73,.73)-.28*foot;
     a*=1.-.57*edge(abs(P.y-1.143)-.019,dd.y);
     a*=1.-.78*edge(P.y-.126,dd.y);
     a*=1.-.33*seam(q.x/1.812,.0015,dd.x/1.812);
   }else{
     vec2 grid=q/.49;
     float joint=max(seam(grid.x,.0041,dd.x/.49),seam(grid.y,.0041,dd.y/.49));
     a*=.593+.12*grain.x+.22*chipped.r+.31*mod(floor(grid.x)+floor(grid.y),2.);
     a*=1.+pit*.63-.28*dirt-.39*joint;
     gloss=.57-.34*dirt;rough=.233;
     a*=1.-.47*edge(abs(abs(P.x-58.62)-1.287)-.052,dd.x);
   }
 }else if(abs(m-29.)<.23){
   vec2 textile=q*vec2(2.12,1.851);
   vec3 flower=texture2D(tFloral,textile).rgb;
   float thread=seam(q.x*109.,.122,dd.x*109.);
   float pinned=seam(textile.x,.003,dd.x*2.12);
   a=vec3(.29,.183,.116)*(.85+flower.r*.87)+vec3(.159,.172,.14);
   a*=1.-.092*thread-.283*pinned;
   a*=.823+.141*medium.x+.174*grain.x+pit-.352*rot-.23*dirt;
   float wainscot=step(P.y,.971);
   if(wainscot>.0){
     vec2 panel=vec2(q.x/.74,(P.y-.14)/.748);
     vec2 box=abs(fract(panel)-.5);
     float mask=max(box.x,box.y);
     float ridge=.25*edge(abs(mask-.379)-.033,px)-.51*edge(abs(mask-.347)-.011,px);
     float grain=texture2D(tField,q*vec2(.163,4.1)).g;
     a=vec3(.134,.056,.024)*(.32+1.1*grain+.29*medium.y+ridge);
     a*=1.-.26*edge(P.y-.172,px);
   }
   float trim=max(edge(abs(P.y-.938)-.044,px),edge(abs(P.y-3.065)-.08,px));
   a=mix(a,vec3(.119,.054,.021)*damage,trim);
   a+=vec3(.414,.258,.095)*max(edge(abs(P.y-.941)-.007,px),edge(abs(P.y-3.06)-.009,px));
   a*=1.-.33*foot-.23*exp(-abs(P.y-.977)*35.);
 }else if(abs(m-30.)<.21){
   vec2 weave=(q-vec2(1.54,.183))/.758;
   vec3 petal=texture2D(tFloral,weave).rgb;
   vec3 fibre=texture2D(tPile,q*.846).rgb;
   float nap=texture2D(tField,q*vec2(.4,3.2)).b;
   float path=min(abs(P.z-27.97),abs(P.z-42.67));
   a=mix(vec3(.232,.033,.021),vec3(.43,.258,.108),sat(petal.r-.01));
   if(path>1.096){
     float stripe=1.-smoothstep(1.341,1.35,path);
     a=mix(vec3(.046,.052,.041),vec3(.142,.037,.015),stripe);
     a+=vec3(.422,.256,.115)*(edge(abs(path-1.21)-.008,dd.y)+edge(abs(path-1.36)-.019,dd.y)+edge(abs(path-1.13)-.019,dd.y));
     a+=vec3(.54,.298,.131)*petal.g*step(path,1.32);
   }
   a*=.31+.831*fibre/.246+.22*nap-.26*dirt;
   a*=.812+.218*grain.g+.17*dust.r-.21*smoothstep(1.452,1.688,path);
   a+=vec3(.017,.011,.007)*fresnel;
 }else if(abs(m-32.)<.22){
   // Polished marble, brass inlay, rosette and black/ivory border.
   vec2 t=(P.xz-vec2(26.98,35.32));
   vec2 pos=t/.782;
   float radius=length(t);
   float vein=abs(sin(q.x*1.66+q.y*3.1+4.64*dust.x+medium.x+grain.g*.18));
   float tiles=mod(floor(pos.x)+floor(pos.y),2.);
   a=mix(vec3(.318,.245,.177),vec3(.565,.509,.42),tiles);
   if(max(abs(t.x)/5.642,abs(t.y)/5.69)>.87)a=vec3(.081,.047,.036);
   if(radius<2.687){
     float wheel=atan(t.y,t.x);
     float rays=abs(fract(wheel*1.909859+.5)-.5);
     a=mix(vec3(.389,.296,.199),vec3(.089,.045,.034),step(rays,(1.-radius*.432)*.61));
     if(radius>2.21)a=vec3(.117,.052,.028);
     if(abs(radius-2.39)<.052||abs(radius-2.64)<.024||abs(radius-.615)<.023)a=vec3(.722,.485,.192);
   }
   float grout=max(seam(pos.x,.0028,dd.x/.782),seam(pos.y,.0028,dd.y/.782));
   a*=.813+.16*medium.x+.14*grain.y-.21*edge(vein-.132,.121)-.31*grout-.143*dirt;
   gloss=.63-.16*polish;rough=.322;smear*=.36;
 }else if(abs(m-33.)<.22){
   vec2 repeatUV=q/vec2(.51,.48);
   float stripe=seam(repeatUV.x,.206,dd.x/.51);
   float dotty=edge(length(fract(repeatUV*2.)-.5)-.174,px*3.);
   a*=vec3(1.)-vec3(.094,.084,.067)*stripe;
   a*=1.-.186*dotty;
   if(P.y<1.07)a=mix(vec3(.203,.445,.47),vec3(.071,.233,.246),edge(P.y-.163,dd.y));
   if(abs(P.y-1.07)<.052||abs(P.y-3.72)<.213)a=vec3(.619,.129,.108);
   if(abs(P.y-1.206)<.046)a=vec3(.738,.451,.123);
   a*=damage+pit-rot*.51-.22*dirt-.29*foot;
 }else if(abs(m-34.)<.22){
   vec2 grid=(q+.034)/.612;
   float id=hash21(floor(grid));
   float joint=max(seam(grid.x,.0035,dd.x/.612),seam(grid.y,.0035,dd.y/.612));
   float bright=mod(floor(grid.x)+floor(grid.y),2.);
   vec3 tile=id<.277?vec3(.512,.132,.104):id<.52?vec3(.081,.292,.422):id<.72?vec3(.684,.449,.118):vec3(.083,.313,.26);
   a=mix(tile,vec3(.593,.543,.448),bright);
   a*=.872+.288*chipped.x+.187*grain.x-.324*joint-.422*dirt-.23*rot;
   gloss=.321-.19*dirt;rough=.46;
 }else if(abs(m-35.)<.2||abs(m-2.)<.2||abs(m-1.)<.2){
   // Granite facing above a green mosaic liner. Wet stones share a
   // dark waterline, while salt blooms remain above the splash zone.
   bool liner=abs(m-2.)<.2;
   bool steps=m<1.45,top=up>.88;
   vec2 stride=liner?vec2(.079,.079):top?vec2(.736,.511):vec2(.928,.461);
   if(steps)stride=vec2(.326,.415);
   vec2 cut=(q+.002)/stride;
   if(!liner&&!steps)cut.x+=floor(cut.y)*.5;
   float stone=hash21(floor(cut));
   float gap=liner?.00157:.005;
   vec2 width=dd/stride;
   vec2 distanceEdge=abs(fract(cut+.5)-.5)*stride;
   vec2 side=mix(vec2(-1.),vec2(1.),step(vec2(.5),fract(cut)));
   vec2 bevel=side*(1.-smoothstep(vec2(.001),vec2(.008)+dd*.6,distanceEdge))*(1.-smoothstep(vec2(.006),vec2(.026),dd));
   float joint=max(seam(cut.x,gap/stride.x,width.x),seam(cut.y,gap/stride.y,width.y));
   float rim=exp(-abs(P.y+.079)*2.);
   float vertical=texture2D(tField,q*vec2(.846,.082)).r;
   float weep=smoothstep(.45,.78,.37*medium.r+.45*vertical+.31*dust.r)*smoothstep(.085,.459,.31*grain.b-.13*rot+.164);
   float line=P.y+.094+.013*(.89*grain.b+1.73*medium.g-1.1);
   float brine=(.47+.53*grain.g)*exp(-abs(line-.031-.137*weep)*11.7);
   float damp=1.-smoothstep(-.015,.78,line-.26*weep);
   float frost=smoothstep(.48,.72,.49*chipped.r+.36*grain.b+.27*vertical);
   if(liner){
     a=mix(vec3(.11,.218,.187),vec3(.327,.443,.384),stone);
     float lane=abs(mod(P.x-23.61+1.345,2.69)-1.345);
     float mark=min(lane-.075,abs(abs(P.z+43.32)-8.58)-.054+step(.426,lane));
     if(top)a=mix(a,vec3(.028,.081,.086),1.-smoothstep(-.011,.012+px,mark));
     a*=.923+.27*grain.g-.23*joint-.416*dirt;
   }else{
     a=mix(vec3(.215,.22,.219),vec3(.296,.304,.284),stone);
     if(top)a*=vec3(.661,.683,.684);
     if(up<-.6)a=mix(a,vec3(.414,.387,.353),.711);
     if(abs(P.y-6.84)<.24||abs(P.y-4.49)<.117)a*=.791;
     a*=.778+.294*medium.x+.169*grain.g+.174*grain.b+.16*chipped.g-.31*joint-.243*rot-.14*dirt-.159*weep;
     a*=1.-.366*damp;
     a+=vec3(.242,.214,.167)*(brine+.123*weep+.079*frost);
     if(wall&&P.x>32.53&&P.y<1.17)a*=vec3(.413,.496,.48);
     if(steps)a*=1.-.543*(1.-smoothstep(.025,.034+px,abs(fract(q.y/.415+.5)-.5)*.415));
   }
   if(wall){
     vec3 tangent=abs(n.x)>.69?vec3(.0,.0,1.):vec3(1.,.0,.0);
     n=normalize(n+(.13*bevel.x+.12*scratch.x)*tangent+vec3(.0,.183*bevel.y+scratch.y*.22,.0));
   }else n=normalize(n+vec3(scratch.x+.286*bevel.x,0.,scratch.y+.263*bevel.y)*.392);
   float soft=foot*.143+.856*rim;
   float beam=surge(P.xz+n.zx*P.y*.53-vec2(P.y*.24,0.));
   float mount=wallSconce(P.z);
   float wash=exp(-.23*sq(30.58-P.x)-.19*sq(mount)-.75*abs(P.y+.417));
   float dapple=clamp(beam-.86,-.57,1.4);
   vec3 spill=vec3(.006,.031,.037)*soft*(.41+.59*wash+.39*beam);
   // Mix down the blue sky fill without losing the occlusion in the bake.
   lamp*=vec3(.826,.713,.51);
   lamp+=vec3(.005,.006,.008)+spill;
   lamp+=harborLight(P,n,view,liner?.13:.024);
   lamp+=vec3(.013,.082,.089)*wash*(.23+.78*beam);
   lamp*=1.+(.163+.137*wash)*soft*dapple;
   lamp*=1.-.27*brine;
   if(top&&P.y>-.02&&P.y<.014&&mirror<.5){
     vec4 reflected=mirrorVP*vec4(P.x,-.23,P.z,1.);
     vec2 center=reflected.xy/max(.01,reflected.w)*.5+.5;
     float fade=smoothstep(.0,.077,min(min(center.x,1.-center.x),min(center.y,1.-center.y)));
     float glossMask=smoothstep(.29,.584,medium.r*.527+dust.r*.4+.21*chipped.r-.47*joint);
     vec2 warp=.009*smear+.011*n.xz;
     vec3 gleam=texture2D(tMirror,center+warp).rgb;
     vec3 r=reflect(-view,n);
     float cut=pow(sat(dot(r,moonRay)),262.)*moonShade(P);
     spec+=min(gleam,vec3(.841))*fade*(.009+.43*fresnel)*glossMask+lunarTint*cut*.174*glossMask;
   }
 }else if(abs(m-31.)<.2||abs(m-38.)<.2){
   vec2 grainPos=wall?q.yx:q;
   float cut=texture2D(tField,grainPos*vec2(3.029,.091)).g;
   a*=.436+cut*.831+medium.g*.401-.25*rot;
   a*=1.-.4*seam(q.x/.49,.003,dd.x/.49);
 }else if(abs(m-39.)<.2){
   float brushed=texture2D(tField,q*vec2(.169,15.7)).g;
   a*=.829+.22*brushed+.151*grain.r-.115*rot;
   if(wall){
     a*=1.-.44*seam(q.x/.716,.0037,dd.x/.716);
     a*=1.-.68*edge(P.y-.175,dd.y);
     spec+=vec3(.168,.144,.102)*pow(sat(n.y-view.y+.26),4.);
   }else {gloss=.231;rough=.327;}
 }else if(abs(m-6.)<.2||abs(m-40.)<.2){
   vec2 pitch=m<7.?vec2(1.21,.612):vec2(1.38,1.61);
   vec2 g=q/pitch;
   float join=max(seam(g.x,.006,dd.x/pitch.x),seam(g.y,.008,dd.y/pitch.y));
   a*=damage+.077*hash21(floor(g))-.476*join-.306*rot-.231*dirt;
   if(P.x>36.5&&P.z< -37.13){
      vec2 perforation=q*43.;
      a*=1.-.409*edge(length(fract(perforation)-.5)-.178,.102)*(1.-smoothstep(.31,.926,43.*px));
      a*=1.-.198*seam(g.x+.5,.004,dd.x/1.21);
   }
   a*=1.+pit*.61;
 }else a*=damage-rot*.31;
 if(hasTracks>.5&&up>.9&&P.y>=-.002){
   float transfer=prints(P,px,grain);
   a*=1.-.54*transfer;
   gloss+=.36*transfer;
 }
 vec3 shade=lamp*pulse+torch(P,normalize(n+vec3(smear.x,0.,smear.y)*.082))+.0031;
 vec3 rgb=shade*a+spec;
 if(n.y>.95&&P.y<.02)rgb*=occlusion(P);
 if(gloss>.0)rgb=reflection(rgb,smear,min(.99,gloss),rough,fresnel);
 gl_FragColor=vec4(airOf(max(rgb,vec3(.0)),P),1.);
}`
