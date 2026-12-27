// Diffusion on the room side of the wired glass in 188. The shoulder,
// elbow and fingertips sit at different depths behind the pane. Closest
// contact leaves the sharpest, darkest edge. Units are metres.
export const behindGlass = /* glsl */ `
float capsule2(vec2 p,vec2 a,vec2 b,float r,float s){
 vec2 ab=b-a;
 float u=clamp(dot(p-a,ab)/max(.00001,dot(ab,ab)),.0,1.);
 return length(p-a-u*ab)-mix(r,s,u);
}
float merge2(float a,float b,float width){
 float h=max(.0,width-abs(a-b));
 return min(a,b)-.25*h*h/width;
}
float oval2(vec2 p,vec2 c,vec2 r,float tilt){
 vec2 z=p-c;
 z.x+=tilt*z.y;
 return (length(z/r)-1.)*min(r.x,r.y);
}
vec3 figureAt(vec2 p,float t){
 float rise=smoothstep(1.26,2.51,t)*(1.-smoothstep(5.72,6.691,t));
 float pause=smoothstep(3.08,4.875,t)*(1.-smoothstep(5.64,6.237,t));
 float depart=smoothstep(5.86,7.63,t);
 float tap=exp(-sq((t-2.764)*31.))+exp(-sq((t-2.933)*30.));
 float slip=smoothstep(3.611,4.568,t);
 float sway=.009*sin(t*3.11)-.017*pause;
 vec2 body=vec2(sway,.009*sin(t*2.348)-.043*pause);
 vec2 shoulder=body+vec2(.141,-.052+.058*rise);
 vec2 clavicle=body+vec2(-.055,.026+.022*rise);
 vec2 head=body+vec2(.029+.029*pause-.036*depart+.012*sin(1.667*t),.193+.019*rise-.027*pause);
 // Slight parallax as the photographer moves along the outer gallery.
 vec2 ray=vec2(cameraPosition.x-14.1275,cameraPosition.y-warden.y)/max(2.4,40.659-cameraPosition.z);
 p+=.0037*(texture2D(tField,P.xy*7.29).rb-.5)+.009*(texture2D(tField,P.xy*.899).rg-.5);
 vec2 q=p-.16*ray;
 vec2 b=q-body;
 float coat=oval2(b,vec2(-.038,-.439),vec2(.213,.423),-.083);
 coat=merge2(coat,capsule2(q,clavicle+vec2(-.079,-.13),shoulder+vec2(-.061,-.11),.099,.134),.065);
 coat=merge2(coat,capsule2(q,body+vec2(-.157,-.103),body+vec2(-.249,-.461),.082,.056),.045);
 coat=merge2(coat,capsule2(q,body+vec2(-.25,-.436),body+vec2(-.181,-.779),.061,.039),.024);
 coat=merge2(coat,capsule2(q,clavicle,shoulder,.078,.082),.052);
 coat=merge2(coat,oval2(b,vec2(.013,-.093),vec2(.205,.196),.091),.048);
 coat=merge2(coat,capsule2(q,body+vec2(-.113,-.053),body+vec2(.012,.063),.082,.074),.052);
 coat=merge2(coat,capsule2(q,shoulder-vec2(.01,.022),body+vec2(.018,.061),.074,.061),.043);
 coat=merge2(coat,capsule2(q,body+vec2(-.016,-.049),head-vec2(.021,.073)+.034*ray,.094,.074),.047);
 // The back of the skull carries through to the nape. Nose and jaw are
 // seen in three-quarter view only while the head turns towards the hand.
 vec2 h=q-head-.034*ray;
 h=mat2(.989,.146,-.146,.989)*h;
 h.y+=h.x*(.086+.417*pause);
 float mask=oval2(h,vec2(-.013,.029),vec2(.103,.126),-.079);
 mask=merge2(mask,capsule2(h,vec2(.009,.019),vec2(.041,-.068),.083,.055),.012);
 mask=merge2(mask,capsule2(h,vec2(.072,.032),vec2(.104,-.009),.012,.011),.008);
 mask=min(mask,oval2(h,vec2(-.039,.112),vec2(.062,.048),.4));
 mask=merge2(mask,oval2(h,vec2(-.078,-.039),vec2(.033,.072),.41),.02);
 coat=merge2(coat,mask,.026);
 // Project joints, not entire limbs. All three bones meet at precisely
 // the same elbow / wrist on a glancing telephoto view from either door.
 float liftAngle=mix(.228,2.99,rise)-slip*.46;
 float depth=.118*(1.-rise)+.012*(1.-.78*tap)+.041*slip*(1.-pause);
 vec2 elbow=shoulder+vec2(.074+.11*rise-.048*slip,-.303+.052*rise-.063*slip);
 vec2 wrist=elbow+vec2(.252*sin(liftAngle),-.276*cos(liftAngle)-.073*slip+.005*tap);
 shoulder+=.16*ray;
 elbow+=.109*ray;
 wrist+=depth*ray;
 float forearm=capsule2(p,elbow,wrist,.064,.041);
 coat=merge2(coat,capsule2(p,shoulder,elbow,.084,.058),.035);
 coat=merge2(coat,forearm,.034);
 vec2 palm=p-wrist;
 float tilt=3.143*(1.-rise);
 palm=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*palm;
 palm.x+=palm.y*(.233+.42*slip-.41*depart);
 float hand=capsule2(palm,vec2(.0,-.033),vec2(.0,.069),.034,.048);
 hand=merge2(hand,capsule2(palm,vec2(-.024,.022),vec2(-.072,.076),.019,.011),.009);
 for(int j=0;j<4;j++){
    float i=float(j);
    vec2 root=vec2((i-1.54)*.021,.076);
    vec2 tip=vec2((i-1.49)*(.035-.011*tap),.176-.012*sq(i-1.12)-.023*tap);
    hand=merge2(hand,capsule2(palm,root,tip,.013,.008),.009);
 }
 float blur=.022+depth*.41+.008*noise2(P.xy*5.3);
 float wool=(1.-smoothstep(-.078,.079,coat))*(.83+.083*rise);
 float touch=(1.-smoothstep(-blur,blur,hand))*(.743+.187*rise+.059*tap);
 float band=capsule2(p,mix(elbow,wrist,.68),mix(elbow,wrist,.89),.053,.052);
 float cuff=1.-smoothstep(-.041,.051,band);
 float ink=max(max(wool,touch),.96*(1.-smoothstep(-.046,.049,forearm)));
 vec3 scatter=vec3(1.-ink)+vec3(.122,.024,.009)*cuff*rise;
 return scatter;
}
`
