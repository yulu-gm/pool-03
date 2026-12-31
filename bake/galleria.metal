// Inserted in the shared Metal transport kernel in place of the hotel
// lighting rig. Coordinates are relative to the brass fountain drain.
#define TIDELINE 1
bool throughVault(float3 p, float3 dir) {
  float2 q = p.xz + max(0.f, (10.45f - p.y) / dir.y) * dir.xz;
  return all(abs(q) <= float2(16.13f,7.54f));
}
// The chamber is below grade. Banks behind wired glass diffuse the light.
// Standby is amplified before log quantization to preserve the darkest stops.
#ifdef STANDBY
constant float3 ceilingLux = float3(.112f,.124f,.131f);
#else
constant float3 ceilingLux = float3(.376f,.351f,.271f);
#endif
float3 roofLight(float3 dir) {
  return ceilingLux*(.56f+.44f*dir.y);
}
float3 beam(Surface s, Job work, uint seed, primitive_acceleration_structure world) {
  return float3(0);
}
float bank(float3 p) {
  bool booth=p.x>22.18f&&p.y>5.2f;
  bool shop=abs(p.z)>13.1f||p.x>22.18f;
  bool hall=p.x< -22.f;
#ifdef STANDBY
  // The vestibule has a different breaker. The theatre and the stair
  // approaches retain a few emergency fittings on the house circuit.
  if (hall) return 5.5f;
  if (booth) return 3.62f;
  if (abs(abs(p.x)-8.42f)<.1f && abs(abs(p.z)-10.5f)<.1f && p.x*p.z<0.f) return .241f;
  if (p.x< -18.7f&&p.z>3.8f&&p.y<5.f) return 2.82f;
  if (p.x>18.7f&&p.z>3.8f&&p.y>5.f) return 1.88f;
  if (shop&&p.y<3.4f&&p.x < -7.8f&&p.z< -18.f) return .693f;
  return 0.f;
#else
  return hall?.692f:(booth?.667f:(shop?.283f:1.f));
#endif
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
    if(drive<.0001f)continue;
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
      float falloff=mix(1.f,saturate(w.y),l.flux.w)*saturate(dot(w,s.n));
      if(falloff>0 && visible(s.p,w,dist-.00025f,world))
        value += falloff/(dist*dist+.035f+radius*radius*.23f);
    }
    sum+=l.flux.xyz*drive*((value/float(n))*(1.f-smoothstep(82.f,118.f,r2)));
  }
  return sum;
}
