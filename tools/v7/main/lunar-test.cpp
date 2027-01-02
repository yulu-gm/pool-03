// The parallel lunar beam, a finite arched sky portal and a single
// opaque surface. Neither the portal nor the water may become a lamp.
#define FIXED_SUN
#define POOL_CAPTURE
#include "../../../bake/v7/transport.cpp"

void shade(V p,float extent=1,bool ceiling=false){
  Patch q{};
  q.p=p;q.u={0,0,1};q.v=ceiling?V{1,0,0}:V{0,1,0};
  q.n=ceiling?V{0,-1,0}:V{-1,0,0};
  q.w=q.h=extent;q.mask=1;
  faces={q};nodes.clear();order={0};
  build(0,1);
}
int main(){
  quality=22;
  Light moon{};
  moon.circuit=2048+9;moon.c={.219f,.342f,.515f};
  moon.sun=firstSun=V{cosf(-.3514f)*cosf(.0831f),sinf(.0831f),sinf(-.3514f)*cosf(.0831f)};
  moon.p=moon.sun*2688;moon.n=moon.sun*(-1);
  moon.u={0,0,16};moon.v={0,16,0};moon.area=1024;
  moon.level=-.055f;moon.bed=-.755f;moon.sunPower=1.22f;
  moon.left=moon.top=-9;moon.right=moon.bottom=9;
  assert(moon.bank()==9&&moon.remote());
  assert(moon.angularRadius()==.00602f&&moon.covers({0,300,60}));

  Light portal=moon;
  portal.n={-1,0,0};portal.p={11,1.521f,-4};
  portal.u={0,0,1.6745f};portal.v={0,1.298f,0};
  portal.area=3.349f*2.596f;portal.circuit=8;
  portal.sunPower=0;portal.power=.161f;
  assert(!portal.remote()&&portal.bank()==8&&!portal.covers({0,2,0}));
  assert(portal.angularRadius()==.00465f);

  const V a=moon.sun;
  const float wet=asinf(.7502f*sqrtf(1-a.y*a.y));
  const V b={a.x*.7502f,cosf(wet),a.z*.7502f};
  const float air=acosf(a.y);
  const float reflect=.5f*(sqr(sinf(air-wet)/sinf(air+wet))+sqr(tanf(air-wet)/tanf(air+wet)));
  Patch tile{};tile.n={0,1,0};
  lights={portal};assert(directionalScale()==40);
  Light globe{};globe.sunPower=3.15f;
  lights={portal,moon,globe};assert(directionalScale()==80);
  lights[1].sunPower=1.59f;assert(directionalScale()==40);
  lights[1].sunPower=4.8f;assert(directionalScale()==20);
  lights[1]=moon;
  for(int j=1;j<=70;j++){
    const V p={0,moon.level-.01f*j,0};
    float distance=(moon.level-p.y)/b.y;
    const V q=p+b*distance;
    auto beam=[&](){return direct(p,tile,{1},-1,73);};
    auto sky=[&](){return direct(p,tile,{0},-1,73);};
    shade({-10,0,0});
    auto lit=beam(),fill=sky();
    assert(fill.reserve==0&&fill.returned==0&&fill.rgb.y>0);
    float k=moon.sunPower*a.y*(1-reflect);
    assert(fabsf(lit.reserve-k)<.00001f);
    assert(fabsf(lit.rgb.x-moon.c.x*k*expf(-1.18f*distance))<.00001f);
    assert(fabsf(lit.rgb.y-moon.c.y*k*expf(-.238f*distance))<.00001f);
    assert(fabsf(lit.rgb.z-moon.c.z*k*expf(-.077f*distance))<.00001f);
    shade(p+b*(.5f*distance));
    assert(beam().rgb.sq()==0);
    shade(q+a*3);
    assert(beam().rgb.sq()==0);
    shade({8,1,0},40);
    assert(sky().rgb.sq()==0&&beam().reserve==0);
    shade({-10,0,0});
    lights[1].right=q.x-.009f;
    assert(beam().reserve==0);
    lights[1]=moon;
  }
  // The return is tinted exactly once and stored separately. A card on
  // the wall side interrupts the return but leaves the direct ray open.
  tile.n={1,0,0};tile.mask=32;
  const V p={-3,.49f,0};
  auto wall=[&](){return direct(p,tile,{1},-1,163);};
  shade({-10,0,0});
  auto both=wall();
  assert(both.reserve>1&&both.returned>.1f);
  assert((both.rgb-moon.c*(both.reserve+both.returned)).sq()<1e-10f);
  shade({-1,.272f,-.74f},.164f);
  auto cut=wall();
  assert(cut.returned<.68f*both.returned&&cut.reserve==both.reserve);
  shade({11,0,0},19);
  assert(wall().returned==0&&wall().reserve==0);
  // A 55 mm footprint at the top of a receiver used to launch rays
  // through the back face of an adjoining roof. No texel in the
  // enclosed camera room can ever see the moon through that ceiling.
  tile.u={0,0,1};tile.v={0,1,0};tile.mask=0;
  tile.w=tile.h=.43f;tile.nx=tile.ny=6;
  for(float gap:{.001f,.003f,.018f,.041f}){
    shade({0,gap,0},16,true);
    for(int seed=0;seed<50;seed++)
      assert(direct({0,0,0},tile,{1},-1,seed).reserve==0);
  }
  // The offline chart stores sky and disc independently. Test both
  // sources alone, then together with an opaque wall in front.
  width=2048;height=133;threads=2;
  auto entry=[&](vector<Light> source){
    lights=source;
    vector<unsigned char> field(width*height*4,87);
    waterApertures(field,82);
    const int i=4*(width*(height-82+1)+2*512+255);
    assert(field[i]==87&&field[i+3]==87);
    return array<int,2>{field[i+1],field[i+2]};
  };
  shade({-20,0,0});
  auto night=entry({moon}),blue=entry({portal}),mix=entry({portal,moon});
  assert(night[0]==255&&night[1]==0&&blue[0]==0&&blue[1]>0);
  assert(mix[0]==night[0]&&mix[1]==blue[1]);
  shade({7,0,0},40);
  auto closed=entry({portal,moon});
  assert(closed[0]==0&&closed[1]==0);
  puts("PASS lunar transmission, 70 depth pairs, two blockers, return spectrum, ceiling jitter, sky and disc isolation");
}
