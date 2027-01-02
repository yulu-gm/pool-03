// Diffuse transport on oriented charts, in linear colour. Run via bake/v7/bake.mjs.
// Surfaces and luminaire footprints come from the exact same authored survey as the client.
#include <algorithm>
#include <array>
#include <string>
#include <atomic>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
#include <chrono>
using namespace std;
using Clock=chrono::steady_clock;
constexpr float pi=3.14159265359f;
struct V{
  float x,y,z;
  float& operator[](int i){return (&x)[i];}
  float operator[](int i)const{return (&x)[i];}
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
  V operator/(float s)const{return *this*(1.f/s);}
  float dot(V a)const{return a.x*x+a.y*y+a.z*z;}
  V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
  float sq()const{return dot(*this);}
  V norm()const{return *this/sqrtf(max(1e-20f,sq()));}
  V absV()const{return {fabsf(x),fabsf(y),fabsf(z)};}
  float maxV()const{return max(x,max(y,z));}
};
#ifdef CIRCUIT_MAP
constexpr int banks=6;
#else
constexpr int banks=0;
#endif
// Carry the six fluorescents through every visibility test and bounce.
// Ratios use green because the fixtures' spectra are nearly neutral.
struct C{
  V rgb;float reserve;
  array<float,banks> mix;
#ifdef FIXED_SUN
  float returned=0; // primary caustic only. Its diffuse bounces are in RGB.
#endif
  C operator+(const C& b)const{
    C v{rgb+b.rgb,reserve+b.reserve,{}};
    for(int i=0;i<banks;i++)v.mix[i]=mix[i]+b.mix[i];
#ifdef FIXED_SUN
    v.returned=returned+b.returned;
#endif
    return v;
  }
  C operator*(float k)const{
    C v{rgb*k,reserve*k,{}};
    for(int i=0;i<banks;i++)v.mix[i]=mix[i]*k;
#ifdef FIXED_SUN
    v.returned=returned*k;
#endif
    return v;
  }
  C reflect(V a)const{
    C v{rgb*a,reserve*(a.x*.45f+a.y*.4f+a.z*.15f),{}};
    for(int i=0;i<banks;i++)v.mix[i]=mix[i]*a.y;
    return v;
  }
};
struct Patch{
  V p,u,v,n,albedo;
  float w,h; // half extents
  int x,y,nx,ny,mask;
};
// Optional multiple storeys live beyond the emitting window, separate
// from the interior BVH and from the six floats for the water plane.
struct Slab{V low,high;};
static_assert(sizeof(Slab)==24);
vector<vector<Slab>> canopies;
struct Light{
  V p,u,v,n,c,sun;
  float area,power;
  int circuit;
  float sunPower,left,right,top,bottom,level,bed;
  int bank()const{return circuit&255;}
  // A pure off-site disc has no local fluorescent/diffuse power. Keep
  // its colour consistent on the airborne, transmitted and return legs.
  bool remote()const{return (circuit&2048)!=0;}
  float angularRadius()const{return remote()?.00602f:.00465f;}
  V spectrum()const{return remote()?c:V{1.f,.92f,.755f};}
  // Intersect the finite-disc ray beyond the outside face of the
  // opening. Other layers need not be resident in the transport solve.
  static bool inWay(V entry,V d,V lo,V hi){
    float t0=.0f,t1=1.e9f;
    for(int j=0;j<3;j++){
      if(fabsf(d[j])<1.e-7f){
        if(entry[j]<lo[j]||entry[j]>hi[j])return false;
      }else{
        float a=(lo[j]-entry[j])/d[j],b=(hi[j]-entry[j])/d[j];
        t0=max(t0,min(a,b));t1=min(t1,max(a,b));
        if(t0>t1)return false;
      }
    }
    return true;
  }
  bool outsideBlocked(V entry,V d)const{
    if(circuit&65536){
      for(const Slab& s:canopies[circuit>>17])if(inWay(entry,d,s.low,s.high))return true;
    }
    return (circuit&32768)&&inWay(entry,d,{left,level,top},{right,bed,bottom});
  }
  float skyExposure(V entry,V d)const{
    // A pale rendered soffit at the far side of wired glass admits only
    // reflected daylight. Preserve the case of an unobstructed portal.
    return (circuit&65536)&&outsideBlocked(entry,d)?.34f:1.f;
  }
  bool covers(V q)const{
    // The distant disc is parallel across all receivers. Its reference
    // plane is a travel bound and never truncates the apparent diameter
    // on the outermost piers. The real openings still occlude every ray.
    return remote()||(fabsf(u.dot(q))<=u.sq()&&fabsf(v.dot(q))<=v.sq());
  }
  // Split the hemispherical output between a Lambertian return and
  // the prismatic lobe of the two tubes. With t=cos^2(theta),
  // integral_0^1 (0.14 + 2.58*t*t) dt = 1. No energy is added.
  float profile(float t)const{
    // Wide-angle lenses above the high-reflectance typing surfaces.
    // t = cos². The projected integral of t(1 - .85t) is 13/60.
    // Move flux into the shoulders without increasing input power.
    if(circuit&4096)return .115f+(53.1f/13.f)*t*(1.f-.85f*t);
    return circuit&256?.14f+2.58f*t*t:1.f;
  }
  // The pressed metal reflector stops short of the side walls of
  // the industrial batten. Keep more flux across the tubes than along
  // the ferrules. Cosine-weighted means of t² and t*y² over the unit
  // disk are 1/3 and 1/12 respectively. The integrated power stays 1.
  float falloff(float t,V delta,float r2)const{
    if(!(circuit&1024))return profile(t);
    // Rotating a kit by a quarter turn exchanges its aperture extents.
    const V axis=u.sq()<v.sq()?u:v;
    const float side=delta.dot(axis);
    return .20f+t*(2.16f*t+.96f*side*side/max(1.e-12f,axis.sq()*r2));
  }
  bool within(V p)const{
    return p.x>=left-.006f&&p.x<=right+.006f&&p.z>=top-.006f&&p.z<=bottom+.006f;
  }
  bool wet(V p)const{return level>bed&&p.y<level&&p.y>=bed-.012f&&within(p);}
};
static_assert(sizeof(Light)==112);
struct Bounds{
  V lo{1e8f,1e8f,1e8f},hi{-1e8f,-1e8f,-1e8f};
  void include(V p){for(int a=0;a<3;a++){lo[a]=min(lo[a],p[a]);hi[a]=max(hi[a],p[a]);}}
  bool test(V o,V inv,float far)const{
    const V a=(lo-o)*inv,b=(hi-o)*inv;
    const float start=max(max(min(a.x,b.x),min(a.y,b.y)),max(min(a.z,b.z),0.f));
    const float end=min(min(max(a.x,b.x),max(a.y,b.y)),min(max(a.z,b.z),far));
    return end>=start;
  }
};
struct Node{Bounds b;int first=0,last=0,left=0,right=0,axis=0;};
vector<Node> nodes;
vector<int> order;
vector<Patch> faces;
vector<Light> lights;
int width,height,samples,quality,threads;
// Visibility of a revolved profile, folded fabric or swept tube cannot
// be approximated by its bounding box. Use the triangle only for the ray
// hit and fetch the bounced colour from the corresponding oriented chart.
// Chart records and triangle records share the same spatial index.
bool loadCurves(FILE* file){
  int count;
  if(fread(&count,sizeof(int),1,file)!=1||count<0)return false;
  struct Triangle{int group,fixed;V a,b,c;};
  static_assert(sizeof(Triangle)==44);
  const int base=int(faces.size());
  faces.reserve(base+count);
  for(int i=0;i<count;i++){
    Triangle t;
    if(fread(&t,sizeof(t),1,file)!=1||t.group<0||t.group>base-6||t.fixed< -1||t.fixed>=6)return false;
    const V e=t.b-t.a,g=t.c-t.a,cross=e.cross(g);
    const float area=cross.sq();
    if(area<1.e-18f)continue;
    const V n=cross.norm(),mid=(t.a+t.b+t.c)/3;
    V half{};
    for(const V q:{t.a,t.b,t.c})for(int k=0;k<3;k++)half[k]=max(half[k],fabsf(q[k]-mid[k]));
    int face=t.group+t.fixed;
    if(t.fixed<0){
      float best=-1;
      for(int j=t.group;j<t.group+6;j++){
        const float c=faces[j].n.dot(n);
        if(c>best){best=c;face=j;}
      }
    }
    // The origin is the centroid, hence both coordinates are offset by
    // 1/3. The last vector holds the precomputed spatial half-size.
    faces.push_back({mid,g.cross(cross)/area,cross.cross(e)/area,n,half,0,0,face,t.group,0,0,7});
  }
  printf("%zu nondegenerate curve triangles\n",faces.size()-size_t(base));
  size_t before=faces.size();
  for(int i=0;i<base;i+=6){
    const int mode=faces[i].mask&24;
    if(!mode)continue;
    if(i>base-6||mode==24)return false;
    const V p=(faces[i].p+faces[i+1].p)*.5f,axis=faces[i+2].n;
    const float r=faces[i].w,h=faces[i].h;
    V half{r,r,r};
    if(mode==8)for(int j=0;j<3;j++)
      half[j]=h*fabsf(axis[j])+r*sqrtf(max(0.f,1-axis[j]*axis[j]));
    faces.push_back({p,{},{},axis,half,r,h,0,i,0,0,mode|3});
  }
  canopies.clear();
  for(auto& l:lights)if(l.circuit&65536){
    int n;
    if(canopies.size()>=16384||fread(&n,4,1,file)!=1||n<1||n>256)return false;
    l.circuit|=int(canopies.size())<<17;
    auto& mass=canopies.emplace_back(n);
    if(fread(mass.data(),sizeof(Slab),n,file)!=size_t(n))return false;
  }
  printf("%zu analytic cylinders and balls\n",faces.size()-before);
  return true;
}
int build(int l,int h){
  Node a;Bounds centers;
  for(int i=l;i<h;i++){
    const auto &f=faces[order[i]];
    V d=((f.mask&28)?f.albedo:f.u.absV()*f.w+f.v.absV()*f.h)+V{.0001f,.0001f,.0001f};
    a.b.include(f.p-d);a.b.include(f.p+d);centers.include(f.p);
  }
  int id=nodes.size();nodes.emplace_back();
  if(h-l<=6){a.first=l;a.last=h;}
  else{
    V size=centers.hi-centers.lo;
    int dim=size.x>size.y?0:1;
    if(size.z>size[dim])dim=2;
    int m=(h+l)/2;
    nth_element(order.begin()+l,order.begin()+m,order.begin()+h,[dim](int i,int j){return faces[i].p[dim]<faces[j].p[dim];});
    a.axis=dim;a.left=build(l,m);a.right=build(m,h);
  }
  nodes[id]=a;return id;
}
inline float inv(float v){return 1.f/(fabsf(v)>1e-10f?v:1e-10f);}
struct Hit{int id=-1;float t=80,u=0,v=0;};
template<bool any> inline Hit trace(V p,V d,float stop,int self){
  V r{inv(d.x),inv(d.y),inv(d.z)};
  Hit nearest{-1,stop};int stack[64],top=0;stack[top++]=0;
  while(top){
    const auto &node=nodes[stack[--top]];
    if(!node.b.test(p,r,nearest.t))continue;
    if(node.left){
      if(d[node.axis]>0){stack[top++]=node.right;stack[top++]=node.left;}
      else {stack[top++]=node.left;stack[top++]=node.right;}
      continue;
    }
    for(int j=node.first;j<node.last;j++){
      int i=order[j];
      if(i==self)continue;
      const auto &f=faces[i];const float den=f.n.dot(d);
      if(f.mask&24){
        // A round pipe occupies only pi/4 of its square proxy. Trace the
        // closest approach in the transverse plane, then test the end caps.
        // Reuse the projected colour on the chart nearest to the hit normal.
        if(self>=f.y&&self<f.y+6)continue;
        const bool cyl=f.mask&8;
        const V rel=p-f.p;
        const float rise=cyl?rel.dot(f.n):0,vel=cyl?den:0;
        const V o=rel-f.n*rise,a=d-f.n*vel;
        const float aa=a.sq(),limit=f.w*f.w;
        float t=nearest.t;
        V normal{};
        if(aa>.000000001f){
          const float centre=-o.dot(a)/aa;
          const float q=limit-(o+a*centre).sq();
          if(q>=0){
            const float entry=centre-sqrtf(q/aa);
            if(entry>.00015f&&entry<t&&fabsf(rise+entry*vel)<=f.h){
              t=entry;
              normal=o+a*t;
            }
          }
        }
        if(fabsf(vel)>.000002f){
          const float sign=vel>0?-1.f:1.f;
          const float cap=(sign*f.h-rise)/vel;
          if(cap>.00015f&&cap<t&&(o+a*cap).sq()<=limit){
            t=cap;normal=f.n*sign;
          }
        }
        if(t>=nearest.t)continue;
        if(any)return {f.y,t,0,0};
        int face=f.y;
        float best=-1;
        for(int j=f.y;j<f.y+6;j++){
          const float c=faces[j].n.dot(normal);
          if(c>best){best=c;face=j;}
        }
        const auto& chart=faces[face];
        const V coord=p+d*t-chart.p;
        const float u=(chart.mask&128)?
          chart.w*(4.f/pi)*atan2f(normal.dot(chart.u),best):coord.dot(chart.u);
        nearest={face,t,u,coord.dot(chart.v)};
        continue;
      }
      if(f.mask&4){
        // The surface may be a single sheet. Block the incoming ray on
        // either side, but allow the object to sample its own six charts.
        if((self>=f.y&&self<f.y+6)||fabsf(den)<.000002f)continue;
        const V offset=f.p-p;
        const float t=offset.dot(f.n)/den;
        if(t<=.00015f||t>=nearest.t)continue;
        const V v=d*t-offset;
        const float a=v.dot(f.u),b=v.dot(f.v);
        if(a<-.333339f||b<-.333339f||a+b>.333339f)continue;
        const Patch& chart=faces[f.x];
        const V q=p+d*t-chart.p;
        nearest={f.x,t,q.dot(chart.u),q.dot(chart.v)};
        if(any)return nearest;
        continue;
      }
      if(den>=-.000002f)continue;
      const V offset=f.p-p;
      const float t=offset.dot(f.n)/den;
      if(t<=.00015f||t>=nearest.t)continue;
      const V q=d*t-offset;
      const float u=q.dot(f.u);if(fabsf(u)>f.w+.00001f)continue;
      const float v=q.dot(f.v);if(fabsf(v)>f.h+.00001f)continue;
      nearest={i,t,u,v};if(any)return nearest;
    }
  }
  return nearest;
}
inline float fract(float v){return v-floorf(v);}
unsigned scramble(unsigned seed){seed=seed^(seed>>16);seed*=0x7feb352du;seed^=seed>>15;seed*=0x846ca68bu;return seed^(seed>>16);}
float rand01(unsigned n){return (scramble(n)&0x00ffffff)*5.96046447754e-8f;}
float coord(int k,int n,float radius){
  if(n<=1)return 0;
  return (float(k)/(n-1)*2-1)*max(.00001f,radius-min(.005f,radius*.125f));
}
inline V point(const Patch& f,int x,int y){
  return f.p+f.u*coord(x,f.nx,f.w)+f.v*coord(y,f.ny,f.h)+f.n*.0018f;
}
// Fold a side chart over the circular wall. Transport, the specular
// probe tracer and the client all use the same +/-45 degree domain.
// The end caps keep their ordinary planar coordinates.
inline Patch barrel(const Patch& f,int x){
  const float t=pi*.5f*(float(x)/(f.nx-1)-.5f);
  const float c=cosf(t),s=sinf(t);
  Patch g=f;
  g.n=f.n*c+f.u*s;
  g.u=f.u*c-f.n*s;
  g.p=f.p+(g.n-f.n)*f.w;
  return g;
}
inline V onBarrel(const Patch& g,int y){
  return g.p+g.v*coord(y,g.ny,g.h)+g.n*.0018f;
}
inline int offset(const Patch& f,int x,int y){return (f.y+y)*width+f.x+x;}
C lookup(const vector<C>& field,const Hit& h){
  const Patch& f=faces[h.id];
  float x=clamp(.5f+.5f*h.u/f.w,0.f,1.f)*(f.nx-1);
  float y=clamp(.5f+.5f*h.v/f.h,0.f,1.f)*(f.ny-1);
  int i=int(x),j=int(y),k=min(f.nx-1,i+1),l=min(f.ny-1,j+1);
  float a=x-i,b=y-j;
  return ((field[offset(f,i,j)]*(1-a)+field[offset(f,k,j)]*a)*(1-b)+
          (field[offset(f,i,l)]*(1-a)+field[offset(f,k,l)]*a)*b).reflect(f.albedo);
}
#ifdef FIXED_SUN
V firstSun{};
float solarScale=40;
float directionalScale(){
  bool disc=false;
  float peak=0;
  for(const auto& l:lights){
    if(l.sun.sq()<=.1f)continue; // Non-directional rows still carry the 3.15 default.
    disc=disc||l.remote();
    peak=max(peak,l.sunPower);
  }
  // A near-grazing lunar beam reaches the shallow bed at about 0.04.
  // Keep its penumbra in the signed channel without clipping a dry wall.
  return peak>3.175f?20:disc&&peak<=1.5875f?80:40;
}
#endif
// 03's windows see a fixed, clear water surface. The attenuated beam
// enters the diffuse solve, so its second and third bounces inherit the
// blue-green hue. Opaque treads, jambs and rails can obstruct either leg.
constexpr float eta=.7502f;
V transmit(V d){return {eta*d.x,sqrtf(max(0.f,1-eta*eta*(1-d.y*d.y))),eta*d.z};}
// A water aperture may specify the shallower filtered pool. Keep its
// diffuse sky and solar beam on the same spectrum as the return ray.
V poolFilter(float r,const Light& l){
  if(l.circuit&16384)return {expf(-.632f*r),expf(-.184f*r),expf(-.113f*r)};
  return {expf(-1.18f*r),expf(-.238f*r),expf(-.077f*r)};
}
inline float sqr(float f){return f*f;}
float pass(float a,float w){
  return 1-.5f*(sqr((a-eta*w)/(a+eta*w))+sqr((eta*a-w)/(eta*a+w)));
}
// For a finite aperture solve Snell along one horizontal line. Measure
// the spread of an infinitesimal cone in the entry plane (the ray fan
// has different radial and tangential magnification below the surface).
V skyThroughWater(V p,V n,V target,const Light& l,int id){
  const float h=l.level-p.y,H=target.y-l.level;
  if(H<=0)return {};
  const V dx={target.x-p.x,0,target.z-p.z};
  const float d=sqrtf(dx.sq());
  float r=min(d,eta*h*d/sqrtf(H*H+(1-eta*eta)*d*d));
  for(int i=0;i<4;i++){
    float a=d-r;
    const float q=sqrtf(H*H+(1-eta*eta)*a*a);
    r-=(r-eta*h*a/q)/(1+eta*h*H*H/(q*q*q));
  }
  const V origin=p+V{0,h,0}+dx*(r/max(1e-6f,d));
  if(!l.within(origin))return {};
  const float airLen=sqrtf((target-origin).sq()),wetLen=sqrtf((origin-p).sq());
  const V dir=(target-origin)/airLen,ray=(origin-p)/wetLen;
  const float face=ray.dot(n),back=-dir.dot(l.n);
  if(face<=0||back<=0)return {};
  if(trace<true>(origin,dir,airLen-.009f,id).id>=0||trace<true>(p,ray,wetLen,id).id>=0)return {};
  const float a=dir.y,w=ray.y;
  const float spread=(airLen+eta*wetLen)*(airLen/a+eta*wetLen*a/(w*w));
  const float flux=pass(a,w)*face*back/(w*spread+l.area*.177f);
  return poolFilter(wetLen,l)*(flux*l.skyExposure(target,dir));
}
#ifdef FIXED_SUN
// Integrate the reflection of the low sun over a narrow distribution of
// wave normals. Both the reflected segment and the window segment must
// be clear. A moving concentration pattern modulates only this energy.
float reflectedSun(V p,const Patch& f,const Light& l,int id,float su,float sv){
  if(l.level<=l.bed||p.y<=l.level||l.sun.y<=0)return 0;
  const V d=l.sun;
  if(f.n.dot(V{d.x,-d.y,d.z})<=-.137f)return 0;
  const int rays=quality>=8?76:quality?16:1;
  float result=0;
  for(int k=0;k<rays;k++){
    float a=fract(su+.618033989f*k)*2*pi;
    // A normal component has ~.03 RMS at this patch scale.
    float r=.063f*sqrtf((k+sv)/rays);
    const V n=V{r*cosf(a),1,r*sinf(a)}.norm();
    float slope=d.dot(n);
    V back=d-n*(2*slope);
    float face=back.dot(f.n);
    if(face<=0||back.y>-.025f)continue;
    float path=(l.level-p.y)/back.y;
    V q=p+back*path;
    if(!l.within(q))continue;
    float t=(q-l.p).dot(l.n)/max(.0001f,-d.dot(l.n));
    V prj=q+d*t-l.p;
    if(t<=0||!l.covers(prj)||l.outsideBlocked(q+d*t,d))continue;
    if(trace<true>(q,d,t-.009f,id).id>=0||trace<true>(p,back,path,id).id>=0)continue;
    float value=1-pass(slope,sqrtf(1-eta*eta*(1-slope*slope)));
    result+=value*face*min(1.75f,slope/(-back.y*n.y));
  }
  return result*l.sunPower/rays;
}
#endif
// Same two luminous surfaces as V6 wallLight. The three records keep the
// specular proxies at the two hoops and at the cone centre. For diffuse
// transport, sample only the front of the cloth or the visible bulb cap.
float pleatedLight(V p,V n,const Light& l,int id,float su,float sv){
  const float hem=l.left,crown=l.right,height=l.top,offset=l.bottom,r=l.level,h=l.bed;
  V d=l.p-p;
  const float dd=d.sq(),bound=sqrtf(hem*hem+.25f*height*height);
  if(dd>46.f||n.dot(d)<-bound||l.power<=0)return 0;
  const float rho=sqrtf(d.x*d.x+d.z*d.z);
  // Fine penumbrae at arm's length, fewer rays on the opposite wall.
  const int count=quality==0?1:dd<1.2f?8*quality:dd<4.f?2*quality:dd<12.f?max(4,quality/2):4;
  auto transfer=[&](V arm,float projected){
    const float incoming=arm.dot(n),r2=arm.sq();
    if(incoming<=0||projected<=0||r2<.000001f)return 0.f;
    const float distance=sqrtf(r2);
    return trace<true>(p,arm/distance,distance-.0006f,id).id<0?
      incoming*projected/(r2*r2):0.f;
  };
  float sum=0;
  if(fabsf(l.n.y)<.5f){
    // r + slope*y is constant. At every height the same azimuthal
    // interval is front-facing, including a full turn above the crown.
    const float slope=(hem-crown)/height,mean=.5f*(hem+crown);
    const float cutoff=mean+slope*d.y;
    if(cutoff>=rho)return 0;
    const float arc=cutoff<=-rho?pi:acosf(cutoff/rho);
    const V radial=rho>.000001f?V{-d.x/rho,0,-d.z/rho}:V{1,0,0};
    for(int k=0;k<count;k++){
      const float t=fract(su+(k+.5f)/count),angle=arc*(2*fract(sv+.61803399f*k)-1);
      const float a=cosf(angle),b=sinf(angle),radius=hem+(crown-hem)*t;
      const V across={a*radial.x-b*radial.z,0,b*radial.x+a*radial.z};
      const V ray=d+across*radius+V{0,(t-.5f)*height,0};
      const float lining=.32f+.68f*sinf(pi*t);
      sum+=lining*radius*transfer(ray,rho*a-cutoff);
    }
    sum*=.88f*arc/(pi*mean*sqrtf(1+slope*slope));
  }else{
    const float sign=l.n.y;
    if(d.y*sign>=0)return 0;
    const float lip=.5f*height*sign-offset,aperture=sqrtf(l.area)*.5f;
    d.y-=lip; // centre of glass, not the exit rectangle
    if(rho*(fabsf(lip)-h)>(aperture+r)*fabsf(d.y))return 0;
    // Undo the axial stretch. Sample a projected disk on the unit
    // sphere, then transform its area-normal back by the cofactor.
    const V eye={-d.x,-d.y*(r/h),-d.z};
    const float z=sqrtf(eye.sq()),disk=1-r*r/(z*z);
    const V axis=eye/z,U=axis.cross(fabsf(axis.y)<.99f?V{0,1,0}:V{1,0,0}).norm(),W=axis.cross(U);
    for(int k=0;k<count;k++){
      const float area=disk*fract(su+(k+.5f)/count),cosine=sqrtf(1-area);
      const float theta=2*pi*fract(sv+.61803399f*k);
      const V normal=axis*cosine+(U*cosf(theta)+W*sinf(theta))*sqrtf(area);
      const V glass=normal*V{r,h,r},ray=d+glass;
      const V edge=glass-ray*((glass.y-lip)/ray.y);
      if(edge.x*edge.x+edge.z*edge.z>aperture*aperture)continue;
      // -ray dot (nx,ny*r/h,nz) / cosine cancels the disk PDF.
      sum+=transfer(ray,z-r/cosine);
    }
    sum*=.89f*disk;
  }
  return min(9.f,5.7f*l.power*sum/count);
}
// Procedural luminaires may be shadowed by the walking photographer.
// Only actual direct light is eligible. Keep two independent contributions
// after visibility, angular falloff, colour and housing attenuation.
struct PrincipalLights {
  int a=0,b=0,emergency=0;
  float x=0,y=0,standby=0;
  void add(int index,V rgb){
    const float v=rgb.dot({.228f,.682f,.09f});
    if(v>x){b=a;y=x;a=index+1;x=v;}
    else if(v>y){b=index+1;y=v;}
  }
};
C direct(V p,const Patch& f,const vector<int>& candidates,int id,int seed,PrincipalLights* brightest=nullptr){
  C out={};
  for(int lid:candidates){
    const Light& l=lights[lid];
    const unsigned key=unsigned(seed)^(unsigned(lid)*0x99e3779bu);
    const float su=rand01(key),sv=rand01(key^11748);
    const V to=l.p-p;float side=to.dot(f.n),back=-to.dot(l.n),dd=to.sq();
    if(l.circuit&512){
      const V visible=l.c*pleatedLight(p,f.n,l,id,su,sv);
      if(brightest)brightest->add(lid,visible);
      out.rgb=out.rgb+visible;
      continue;
    }
    if(back<.0001f)continue;
    const bool wet=l.wet(p);
    // A 66 mm louvre leaves only a few texels per opening even on the
    // close-view charts. Integrate the finite disc and diffuse opening
    // independently, preserving the real penumbra at each distance.
    const bool fine=(f.mask&512)&&quality>=8&&l.sun.sq()>.1f;
#ifdef FIXED_SUN
    if((f.mask&96)&&l.level>l.bed&&l.sunPower>0){
      float back=reflectedSun(p,f,l,id,su,sv);
      out.rgb=out.rgb+l.spectrum()*back;
      out.returned+=back;
    }
#endif
    if(l.sun.sq()>.1f&&l.sunPower>0){
      const V axis=wet?transmit(l.sun):l.sun;
      const float cosSun=axis.dot(f.n),den=-l.sun.dot(l.n);
      if(cosSun>.001f&&den>.01f){
        const int rays=fine?64:quality>=8?16:quality?4:1;
        const V A=l.sun.cross(V{0,0,1}).norm(),B=l.sun.cross(A);
        const float du=min(.055f,f.w/max(1,f.nx-1)),dv=min(.055f,f.h/max(1,f.ny-1));
        int unblocked=0;
        for(int k=0;k<rays;k++){
          const float r=l.angularRadius()*sqrtf((k+.5f)/rays),angle=(su+k*.61803399f)*2*pi;
          const V dir=l.sun+A*(r*cosf(angle))+B*(r*sinf(angle));
          V o=p+f.u*((2*fract(sv+.754877666f*k)-1)*du)+f.v*((2*fract(su+.56984029f*k)-1)*dv);
          // A jittered texel on a reveal can begin beyond the ceiling,
          // or inside the next tile's pier, looking through a backface.
          // Only a finite patch which is reachable from its centre can
          // admit distant light. Keep sampling the disc at clipped edges.
          if(l.remote()){
            const V local=o-f.p,jitter=o-p;
            const float span=sqrtf(jitter.sq());
            if(fabsf(local.dot(f.u))>=f.w||fabsf(local.dot(f.v))>=f.h||
              (span>.00015f&&trace<true>(p,jitter/span,span+.0002f,id).id>=0))o=p;
          }
          const V under=wet?transmit(dir.norm()):dir;
          const float path=wet?max(0.f,l.level-o.y)/under.y:0;
          const V entry=o+under*path;
          if(wet&&!l.within(entry))continue;
          const float t=(entry-l.p).dot(l.n)/max(.0001f,-dir.dot(l.n));
          const V prj=entry+dir*t-l.p;
          if(t<=0||!l.covers(prj)||l.outsideBlocked(entry+dir*t,dir))continue;
          if(trace<true>(entry,dir,t-.009f,id).id>=0)continue;
          if(!wet||trace<true>(o,under,path,id).id<0)unblocked++;
        }
        float beam=cosSun*l.sunPower*unblocked/rays;
        V spectrum=l.spectrum();
        if(wet){
          beam*=pass(l.sun.y,axis.y)*l.sun.y/axis.y;
          spectrum=spectrum*poolFilter((l.level-p.y)/axis.y,l);
        }
        out.rgb=out.rgb+spectrum*beam;
#ifdef FIXED_SUN
        // Only a direct hit casts an operator shadow. The two independent
        // rooms have disjoint portals and are distinguished by their sign.
        out.reserve+=(firstSun.dot(l.sun)>.99999f?1.f:-1.f)*beam;
#endif
      }
    }
    if((!wet&&side+fabsf(l.u.dot(f.n))+fabsf(l.v.dot(f.n))<=0)||l.power<=0)continue;
    const float range=dd+.27f*l.area;
    const float estimate=l.power*back*(max(side,0.f)+.12f)/(range*range+.0001f);
    if(!wet&&estimate<.00042f)continue;
    int n=quality==0?1:estimate>.025f?quality:(estimate>.004f?max(2,quality/2):min(4,max(1,quality/5)));
    if(l.area>3)n=min(48,n*3);
    if(l.area<.018f)n=min(n,3);
    if(fine)n=max(96,n*4);
    if(wet){
      V fill{};
      if(quality>0)n=max(16,n);
      for(int k=0;k<n;k++){
        const V q=l.p+l.u*(n==1?0:2*fract(su+.754877666f*k)-1)+l.v*(n==1?0:2*fract(sv+.56984029f*k)-1);
        fill=fill+skyThroughWater(p,f.n,q,l,id);
      }
      out.rgb=out.rgb+l.c*fill*(5.7f*l.power/n);
      continue;
    }
    const int first=n;int visible=0;float sum=0;
    for(int k=0;k<n;k++){
      const V delta=to+l.u*(n==1?0:2*fract(su+.754877666f*k)-1)+l.v*(n==1?0:2*fract(sv+.56984029f*k)-1);
      const float cosP=f.n.dot(delta);if(cosP<=0)continue;
      const float r2=delta.sq(),r=sqrtf(r2),lobe=cosP*back/(r2*max(.025f,r2+l.area*.177f)+1e-6f);
      if(trace<true>(p,delta/r,r-min(.009f,r*.17f),id).id<0){sum+=lobe*l.falloff(back*back/r2,delta,r2)*l.skyExposure(p+delta,delta);visible++;}
      if(k==first-1&&quality>=8&&visible>0&&visible<first)n=max(first,min(48,quality*2));
    }
    const float incident=min(9.f,sum*5.7f*l.power/n);
#ifndef FIXED_SUN
    if(l.bank()==7){
      out.reserve+=incident;
      if(brightest&&!(l.circuit&8192)&&l.area<4.f&&incident>brightest->standby){
        brightest->emergency=lid+1;brightest->standby=incident;
      }
    }
    else
#endif
    {
      if(brightest&&!l.remote()&&l.sun.sq()<.1f&&l.area<4.f&&!(l.circuit&8192))brightest->add(lid,l.c*incident);
      out.rgb=out.rgb+l.c*incident;
      if(l.bank()>0&&l.bank()<=banks)out.mix[l.bank()-1]+=incident*l.c.y;
    }
  }
  return out;
}
struct Tile {int face,y,rows;};
vector<Tile> tiles;
template<class F> void parallel(int n,F fn){
  vector<thread> pool;atomic<int> next{0};
  for(int j=0;j<threads;j++)pool.emplace_back([&]{
    for(;;){int i=next.fetch_add(1,memory_order_relaxed);if(i>=n)break;fn(i);}
  });
  for(auto& t:pool)t.join();
}
#ifdef FIXED_SUN
// Re-solve the beam on the ceramic bed, in physical centimetres rather
// than on the coarser diffuse charts. The fourth byte of the folded strip
// has no receivers. Keep clear of the WebP zero-alpha sentinel.
// The sky term and all interreflections stay in the diffuse solution.
float bedSun(V p,const vector<const Light*>& windows,V axis,V A,V B,float radius,
             int samples,float su,float sv,float dx,float dz){
  const Light& first=*windows.front();
  float energy=0;
  for(int k=0;k<samples;k++){
    const float r=radius*sqrtf((k+.5f)/samples),a=(su+k*.61803399f)*2*pi;
    const V d=(axis+A*(r*cosf(a))+B*(r*sinf(a))).norm(),under=transmit(d);
    const V start=p+V{dx*(fract(sv+.754877666f*k)-.5f),.0015f,dz*(fract(su+.56984029f*k)-.5f)};
    const float path=(first.level-start.y)/under.y;
    const V entry=start+under*path;
    if(!first.within(entry))continue;
    for(const Light* ptr:windows){
      const Light& l=*ptr;
      const float den=-d.dot(l.n);
      if(den<.001f||l.sunPower<=0)continue;
      const float t=(entry-l.p).dot(l.n)/den;
      const V exit=entry+d*t;
      if(t<.009f||!l.covers(exit-l.p)||l.outsideBlocked(exit,d))continue;
      if(trace<true>(entry,d,t-.009f,-1).id>=0||trace<true>(start,under,path,-1).id>=0)continue;
      energy+=l.sunPower*d.y*pass(d.y,under.y);
      break;
    }
  }
  return energy/samples;
}
// Lay out the horizontal water surface in the two free channels of the
// reflected-sun band. Keep the same aspect and coverage in physical metres
// at the three folds. Independent gutters copy the adjacent strip's samples.
// G = visible fraction of the solar disc. B = sqrt of the diffuse, transmitted
// view factor of the sky, cosine-weighted in air. Neither includes a colour
// grade, the attenuation along the camera path, or a wall's irradiance.
void waterApertures(vector<unsigned char>& out,int rows){
  constexpr int stride=512,cols=stride-2,strip=80,high=4*strip;
  if(rows<strip+2||width!=4*stride)return;
  vector<const Light*> windows;
  for(const Light& l:lights)if(l.level>l.bed&&l.sun.y>.0f)windows.push_back(&l);
  if(windows.empty())return;
  const Light& box=*windows.front();
  float radius=.00465f;
  for(const auto* l:windows)if(l->sunPower>0)radius=l->angularRadius();
  const V axis=box.sun, A=axis.cross(fabsf(axis.z)>.99f?V{1,0,0}:V{0,0,1}).norm(),B=axis.cross(A);
  const int rays=quality>=8?24:quality?6:1;
  const float dx=(box.right-box.left)/cols,dz=(box.bottom-box.top)/high;
  const bool clearBed=(box.circuit&16384)!=0;
  vector<float> beam(high*cols),sky(high*cols),floorBeam(clearBed?high*cols:0);
  parallel(high,[&](int j){
    for(int i=0;i<cols;i++){
      const int index=i+cols*j;
      const float su=rand01(index+461651u),sv=rand01(index+911u);
      const V p={box.left+dx*(i+.5f),box.level,box.top+dz*(j+.5f)};
      float fill=0;
      int visible=0;
      for(int k=0;k<rays;k++){
        const float r=radius*sqrtf((k+.5f)/rays),a=(su+k*.61803399f)*2*pi;
        const V d=axis+A*(r*cosf(a))+B*(r*sinf(a));
        const V o=p+V{dx*(fract(sv+.754877666f*k)-.5f),0,dz*(fract(su+.56984029f*k)-.5f)};
        bool hit=false;
        for(const auto* win:windows){
          const Light& l=*win;
          const float t=(o-l.p).dot(l.n)/max(.0001f,-d.dot(l.n));
          const V q=o+d*t-l.p;
          if(!hit&&l.sunPower>0&&t>.009f&&l.covers(q)&&!l.outsideBlocked(o+d*t,d))
            hit=trace<true>(o,d,t-.009f,-1).id<0;
          // A separate off-site disc supplies only the direct beam.
          // A finite portal with sunPower=0 supplies only the sky term.
          if(l.remote())continue;
          const V skyRay=l.p+l.u*(2*fract(su+(k+.5f)/rays)-1)+l.v*(2*fract(sv+.61803399f*k)-1)-p;
          const float rr=skyRay.sq(),len=sqrtf(rr);
          if(skyRay.y<=0||len<.01f)continue;
          const V ray=skyRay/len;
          const float cosLight=-ray.dot(l.n);
          if(cosLight>0&&trace<true>(p,ray,len-.009f,-1).id<0)
            fill+=l.skyExposure(p+skyRay,ray)*pass(ray.y,transmit(ray).y)*ray.y*cosLight*l.area/rr;
        }
        visible+=hit;
      }
      if(clearBed)
        floorBeam[index]=bedSun({p.x,box.bed,p.z},windows,axis,A,B,radius,2*rays,su,sv,dx,dz);
      beam[index]=float(visible)/rays;
      sky[index]=fill/(pi*rays);
    }
  });
  // The sky spans several metres. Filter only its Monte Carlo noise, never
  // smear a glazing bar across the entry field of the direct beam.
  parallel(4,[&](int band){
    for(int y=0;y<strip+2;y++)for(int x=0;x<stride;x++){
      const int i=clamp(x-1,0,cols-1),j=clamp(y-1+band*strip,0,high-1);
      const int dest=4*(width*(height-rows+y)+band*stride+x);
      float avg=0;
      for(int v=-2;v<=2;v++)for(int u=-2;u<=2;u++)
        avg+=sky[clamp(i+u,0,cols-1)+cols*clamp(j+v,0,high-1)]*((3-abs(u))*(3-abs(v)));
      out[dest+1]=int(255*beam[i+cols*j]+.5f);
      out[dest+2]=min(255,int(255*sqrtf(avg/81)+.5f));
      if(clearBed)out[dest+3]=1+min(254,int(254*floorBeam[i+cols*j]+.5f));
    }
  });
}
#endif
void joinBarrels(vector<C>& dest){
  // Adjacent quadrants share their last and first angular samples.
  // Equalise their independently stratified estimates before the
  // next diffuse pass looks up a hit from either side of a seam.
  for(size_t i=0;i<faces.size();i+=6){
    if(!(faces[i].mask&128))continue;
    constexpr int rim[]={0,5,1,4,0};
    for(int j=0;j<4;j++){
      auto& a=faces[i+rim[j]];
      auto& b=faces[i+rim[j+1]];
      assert(a.ny==b.ny&&(b.mask&128));
      for(int y=0;y<a.ny;y++){
        C &last=dest[offset(a,a.nx-1,y)], &first=dest[offset(b,0,y)];
        first=last=(first+last)*.5f;
      }
    }
  }
}
// A partition ends on the grid inside a perpendicular wall. A ray
// starting in the solid can exit a back face into the next circuit.
// Pad the buried texels with the nearest exposed samples on this same
// chart, carrying all six lamp weights and both irradiances together.
struct Divider{
  V center,extent,axis[3],radius;
  bool overlaps(V p,V r)const{
    const V d=(p-center).absV(),e=extent+r;
    return d.x<e.x&&d.y<e.y&&d.z<e.z;
  }
  bool covers(V p)const{
    const V d=p-center;
    for(int k=0;k<3;k++)if(fabsf(axis[k].dot(d))>=radius[k]-.00005f)return false;
    return true;
  }
};
vector<pair<int,int>> gutters;
void markGutters(int charts){
  gutters.clear();
  vector<Divider> walls;
  for(int i=0;i<charts;i+=6)if(faces[i].mask&256){
    Divider b{};
    b.center=(faces[i].p+faces[i+1].p)*.5f;
    for(int k=0;k<3;k++){
      const Patch& side=faces[i+2*k];
      b.axis[k]=side.n;
      b.radius[k]=side.n.dot(side.p-b.center);
      b.extent=b.extent+side.n.absV()*b.radius[k];
    }
    walls.push_back(b);
  }
  if(walls.empty())return;
  vector<int> donor,front;
  vector<const Divider*> candidates;
  for(int i=0;i<charts;i++){
    const Patch& f=faces[i];
    if((f.mask&(2|8|16|128))||f.nx*f.ny==1)continue;
    const V p=f.p+f.n*.0018f,r=f.u.absV()*f.w+f.v.absV()*f.h;
    candidates.clear();
    for(const auto& wall:walls)if(wall.overlaps(p,r))candidates.push_back(&wall);
    if(candidates.empty())continue;
    const int count=f.nx*f.ny;
    donor.assign(count,-1);
    front.clear();
    for(int j=0;j<count;j++){
      const V sample=point(f,j%f.nx,j/f.nx);
      bool blocked=false;
      for(const auto* w:candidates)if(w->covers(sample)){blocked=true;break;}
      if(!blocked){donor[j]=j;front.push_back(j);}
    }
    if(front.empty()||front.size()==size_t(count))continue;
    // Flood from every exposed sample. Every final donor is exposed,
    // so no two sides can copy an already padded value.
    for(size_t head=0;head<front.size();head++){
      const int j=front[head],x=j%f.nx;
      auto reach=[&](int k){
        if(donor[k]>=0)return;
        donor[k]=donor[j];front.push_back(k);
        const int d=donor[k];
        gutters.emplace_back(offset(f,k%f.nx,k/f.nx),offset(f,d%f.nx,d/f.nx));
      };
      if(x)reach(j-1);
      if(x+1<f.nx)reach(j+1);
      if(j>=f.nx)reach(j-f.nx);
      if(j+f.nx<count)reach(j+f.nx);
    }
  }
}
void padGutters(vector<C>& field){
  for(const auto& pair:gutters)field[pair.first]=field[pair.second];
}
void filter(vector<C>& src,vector<C>& dest,bool directPass){
  padGutters(src);
  parallel(tiles.size(),[&](int j){
    const auto t=tiles[j];auto& f=faces[t.face];
    for(int y=t.y;y<t.y+t.rows;y++)for(int x=0;x<f.nx;x++){
      const int index=offset(f,x,y);const C v=src[index];
      C sum=v*4.f;float weights=4;
      for(int b=max(y-1,0);b<=min(y+1,f.ny-1);b++)for(int a=max(x-1,0);a<=min(x+1,f.nx-1);a++){
        if(a==x&&b==y)continue;
        C z=src[offset(f,a,b)];
        const float diff=fabsf(v.rgb.y-z.rgb.y)/(.018f+v.rgb.y+z.rgb.y);
        float w=(a==x||b==y?2:1)/(1+diff*diff*(directPass?46.f:5.f));
        sum=sum+z*w;weights+=w;
      }
      dest[index]=sum*(1.f/weights);
    }
  });
  joinBarrels(dest);
  padGutters(dest);
}
#ifndef POOL_CAPTURE
int main(int argc,char**argv){
  auto start=Clock::now();
  if(argc!=4)return 2;
  FILE* file=fopen(argv[1],"rb");if(!file)return 3;
  int header[4];if(fread(header,sizeof(int),4,file)!=4)return 4;
  width=header[0];height=header[1];faces.resize(header[2]);lights.resize(header[3]);
  if(fread(faces.data(),sizeof(Patch),faces.size(),file)!=faces.size()||fread(lights.data(),sizeof(Light),lights.size(),file)!=lights.size())return 5;
  if(!loadCurves(file))return 9;
  fclose(file);
#ifdef FIXED_SUN
  for(const auto& l:lights)if(l.sun.sq()>.1f){firstSun=l.sun;break;}
  solarScale=directionalScale();
#endif
  quality=atoi(argv[3]);samples=quality==0?5:quality*5;
  threads=min(8,max(2,int(thread::hardware_concurrency())-2));
  if(getenv("POOL_JOBS"))threads=max(1,atoi(getenv("POOL_JOBS")));
  auto info=[&](const char* step){printf("%5.1fs %s\n",chrono::duration<double>(Clock::now()-start).count(),step);fflush(stdout);};
  size_t work=0;
  for(int i=0;i<int(faces.size());i++){
    auto& f=faces[i];if(f.mask&1)order.push_back(i);
    if(f.mask&2)continue;
    int rows=max(1,80/f.nx);
    for(int y=0;y<f.ny;y+=rows)tiles.push_back({i,y,min(rows,f.ny-y)});
    work+=f.nx*f.ny;
  }
  markGutters(header[2]);
  if(!gutters.empty())printf("%zu partition edge samples\n",gutters.size());
  build(0,order.size());
  printf("%d x %d, %zu surface samples, %zu faces, %zu lights, %d threads\n",width,height,work,order.size(),lights.size(),threads);info("indexed");
  const size_t size=width*height;
  vector<C> field(size),raw(size),bounce(size);
  vector<vector<int>> candidates(faces.size());
  for(int i=0;i<int(faces.size());i++){
    const auto& f=faces[i];if(f.mask&2)continue;
    for(int j=0;j<int(lights.size());j++){
      const auto& l=lights[j];const V v=l.p-f.p;
      if(l.sun.sq()<.1f&&((!(f.mask&128)&&f.n.dot(v)+fabsf(l.u.dot(f.n))+fabsf(l.v.dot(f.n))<.0001f)||
          v.sq()>powf(12+f.w+f.h+sqrtf(l.area)+2*sqrtf(l.power),2)))continue;
      candidates[i].push_back(j);
    }
  }
  parallel(tiles.size(),[&](int j){
    auto t=tiles[j];auto &f=faces[t.face];
    for(int y=t.y;y<t.y+t.rows;y++)for(int x=0;x<f.nx;x++){
      int i=offset(f,x,y);
      if(f.mask&128){
        const Patch g=barrel(f,x);
        raw[i]=direct(onBarrel(g,y),g,candidates[t.face],t.face,i);
      }else raw[i]=direct(point(f,x,y),f,candidates[t.face],t.face,i);
    }
  });
  filter(raw,field,true);info("area lights + shadows");
  // Jacobi iterations with cosine-weighted directions. Store the previous
  // irradiance before each update. No thread reads a partially updated patch.
  vector<C> directLight=field;
  vector<V> hemisphere;
  for(int i=0;i<samples;i++){
    const float t=(i+.5f)/samples,a=i*2.39996323f;
    hemisphere.push_back({sqrtf(t)*cosf(a),sqrtf(t)*sinf(a),sqrtf(1-t)});
  }
  for(int pass=0;pass<(quality<2?1:quality<8?2:3);pass++){
    fill(raw.begin(),raw.end(),C{});
    parallel(tiles.size(),[&](int j){
      const auto t=tiles[j];auto &f=faces[t.face];
      for(int y=t.y;y<t.y+t.rows;y++)for(int x=0;x<f.nx;x++){
        const int i=offset(f,x,y);
        const Patch g=(f.mask&128)?barrel(f,x):f;
        V p=(f.mask&128)?onBarrel(g,y):point(f,x,y);
        float a=2*pi*rand01(i^150031^(pass*14773));V u=g.u*cosf(a)+g.v*sinf(a),v=g.n.cross(u);
        C gather={};
        for(auto d:hemisphere){
          auto hit=trace<false>(p,u*d.x+v*d.y+g.n*d.z,50.f,t.face);
          if(hit.id<0)continue;
          const float contact=.24f+.76f*min(1.f,hit.t*12.f);
          gather=gather+lookup(field,hit)*contact;
        }
        raw[i]=gather*(1.f/samples);
      }
    });
    filter(raw,bounce,false);
    if(quality>0){filter(bounce,raw,false);bounce.swap(raw);}
    if(quality>8){filter(bounce,raw,false);bounce.swap(raw);}
    for(size_t i=0;i<size;i++)field[i]=directLight[i]+bounce[i];
    info("diffuse bounce");
  }
  vector<unsigned char> out(size*4);
  auto code=[](float f){return (unsigned char)clamp(int(sqrtf(max(f,0.f))*100.f+.5f),0,255);};
  for(size_t i=0;i<size;i++){
    auto c=field[i];
    for(int k=0;k<3;k++)out[i*4+k]=code(c.rgb[k]);
#ifdef FIXED_SUN
    // Retain all three diffuse bounces in RGB. Store the direct scalar
    // irradiance in alpha. If a fixed water plane is present, a second
    // sparse band holds redirected sunlight without another texture binding.
    // Zero alpha is avoided because WebP drops RGB for transparent texels.
    out[i*4+3]=128+clamp(int(lroundf(directLight[i].reserve*solarScale)),-127,127);
#else
    out[i*4+3]=min(255,int(code(c.reserve*2))+32);
#endif
  }
#ifdef FIXED_SUN
  int rows=0;
  for(const auto& f:faces)if(f.mask&32)rows=max(rows,f.y+f.ny);
  if(rows>0){
    assert(2*rows<height);
    for(int i=0;i<rows*width;i++){
      int dest=i+(height-rows)*width;
      out[4*dest]=code(directLight[i].returned);
    }
    waterApertures(out,rows);
  }
#endif
  FILE* dst=fopen(argv[2],"wb");if(!dst)return 6;
  fwrite(out.data(),1,out.size(),dst);fclose(dst);
#ifdef CIRCUIT_MAP
  vector<unsigned char> mask(size*8,0);
  for(int y=0;y<height;y++)for(int x=0;x<width;x++){
    const auto& c=field[y*width+x];
    for(int j=0;j<2;j++){
      size_t index=4*((2*y+j)*width+x);
      for(int k=0;k<3;k++){
        const float ratio=c.mix[3*j+k]/max(.003f,c.rgb.y);
        mask[index+k]=clamp(int(ratio*255.f+.5f),0,255);
      }
      mask[index+3]=255;
    }
  }
  dst=fopen((string(argv[2])+".circuit").c_str(),"wb");if(!dst)return 7;
  fwrite(mask.data(),1,mask.size(),dst);fclose(dst);
#endif
  info("encoded");
}
#endif
