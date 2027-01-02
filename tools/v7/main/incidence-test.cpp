// Differentiate a receiver against reference radiance, independent of
// texture decoding and of the approximation in the fragment shader.
#define POOL_DERIVATIVE_TEST
#include "../../../bake/v7/oblique.cpp"
#include <cassert>
int main(){
  quality=14;
  Patch f{};f.n={0,0,1};f.u={1,0,0};f.v={0,1,0};
  f.albedo={1,1,1};f.w=f.h=.5;f.nx=f.ny=2;f.mask=1;
  faces={f};order={0};build(0,1);
  Light l{};l.c={1,1,1};l.n={0,0,-1};l.power=.53f;l.area=.0001f;
  const V p=f.n*.0018f;
  const vector<int> fixed{0};
  float worst=0,encoded=0;
  int steps=0;
  for(int i=-8;i<=8;i++)for(int j=-9;j<=9;j++){
    l.p=V{i*.21f,j*.201f,1.65f}+p;
    lights={l};
    float e=direct(p,f,fixed,0,173).rgb.dot(luma);
    V m=moment(p,f,fixed,0,173,e);
    V coded{};
    for(int k=0;k<3;k++)coded[k]=roundf(12*m[k])/12;
    for(int a=0;a<32;a++){
      float theta=2*pi*a/32;
      Patch g=f;
      g.n=(f.n+f.u*(.116f*cosf(theta))+f.v*(.116f*sinf(theta))).norm();
      float exact=(direct(p,g,fixed,0,173).rgb.dot(luma)-e)/(e+.014f);
      const V delta=g.n-f.n;
      worst=max(worst,fabsf(m.dot(delta)-exact));
      encoded=max(encoded,fabsf(coded.dot(delta)-exact));
      steps++;
    }
  }
  printf("%d normal changes, exact cosine error %.6f, quantised %.6f\n",steps,worst,encoded);
  assert(worst<.001f&&encoded<.0074f);
  // A uniformly bright enclosing plane cancels the two tangent directions.
  // Reverse a linear ramp on that plane to reverse the derivative alone.
  width=height=2;
  field.resize(4);
  Patch sky=f;sky.p={0,0,1};sky.n=f.n*(-1);sky.w=sky.h=8;
  nodes.clear();faces={sky};order={0};build(0,1);
  const vector<int> none{};
  auto indirect=[&](int seed,float slope){
    for(int i=0;i<4;i++)field[i].rgb=l.c*(1+(i%2?1:-1)*slope);
    return moment(p,f,none,-1,seed,1.f);
  };
  V mean{};
  for(int s=0;s<512;s++){
    assert(indirect(s,0).sq()<1e-10f);
    V a=indirect(s,.9f),b=indirect(s,-.9f);
    assert((a+b).sq()<1e-9f&&a.x>0&&b.x<0);
    mean=mean+a*(1.f/512);
  }
  printf("1536 diffuse ramps, mean %.5f %.5f %.5f\n",mean.x,mean.y,mean.z);
  assert(mean.x>.159f&&mean.x<.255f&&fabsf(mean.y)<.011f&&fabsf(mean.z)<1e-6f);
  // Reuse the same wall as a fully occluding barrier. All light must go.
  for(auto& t:field)t.rgb={};
  assert(moment(p,f,fixed,-1,123,0.f).sq()==0);
}
