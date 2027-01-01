// Inserted in the shared Metal transport kernel in place of the hotel
// lighting rig. Coordinates are relative to the brass fountain drain.
#define TIDELINE 1
// The lantern is open above the parapet. Use its actual rounded aperture
// when admitting diffuse sky radiance, including the four corner returns.
bool throughVault(float3 p, float3 dir) {
  if (p.y < -.02f || abs(p.x)>22.f || abs(p.z)>13.f) return false;
  float2 q = p.xz + max(0.f, (15.71f - p.y) / dir.y) * dir.xz;
  float2 edge = max(float2(0), abs(q)-float2(11.825f,3.225f));
  return p.y>15.71f || dot(edge,edge)<8.47f;
}
// The high side lights collect overcast sky. The wired crown still admits
// a broad lobe from the south. Keep the direction tied to the moving occluder.
#ifdef STANDBY
constant float3 ceilingLux = float3(.046f,.068f,.094f);
#else
constant float3 ceilingLux = float3(.134f,.367f,.603f);
#endif
float3 roofLight(float3 dir) {
  return ceilingLux*(.58f+.42f*dir.y);
}
float3 beam(Surface s, Job work, uint seed, primitive_acceleration_structure world) {
#ifdef STANDBY
  return float3(0);
#else
  if(s.p.y>17.75f || s.p.y<-.02f || abs(s.p.x)>22.f || abs(s.p.z)>13.f) return 0.f;
  const float2 slope = float2(.408f,-.488f);
  const float scatter=.064f;
  const float h=17.76f-s.p.y;
  const float2 q=s.p.xz+h*slope;
  const float3 w=normalize(float3(slope.x,1.f,slope.y));
  if(dot(w,s.n)<-scatter || any(abs(q)>float2(15.12f,6.48f)+scatter*h))return 0.f;
  const float2 offset=shift(seed+6211u);
  const uint n=max(12u,work.samples/5);
  float power=0.f;
  for(uint i=0;i<n;i++){
    const float2 t=slope+disk(pair(i,n,offset))*scatter;
    const float2 g=s.p.xz+h*t;
    if(any(abs(g)>float2(15.12f,6.48f)))continue;
    float3 b=normalize(float3(t.x,1.f,t.y));
    if(!throughVault(s.p,b) || !visible(s.p,b,h/b.y,world))continue;
    const float trans=.38f+.313f*cos(g.x*.426f+g.y*.184f)+.076f*sin(g.y*2.122f)
                      +.25f*smoothstep(-7.f,7.f,g.x);
    power+=max(0.f,dot(b,s.n))*max(0.f,trans);
  }
  return float3(.209f,.379f,.532f)*(power/float(n));
#endif
}
float bank(float3 p) {
  // The original pedestrian subway has its own all-night circuit.
  // Keeping these sources stable lets the day and standby passes
  // supply three colour bands for its green fluorescent tubes.
  if (p.z > 22.3f || (p.x < -31.4f && p.z>5.65f) ||
      (abs(p.x-30.f)<2.f && p.z >13.1f && p.y<4.f)) return 1.f;
  bool booth=p.x>22.18f&&p.y>5.2f;
  bool shop=abs(p.z)>13.1f||p.x>22.18f;
  bool hall=p.x< -22.f;
#ifdef STANDBY
  // The vestibule has a different breaker. The theatre and the stair
  // approaches retain a few emergency fittings on the house circuit.
  if (hall) return 5.5f;
  if (booth) return 3.62f;
  if (abs(abs(p.x)-8.42f)<.1f && abs(abs(p.z)-10.5f)<.1f && p.x*p.z<0.f) return .241f;
  if (p.x< -18.7f&&p.z>3.8f&&p.z<6.f&&p.y<5.f) return 2.82f;
  if (abs(p.x+16.503f)<.18f && abs(p.z+11.716f)<.18f && p.y>10.2f) return .192f;
  if (abs(p.x+19.2f)<.18f && abs(p.z+4.81f)<.18f && p.y>10.2f) return 1.219f;
  if (abs(p.x-21.171f)<.17f && abs(p.z+3.11f)<.17f && p.y<3.2f) return .634f;
  if (p.x>19.f && p.x<19.4f && abs(p.z)<.2f && p.y<5.f) return .913f;
  if (abs(p.x+12.63f)<.19f && abs(abs(p.z)-10.5f)<.11f && p.y>10.2f) return .783f;
  if (abs(abs(p.x)-8.4f)<.09f && abs(abs(p.z)-7.357f)<.11f && p.y>8.1f) return .627f;
  if (p.x>18.7f&&p.z>3.8f&&p.y>9.45f) return 1.88f;
  if (shop&&p.y<3.4f&&p.x < -7.8f&&p.z< -18.f) return .693f;
  return 0.f;
#else
  if (hall) return .692f;
  if (booth) return .612f;
  if (shop) return .246f;
  if (p.y > 10.6f) return 1.f;
  if (abs(p.z) >= 9.8f || abs(p.x)>17.8f) return p.y>5.2f ? .139f : .087f;
  return .187f;
#endif
}
// Negative cosine encodes a fluorescent strip along X (-1) or Z (-2).
// The large ceiling troffers (-3) have a downward diffuser and longer reach.
// Sample the tube in angle space. With u=r*tan(a) the inverse-square
// kernel du/(u*u+r*r) becomes da/r. The lens is hidden by the real lip.
float strip(Surface s, Light l, Job work, uint seed, primitive_acceleration_structure world) {
  const bool troffer=l.flux.w < -2.5f;
  const float3 axis=l.flux.w < -1.5f && !troffer ? float3(0,0,1) : float3(1,0,0);
  const bool subway = (l.centre.z > 22.3f || (l.centre.x<-31.4f && l.centre.z>5.65f));
  const float fall=troffer?4.5f:subway?3.37f:2.5f, reach=troffer?8.25f:subway?5.51f:3.5f;
  float3 d=l.centre.xyz-s.p;
  const float h=dot(d,axis);
  const float len=l.centre.w;
  if(abs(h)>len+reach || dot(s.n,d)+abs(dot(s.n,axis))*len < .0f) return 0.f;
  d-=axis*h;
  const float r=max(.026f,length(d));
  if (r>reach) return 0.f;
  const float a=atan2(h-len,r);
  const float range=atan2(h+len,r)-a;
  const uint n=clamp(work.samples/16,6u,32u);
  const float shift=random(seed);
  float value=0;
  for(uint i=0;i<n;i++){
    float3 delta=d+axis*(r*tan(a+range*((float(i)+shift)/float(n))));
    const float dist=length(delta);
    float3 w=delta/max(dist,.0001f);
    float incidence=saturate(dot(s.n,w))*(1.f-smoothstep(fall,reach,dist));
    if(troffer)incidence*=saturate(w.y);
    if(incidence>0.f && visible(s.p,w,dist-.00025f,world))
      value+=incidence;
  }
  // A strip in the subway has a vented reflector. A little light
  // escapes upwards through both long sides. Integrate that broad lobe
  // at the supporting slab, not at the front of the housing beneath it.
  float wash=0.f;
  if (subway && s.n.y<-.94f && abs(d.y+.127f)<.029f) {
    const float along=max(0.f,abs(h)-len*.847f);
    const float across=abs(dot(d,axis.z>.5f?float3(1,0,0):float3(0,0,1)));
    const float w=across-.206f;
    wash=.529f*exp(-16.f*along*along-35.f*w*w)*smoothstep(.076f,.172f,across);
  }
  return value*range/(r*float(n))+wash;
}
float3 lamps(Surface s, constant Light *lights, Job work, uint seed,
             primitive_acceleration_structure world) {
  if(s.p.x>96.f){
    float3 x=normalize(cross(s.n,abs(s.n.z)<.99f?float3(0,0,1):float3(1,0,0)));
    float3 y=cross(s.n,x);
    float2 offset=shift(seed);
    uint n=clamp(work.samples/2,24u,192u);
    float seen=0.f;
    for(uint i=0;i<n;i++){
      float2 hv=pair(i,n,offset);
      float2 q=disk(hv);
      float3 dir=x*q.x+y*q.y+s.n*sqrt(1.f-hv.x);
      // A short distance-weighted hemisphere darkens the ear folds,
      // cuffs and hem, leaving the broader light to the room probes.
      float reach=.046f+.731f*random(seed+137*i);
      if(visible(s.p+.0011f*s.n,dir,reach,world))seen+=1.f;
    }
    return float3(seen/float(n));
  }
  float3 sum=0.f;
  for (uint i=0;i<work.sources;i++) {
    Light l=lights[i];
    float drive=bank(l.centre.xyz);
#ifdef STANDBY
    if(l.flux.w>2.5f)drive=1.f;
#else
    if(l.flux.w>2.5f)continue;
#endif
    if(drive<.0001f)continue;
    if(l.flux.w<0.f) {
      sum+=drive*l.flux.xyz*strip(s,l,work,seed+113u*i,world);
      continue;
    }
    float3 d=l.centre.xyz-s.p;
    float r2=dot(d,d);
    float radius=l.centre.w;
    if (r2>118.f || dot(d,s.n)<-radius || (d.y<0.f && l.flux.w>.99f)) continue;
    float2 offset=shift(seed+713u*i);
    float value=0.f;
    uint n=max(2u,uint(float(work.samples)*min(.7f,.008f+radius*1.65f/(.8f+r2))));
    for(uint j=0;j<n;j++){
      float2 q=disk(pair(j,n,offset))*radius;
      float3 v=d+float3(q.x,0,q.y);
      float dist=max(.001f,length(v));
      float3 w=v/dist;
      float cosLight=saturate(w.y);
      // Recessed cans throw a cut-off oval. The lamps visible in the
      // store windows and inside the ceiling cove are unshielded.
      if (radius<.134f && l.flux.w>.99f)
        cosLight *= smoothstep(.542f,.841f,cosLight);
      float shape=mix(1.f,cosLight,saturate(l.flux.w));
      if (l.flux.w>2.5f) {
        float3 axis=float3(l.flux.w<3.5f?.8085f:-.8085f,.5885f,0.f);
        shape=smoothstep(.603f,.978f,dot(w,axis));
      } else if (l.flux.w>1.5f) {
        // The two lease lines face one another. A 24 degree tilt from
        // nadir puts the oval on the steel door rather than on the tiles.
        const float3 axis=float3(0,.9135455f,-sign(l.centre.z)*.4067366f);
        shape=smoothstep(.862f,.989f,dot(w,axis));
      }
      float falloff=shape*saturate(dot(w,s.n));
      if(falloff>0 && visible(s.p,w,dist-.00025f,world))
        value += falloff/(dist*dist+.035f+radius*radius*.23f);
    }
    sum+=l.flux.xyz*drive*((value/float(n))*(1.f-smoothstep(82.f,118.f,r2)));
  }
  return sum;
}
