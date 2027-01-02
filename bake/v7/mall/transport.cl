// M1 irradiance transport. One scene traversal is shared by direct shadows,
// diffuse gathers and the parallax-corrected reflection atlas. The fourth
// channel is an independent battery + filtered daylight diffuse solution.
typedef struct { float4 lo, hi; } Node;
typedef struct { float4 a, b, c, tint; } Tri;
typedef struct { float4 p, u, v, n; } Patch;
typedef struct { float4 centre, flux; } Lamp;
typedef struct { int id; float distance; float2 uv; } Hit;
#define WORLD __global const Node *nodes, int count, __global const Tri *mesh
#define WIDTH 4096
#define PI 3.14159265359f
float lum(float3 c) { return dot(c,(float3)(.244f,.672f,.084f)); }
uint permute(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  return x ^ (x >> 16);
}
float noise(uint i) { return (float)(permute(i)>>8)*0x1p-24f; }
float2 jitter(uint i) { return (float2)(noise(i),noise(i+42839)); }
float2 samplePair(uint i, uint n, float2 rotate) {
  float2 d = (float2)(((float)i+.5f)/(float)n, (float)i*.618033989f) + rotate;
  return d - floor(d);
}
float2 disk(float2 v) {
  float a = 2.f*PI*v.y;
  return sqrt(v.x)*(float2)(native_cos(a),native_sin(a));
}

Hit trace(WORLD, float3 p, float3 dir, float limit, int shadow) {
  Hit hit = {-1,limit,(float2)0};
  float3 inv = copysign(1.f/fmax(fabs(dir),1.e-10f),dir);
  int node = 0;
  while (node < count) {
    Node box = nodes[node++];
    float3 a = (box.lo.xyz-p)*inv, b = (box.hi.xyz-p)*inv;
    float3 hi = fmax(a,b), lo = fmin(a,b);
    int first = (int)box.lo.w - 1, end = (int)box.hi.w;
    if (fmin(fmin(hi.x,hi.y),fmin(hi.z,hit.distance)) <
        fmax(fmax(lo.x,lo.y),fmax(lo.z,.0001f))) {
      if (first < 0) node = end;
      continue;
    }
    if (first < 0) continue;
    for (int j = first; j < end; j++) {
      Tri tri = mesh[j];
      // Glass is omitted at extraction; sun rays pass through wired shades.
      if (shadow && (tri.tint.w == 18.f || tri.tint.w == 15.f || tri.tint.w == 55.f)) continue;
      float3 u = tri.b.xyz - tri.a.xyz, v = tri.c.xyz - tri.a.xyz;
      float3 q = cross(dir,v), d = p-tri.a.xyz;
      float det = dot(q,u);
      if (fabs(det) < 1.e-10f) continue;
      float f = 1.f / det;
      float x = dot(q,d) * f;
      if (x<0.f || x>1.f) continue;
      float3 s = cross(d,u);
      float y = dot(s,dir) * f;
      if (y<0.f || x+y>1.f) continue;
      float r = dot(s,v)*f;
      if (r<.00016f || r>=hit.distance) continue;
      hit.id = j;
      hit.distance = r;
      hit.uv = (float2)(x,y);
      if (shadow) return hit;
    }
  }
  return hit;
}

float3 point(Patch a, int index) {
  float2 span = (float2)(a.v.w,a.n.w)-1.f;
  float2 inset = fmin(.27f,.0038f/fmax(.00001f,(float2)(length(a.u.xyz),length(a.v.xyz))));
  float2 uv = (float2)(index % WIDTH,index / WIDTH) - (float2)(a.p.w,a.u.w);
  uv = select(clamp(uv/fmax(1.f,span),inset,1.f-inset),(float2).5f,span<.5f);
  // A seam cover on the bridge fascia stands 2 mm proud. Start rays
  // beyond flush finishes on architectural surfaces, but retain a small
  // bias on fine machined parts and single vertex samples.
  float2 size = (float2)(length(a.u.xyz),length(a.v.xyz));
  float2 pitch = size/fmax(1.f,span);
  float offset = clamp(.074f*fmin(pitch.x,pitch.y),.00056f,.00365f);
  offset = mix(offset,.0046f,smoothstep(.32f,.81f,fmin(size.x,size.y)));
  return a.p.xyz + uv.x*a.u.xyz + uv.y*a.v.xyz + offset*a.n.xyz;
}
float4 lampLight(WORLD, Lamp src, float3 p, float3 N, uint seed, int samples) {
  float3 d = src.centre.xyz - p;
  float r2 = dot(d,d), radius = src.centre.w, type = src.flux.w;
  if (r2 > 141.f || dot(d,N)<-radius || (type!=0.f && d.y<=0.f)) return (float4)0;
  int battery = type==3.f || type==-3.f;
  float2 offset = jitter(seed);
  float light = 0.f;
  // Even at the far wall a diffuser is wider than a narrow post. A
  // single visibility test leaves isolated dark pixels in the penumbra.
  int n = clamp((int)(samples * (radius * 9.f / fmax(1.f, r2) + .54f)),2, 4*samples);
  float3 axis = normalize(d);
  float3 X = normalize(cross(axis,fabs(axis.x)<.8f ? (float3)(1,0,0) : (float3)(0,1,0)));
  float3 Y = cross(axis,X);
  for (int i=0; i<n; i++) {
    float2 s = samplePair(i,n,offset);
    float2 q = disk(s)*radius;
    float3 travel = d + (type<0.f ?
      (float3)((s.x-.5f)*radius*2.f,0.f,(s.y-.5f)*(type==-1.f?.49f:.137f)) :
      type>0.f ? (float3)(q.x,0.f,q.y) : q.x*X+q.y*Y);
    float dist = length(travel);
    float3 ray = travel / fmax(dist,.001f);
    float shape = type==0.f ? 1.f : fmax(0.f,ray.y);
    if (type>=2.f) shape *= smoothstep(.42f,.88f,ray.y);
    float weight = shape*fmax(0.f,dot(N,ray));
    if (weight <= .00001f || dist < .0005f) continue;
    if (trace(nodes,count,mesh,p,ray,dist-.00066f,1).id<0)
      light += weight / (dist*dist + .42f*radius*radius + .001f);
  }
  float3 color = src.flux.xyz * (light * (1.f-smoothstep(79.f,141.f,r2)) / (float)n);
  return (float4)(color,battery ? lum(color)*.35f : 0.f);
}

// Beam follows the real frame and pitch. Only unblocked rays on the two
// roof rectangles admit sunlight, never the open ends of a cutaway flight.
float4 sun(WORLD, float3 p, float3 N, int samples, uint seed) {
  int east = p.x>19.f;
  float4 opening = east ? EAST_ROOF : FOAM_ROOF;
  float2 centre = opening.xy, bounds = opening.zw;
  float h = (east ? EAST_EAVES : FOAM_EAVES) - p.y;
  float2 slope = BEAM;
  if (h<.02f || any(fabs(p.xz + slope*h-centre)>bounds+.4f)) return (float4)0;
  float2 off = jitter(seed);
  int n = 2*samples;
  float sum = 0.f;
  for (int i=0; i<n; ++i) {
    float2 a = slope + SPREAD*disk(samplePair(i,n,off));
    float2 q = p.xz + h*a - centre;
    if (any(fabs(q)>bounds)) continue;
    float3 dir = normalize((float3)(a.x,1.f,a.y));
    float factor = fmax(0.f,dot(N,dir));
    if (factor<.001f || trace(nodes,count,mesh,p,dir,(h+1.1f)/dir.y,1).id>=0) continue;
    sum += factor*(.83f+.17f*native_cos(.49f*q.x-.44f*q.y));
  }
  return (float4)(1.31f,1.186f,.91f,.59f)*(sum/(float)n);
}

__kernel void direct(WORLD, __global const Patch *charts, __global const int *owner,
  __global const Lamp *lamps, int lightCount, int samples, __global float4 *output) {
  int i = get_global_id(0);
  if (owner[i]<0) { output[i] = (float4)0; return; }
  Patch a = charts[owner[i]];
  float3 p = point(a,i);
  float4 lux = sun(nodes,count,mesh,p,a.n.xyz,samples,i);
  for (int j=0;j<lightCount;++j) {
    float3 delta = lamps[j].centre.xyz-p;
    if (dot(delta,delta)>141.f) continue;
    lux += lampLight(nodes,count,mesh,lamps[j],p,a.n.xyz,i+1597*j,samples);
  }
  output[i] = fmin(lux,6.f);
}

// A white reference print scattered by the 4:3 aperture. The separate
// transfer coefficient follows the actual screen, masking and tier edges.
// This is used only while the projector is running.
__kernel void printLight(WORLD, __global const Patch *charts, __global const int *owner,
    __global const float *window, int samples, __global float4 *output) {
  int i=get_global_id(0);
  output[i]=(float4)0;
  if (owner[i]<0) return;
  Patch a=charts[owner[i]];
  float3 p=point(a,i), N=a.n.xyz;
  float3 pos=vload3(0,window);
  if(p.z<pos.z+.006f || p.z>-5.f || fabs(p.x)>10.6f || p.y<-.03f)return;
  float2 size=(float2)(window[3],window[4]);
  float2 offset=jitter(i+7703u);
  float L=0.f;
  for(int j=0;j<samples;j++){
    float2 xy=(samplePair(j,samples,offset)-.5f)*size;
    float3 ray=pos+(float3)(xy,0.f)-p;
    float dist=length(ray);
    ray/=dist;
    float weight=-ray.z*dot(ray,N);
    if(weight>0.f && trace(nodes,count,mesh,p,ray,dist-.001f,1).id<0)
      L+=weight/(dist*dist);
  }
  float irradiance=fmin(1.f,L*size.x*size.y/(PI*(float)samples));
  output[i]=(float4)(irradiance,irradiance,irradiance,0.f);
}

float2 unpack(float i) { int p=(int)i-1; return (float2)(p%WIDTH,p/WIDTH); }
float4 readLight(__global const float4 *field, Tri hit, float2 uv) {
  float x = 1.f-uv.x-uv.y;
  if (hit.a.w<0.f)
    return field[(int)(-hit.a.w)-1]*x + field[(int)(-hit.b.w)-1]*uv.x + field[(int)(-hit.c.w)-1]*uv.y;
  float2 a = unpack(hit.a.w), b = unpack(hit.b.w), c = unpack(hit.c.w);
  // A ray on an edge can overshoot by one ulp in the barycentric sum.
  // Keep all four loads inside the receiving chart, including 1 px rows
  // and charts touching the first/last address of the transport buffer.
  float2 lower=fmin(a,fmin(b,c)), upper=fmax(a,fmax(b,c));
  float2 px = clamp(a + uv.x*(b-a) + uv.y*(c-a),lower,upper);
  int2 pos = convert_int2(floor(px));
  float2 f = px-floor(px);
  int at = pos.x + pos.y*WIDTH;
  int dx = pos.x<(int)upper.x ? 1 : 0, dz = pos.y<(int)upper.y ? WIDTH : 0;
  return mix(mix(field[at],field[at+dx],f.x),mix(field[at+dz],field[at+dz+dx],f.x),f.y);
}
float4 radiance(Tri tri, float2 uv, float3 dir, __global const float4 *field, int reflected) {
  float3 tint = tri.tint.xyz;
  int tag = (int)tri.tint.w;
  if (tag==18) return (float4)(.432f,.746f,1.049f,.391f)*(.71f+.29f*fmax(0.f,dir.y));
  if (tag==17) return (float4)(tint,0.f);
  if (tag==15 || tag==55) return reflected ? (float4)(tint,0.f) : (float4)0;
  if (tri.a.w==0.f) return (float4)0;
  float4 incoming = readLight(field,tri,uv);
  return incoming * (float4)(tint,lum(tint));
}
__kernel void gather(WORLD, __global const Patch *charts, __global const int *owner,
  __global const float4 *directIllum, __global const float4 *field, __global float4 *output,
  int iteration, int samples) {
  int i = get_global_id(0);
  if (owner[i]<0) { output[i] = (float4)0; return; }
  Patch a = charts[owner[i]];
  float3 p = point(a,i), N = a.n.xyz;
  if(iteration<0 && (p.z>-.1f || fabs(p.x)>16.f || p.y<-.10f)){
    output[i]=(float4)0;
    return;
  }
  float3 X = normalize(cross(N, fabs(N.z)<.95f ? (float3)(0,0,1) : (float3)(1,0,0)));
  float3 Y = cross(N,X);
  float2 off = jitter(i + iteration*632521u);
  float4 sum = 0.f;
  float contact = 0.f;
  for (int j=0; j<samples; j++) {
    float2 q = samplePair(j,samples,off);
    float2 xy = disk(q);
    float3 dir = X*xy.x + Y*xy.y + N*sqrt(1.f-q.x);
    Hit hit = trace(nodes,count,mesh,p,dir,67.f,0);
    if (hit.id<0) continue;
    if(iteration<0 && mesh[hit.id].a.w==0.f)continue;
    sum += radiance(mesh[hit.id],hit.uv,dir,field,0);
    contact += fmax(0.f, 1.f-hit.distance*5.1f);
  }
  float ao = 1.f-contact*.29f / (float)samples;
  output[i] = (directIllum[i] + sum/(float)samples)*ao;
}

// Respect island boundaries and full-contrast shadow edges. Only low-amplitude
// Monte Carlo variation should be shared between adjacent surface samples.
__kernel void smoothField(__global const float4 *src, __global const int *owner,
  __global float4 *dst, int height) {
  int i = get_global_id(0);
  if (owner[i]<0) { dst[i] = (float4)0; return; }
  int x = i%WIDTH, y = i/WIDTH;
  float4 c = src[i], sum = c;
  float weights = 1.f;
  for (int oy=-1;oy<=1;oy++) for (int ox=-1;ox<=1;ox++) {
    int j = i+ox+oy*WIDTH;
    if (j==i || x+ox<0 || x+ox>=WIDTH || y+oy<0 || y+oy>=height || owner[j]!=owner[i]) continue;
    float4 e = src[j];
    float contrast = length(e-c)/(.021f+length(c));
    float w = (ox*oy==0?.83f:.57f)*(1.f-smoothstep(.08f,.47f,contrast));
    weights += w;
    sum += w*e;
  }
  dst[i] = sum/weights;
}

__kernel void probes(WORLD, __global const float4 *field,
  __global const float4 *centres, __global float4 *result, int width, int samples) {
  int i = get_global_id(0);
  int h = width/2;
  float3 p = centres[i/(width*h)].xyz;
  float4 sum = 0.f;
  float2 offset = jitter(i+106743u);
  for (int j=0;j<samples;j++) {
    float2 a = ((float2)(i%width,(i/width)%h)+samplePair(j,samples,offset))/(float2)(width,h);
    float x = (a.x-.5f)*2.f*PI, y = (a.y-.5f)*PI;
    float3 d = (float3)(native_cos(x)*native_cos(y), native_sin(y), native_sin(x)*native_cos(y));
    Hit hit = trace(nodes,count,mesh,p,d,73.f,0);
    if (hit.id >= 0) sum += radiance(mesh[hit.id],hit.uv,d,field,1);
  }
  result[i] = sum/(float)samples;
}
