// Run the actual aperture payloads through the solar blocker. All
// positive rays enter the records room through its north face, or miss
// the building entirely. Cross-check that intersection independently.
#define POOL_CAPTURE
#include "../../../bake/v7/transport.cpp"
int main(){
  Light light{};int partial=0,whole=0,total=0;
  while(fread(&light,sizeof(light),1,stdin)==1){
    assert(light.circuit&32768);
    assert(light.bed>light.level);
    assert(!light.wet(light.p));
    int clipped=0,clear=0;
    const V h=light.sun.cross(V{0,1,0}).norm(),v=light.sun.cross(h);
    for(int i=0;i<85;++i)for(int j=0;j<95;++j)for(int k=0;k<32;++k){
      const V p=light.p+light.u*((i+.5f)/42.5f-1.f)+light.v*((j+.5f)/47.5f-1.f);
      const float a=2*pi*float(k)/32;
      V d=light.sun+(h*cosf(a)+v*sinf(a))*.00465f;
      V q=p+d*((light.top-p.z)/d.z);
      assert(q.x<light.right&&q.y>light.level&&d.x<0&&d.y>0&&d.z>0);
      const bool hit=light.outsideBlocked(p,d);
      // Allow one rounding unit at a face, never an adjacent sample.
      if(fabsf(q.y-light.bed)>1.e-5f&&fabsf(q.x-light.left)>1.e-5f)
        assert(hit==(q.y<light.bed&&q.x>light.left));
      if(hit)++clipped;else ++clear;
    }
    assert(clear>0&&clear>clipped);
    if(clipped)++partial;else ++whole;
    total+=clipped+clear;
    printf("B z=%.3f: %d roof cuts, %d open sky\n",light.p.z,clipped,clear);
  }
  assert(partial==2&&whole==1);
  printf("Validated %d glass / disc directions\n",total);
}
