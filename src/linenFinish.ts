export const clothFinish = /* glsl */ `
 }else if(m>156.5&&m<159.5||abs(m-164.)<.2){
    bool bag=abs(m-158.)<.2;
    bool towel=abs(m-159.)<.2;
    vec2 cloth=tc*vec2(bag?1.42:.394,bag?.782:towel?.966:.382);
    vec3 weave=texture2D(tField,cloth*vec2(6.43,9.132)+.027*P.xz).rgb;
    float warp=sin(cloth.x*2687.)*sin(cloth.y*1932.);
    float filterWidth=length(fwidth(cloth));
    float tuft=texture2D(tField,P.xy*11.57+P.z*13.26).g;
    float fibre=texture2D(tField,P.xy*5.317+P.z*7.861).g;
    float stain=smoothstep(.517,.761,.547*wear.g+.214*weave.r+.274*noise.r+.173*tuft);
    c*=.848+.331*(weave.g-.5)+.176*noise.g+.28*tuft+.083*warp*(1.-smoothstep(.0009,.0036,filterWidth));
    if(bag){
       float hem=1.-smoothstep(.921,.946,tc.y);
       float band=smoothstep(.0,.041,min(tc.x,1.-tc.x));
       float seam=1.-smoothstep(.001,.003+filterWidth,abs(tc.y-.93));
       c*=.71+.36*band-.307*stain-.307*(1.-smoothstep(.0,.387,tc.y))-.241*seam;
       c+=vec3(.094,.078,.043)*(1.-hem);
    }else if(towel){
       float end=min(tc.y,1.-tc.y);
       float border=1.-smoothstep(.011,.016,abs(end-.085));
       float pin=1.-smoothstep(.0011,.0024+filterWidth,abs(abs(end-.085)-.021));
       float welt=1.-smoothstep(.014,.022,min(tc.x,1.-tc.x));
       c*=1.-.239*stain-.122*welt;
       c=mix(c,vec3(.048,.131,.109)*(.741+.463*tuft),max(border,pin));
    }else{
       float hem=abs(cos(tc.x*3.1415926));
       float selvedge=1.-smoothstep(.009,.083,abs(hem-.831));
       float roll=1.-smoothstep(.003,.012,abs(hem-.893));
       float seam=smoothstep(.056,.198,abs(sin(tc.y*6.2831853)));
       c*=(.974+.152*wear.r-.104*stain)*(.797+.241*seam);
       if(abs(m-157.)<.2)c*=1.-.186*selvedge-.235*roll;
    }
    c*=.946+.103*fibre+.246*(tuft-.5);
    n=normalize(n+.145*(weave-.5));
    emit=c*(.002+.0021*tuft+.005*pow(1.-sat(dot(v,n)),4.));
    shine=.0;
 }else if(m>159.5&&m<163.5){
    float tool=texture2D(tField,sheet*vec2(3.,24.)).r;
    float rise=smoothstep(.162,.176,P.y);
    c*=.722+.39*tool+.179*wear.g+.137*noise.r-.16*aged;
    n=normalize(n+.036*noise);
    shine=m<160.5?.086:m<161.5?.762-.316*aged:m>162.5?.372:.314;
    if(m<160.5)c*=.89+.269*rise;
`
