// An independent ideal horizontal plane, single small aperture, and opaque
// card. Move the same card above, below and beside the specular point.
#define FIXED_SUN
#define POOL_CAPTURE
#include "../../../bake/v7/transport.cpp"
void block(V p,float w=.22f){
  Patch card{};
  card.p=p;card.n={0,0,-1};card.u={-1,0,0};card.v={0,1,0};
  card.w=card.h=w;card.mask=1;
  faces={card};nodes.clear();order={0};
  build(0,1);
}
float fresnel(float a,float b){
  float s=atan2f(sqrtf(1-a*a),a),w=atan2f(sqrtf(1-b*b),b);
  return .5f*(sqr(sinf(s-w)/sinf(s+w))+sqr(tanf(s-w)/tanf(s+w)));
}
int main(){
  Light l{};
  l.n={0,0,-1};l.u={.31,0,0};l.v={0,.31,0};l.sunPower=5.55;
  l.left=l.top=-20;l.right=l.bottom=20;l.level=0;l.bed=-2.1f;
  l.area=4*sqrtf(l.u.sq()*l.v.sq());
  Patch tile{};tile.n={0,1,0};
  const V p={0,-1.45f,0};
  quality=22;
  int count=0;
  for(int i=0;i<70;i++)for(int j=0;j<31;j++){
    float angle=.19f+.015f*i,azimuth=.025f*j;
    float wet=asinf(.7502f*sinf(angle));
    V a={sinf(angle)*sinf(azimuth),cosf(angle),sinf(angle)*cosf(azimuth)};
    V b={sinf(wet)*sinf(azimuth),cosf(wet),sinf(wet)*cosf(azimuth)};
    float d=-p.y/b.y;
    V hit=p+b*d;
    l.p=hit+a*6.5f;l.sun=firstSun=a;lights={l};
    auto shine=[&](){return direct(p,tile,{0},-1,151);};
    auto sky=[&](){return skyThroughWater(p,tile.n,l.p,l,-1);};
    block({0,0,-10});
    C out=shine();
    float frac=1-fresnel(a.y,b.y);
    float power=l.sunPower*frac*a.y;
    assert(fabsf(out.reserve-power)<.00002f);
    assert(fabsf(out.rgb.x-power*expf(-1.18f*d))<.00003f);
    assert(fabsf(out.rgb.y-power*.92f*expf(-.238f*d))<.00003f);
    assert(fabsf(out.rgb.z-power*.755f*expf(-.077f*d))<.00003f);
    V fill=sky();
    assert(fill.x>0&&fill.x<fill.y&&fill.y<fill.z);
    assert(fabsf(fill.z/fill.y-expf((.238f-.077f)*d))<.00005f);
    l.circuit|=16384;lights[0]=l;
    C clear=shine();V clearSky=sky();
    assert(fabsf(clear.rgb.x-power*expf(-.632f*d))<.00003f);
    assert(fabsf(clear.rgb.y-power*.92f*expf(-.184f*d))<.00003f);
    assert(fabsf(clear.rgb.z-power*.755f*expf(-.113f*d))<.00003f);
    assert(fabsf(clearSky.z/clearSky.y-expf((.184f-.113f)*d))<.00005f);
    assert(clear.reserve==out.reserve);
    // The same member must shadow the wet and dry sides of the
    // interface. Above the glazing only the slab test applies.
    const V roof=l.p+a*2.3f,pad={.49f,.49f,.49f};
    const V across={0,a.z,-a.y},axis=across.norm();
    const V side={a.y*axis.z-a.z*axis.y,a.z*axis.x-a.x*axis.z,a.x*axis.y-a.y*axis.x};
    canopies={{{roof-pad,roof+pad}}};
    auto bed=[&](){return bedSun(p,{&l},a,side,axis,.00465f,48,.17f,.83f,.0343f,.0482f);};
    // At the oblique extremes some disk samples fall outside this
    // 620 mm opening. Only its central ray has analytic full power.
    float unblocked=bed();
    assert(unblocked>0);
    float centre=bedSun(p,{&l},a,side,axis,0,1,.17f,.83f,0,0);
    assert(fabsf(centre-power)<.00003f);
    l.circuit|=65536;lights[0]=l;;
    assert(shine().reserve==0&&bed()==0);
    assert(fabsf(sky().y/clearSky.y-.34f)<.0001f);
    canopies[0][0]={V{-3,-6,-4},V{2,-5,1}};
    assert(shine().reserve==clear.reserve&&bed()==unblocked);
    assert(sky().sq()==clearSky.sq());
    l.circuit&=~65536;
    l.circuit&=~16384;lights[0]=l;
    block(hit+a*2);
    assert(shine().reserve==0&&sky().sq()==0);
    block(p+b*.6f);
    assert(shine().reserve==0&&sky().sq()==0);
    block(hit+V{.7f,0,0});
    assert(shine().reserve==out.reserve&&sky().sq()==fill.sq());
    lights[0].bottom=hit.z-.075f;
    assert(shine().reserve==0&&skyThroughWater(p,tile.n,l.p,lights[0],-1).sq()==0);
    count++;
  }
  // The wall sees two disjoint solar paths. A shade on either reflected
  // leg removes the caustic, a card beyond the window leaves it intact.
  const V d=V{.53f,.223f,1}.norm(),mirror={d.x,-d.y,d.z};
  tile.n={0,0,1};tile.mask=32;
  l.sun=firstSun=d;l.u={2.6f,0,0};l.v={0,1.35f,0};
  for(int j=0;j<22;j++){
    V x={0,.14f+j*.091f,0},entry=x+mirror*(x.y/d.y);
    l.p=entry+d*10;
    lights={l};
    auto back=[&](){return direct(x,tile,{0},-1,144);};
    block({0,0,-10});
    auto result=back();
    assert(result.returned>.27f&&result.returned<2.24f);
    assert(fabsf(result.rgb.x-result.reserve-result.returned)<.000001f);
    block(entry+d*6,6);
    assert(back().returned==0);
    block(x+mirror*.23f,4);
    assert(back().returned==0);
    block(l.p+d*5,6);
    assert(back().returned==result.returned);
    // A blocker in the *interior* acceleration structure beyond
    // the pane is ignored. The explicitly registered overhang is not.
    canopies={{{l.p+V{-11,-6,1},l.p+V{11,8,2}}}};
    lights[0].circuit|=65536;
    assert(back().returned==0);
    lights[0].circuit&=~65536;
    lights[0].bottom=-1;
    assert(back().returned==0);
  }
  // The optional entry atlas deliberately shares the red component
  // with wall return light. Preserve it even under a total eclipse.
  width=2048;height=171;threads=3;
  l.left=l.top=-8;l.right=l.bottom=8;l.n={0,0,-1};
  l.sun=V{.6f,.285f,1}.norm();l.p={6,2.85f,10};
  l.u={2,0,0};l.v={0,1.5f,0};l.area=12;
  lights={l};
  auto entry=[&](V centre,float size){
    block(centre,size);
    vector<unsigned char> pixels(width*height*4,73);
    waterApertures(pixels,86);
    auto at=[&](int i,int j,int k=1){return pixels[4*(width*(85+j)+i)+k];};
    for(int j=0;j<86;j++)for(int i=0;i<width;i++){
      assert(at(i,j,0)==73&&at(i,j,3)==73);
      if(j>=82){assert(at(i,j)==73&&at(i,j,2)==73);continue;}
      for(int k:{1,2}){
        if(i%512==0)assert(at(i,j,k)==at(i+1,j,k));
        if(i%512==511)assert(at(i,j,k)==at(i-1,j,k));
        if(j==81&&i<1536)assert(at(i,j,k)==at(i+512,1,k));
        if(j==0&&i>=512)assert(at(i,j,k)==at(i-512,80,k));
      }
    }
    assert(at(2*512+9,1)==0);
    return array<int,2>{at(2*512+256,1),at(2*512+256,1,2)};
  };
  const auto open=entry({0,0,-9},.1f);
  assert(open[0]==255&&open[1]>=10);
  const auto stopped=entry(l.p*.5f,6);
  assert(stopped[0]==0&&stopped[1]==0);
  assert(entry(l.p*1.5f,6)==open);
  assert(entry({.0f,-.5f,.0f},.14f)==open);
  puts("PASS on surface entry paths, four folds, guard samples and channel isolation");
  puts("PASS 22 reflected solar paths, separate incident / return occlusion and independent direct energy");
  puts("PASS 2170 incidence/azimuth pairs, Snell, spectral loss, independent Fresnel, finite sky, two blocker legs and coping");
}
