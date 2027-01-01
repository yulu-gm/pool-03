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
constant float3 ceilingLux = float3(.089f,.101f,.122f);
#else
constant float3 ceilingLux = float3(.174f,.213f,.269f);
#endif
float3 roofLight(float3 dir) {
  return ceilingLux*(.56f+.44f*dir.y);
}
// The wired diffusers share the moving shadow map's direction. Their
// surface scatters the collimated part of the light into a soft lobe.
// Trace through every mullion, the gondola, the slab and the shutters.
// Light falling on the floor also reaches the upper deck on the bounce.
float3 beam(Surface s, Job work, uint seed, primitive_acceleration_structure world) {
#ifdef STANDBY
  return float3(0);
#else
  if (s.p.y > 12.41f || s.p.x > 17.f) return 0.f;
  const float2 slope = float2(.408f, -.488f);
  const float scatter = .027f;
  const float h = 12.417f - s.p.y;
  const float2 q = s.p.xz + h * slope;
  const float2 cell = float2(10.66666667f, 0.f) * clamp(round(q.x / 10.66666667f), -1.f, 1.f);
  const float2 radius = float2(4.474f, 5.41f);
  const float3 w = normalize(float3(slope.x, 1.f, slope.y));
  if (dot(w, s.n) < -scatter || any(abs(q-cell) > radius + scatter*h)) return 0.f;
  float power = 0.f;
  const float2 offset = shift(seed + 6211u);
  const uint n = max(12u, work.samples/4);
  for (uint i = 0; i < n; i++) {
    const float2 t = slope + disk(pair(i,n,offset))*scatter;
    const float2 g = s.p.xz + h*t - cell;
    if (any(abs(g)>radius)) continue;
    const float3 b = normalize(float3(t.x,1.f,t.y));
    if (!visible(s.p,b,h/b.y,world)) continue;
    const float p = .92f + .053f*cos(g.x*2.17f+g.y*.45f) + .077f*sin(g.y*1.715f);
    power += max(0.f, dot(s.n,b))*p;
  }
  const float bank = cell.x < -5.f ? .044f : (cell.x>5.f ? .711f : .259f);
  return float3(.843f,.859f,.918f)*(bank*power/float(n));
#endif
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
  if (abs(p.z) >= 9.8f || abs(p.x)>17.8f) return p.y>5.2f ? .354f : .225f;
  return .623f;
#endif
}
// Negative cosine encodes a fluorescent strip along X (-1) or Z (-2).
// The large ceiling troffers (-3) have a downward diffuser and longer reach.
// Sample the tube in angle space. With u=r*tan(a) the inverse-square
// kernel du/(u*u+r*r) becomes da/r. The lens is hidden by the real lip.
float strip(Surface s, Light l, Job work, uint seed, primitive_acceleration_structure world) {
  const bool troffer=l.flux.w < -2.5f;
  const float3 axis=l.flux.w < -1.5f && !troffer ? float3(0,0,1) : float3(1,0,0);
  const float fall=troffer?4.5f:2.5f, reach=troffer?8.25f:3.5f;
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
  return value*range/(r*float(n));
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
