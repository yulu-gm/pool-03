// Integrate the whole azimuth of the shade and a uniform stretched
// sphere independently of the transport's cropped cap and arc samplers.
#define POOL_CAPTURE
#include "../../../bake/v7/transport.cpp"

float reference(V p,const Light& l){
  constexpr int N=256;
  double energy=0;
  const float bottom=l.left,top=l.right,height=l.top,r=l.level,h=l.bed;
  for(int i=0;i<N;i++)for(int j=0;j<N;j++){
    const float t=(i+.5f)/N,angle=2*pi*(j+.5f)/N;
    V ray{},normal{};
    float weight;
    if(l.n.y==0){
      float radius=bottom*(1-t)+top*t;
      ray=l.p+V{radius*cosf(angle),height*(t-.5f),radius*sinf(angle)}-p;
      normal=V{cosf(angle),(bottom-top)/height,sinf(angle)}.norm();
      weight=.88f*(.32f+.68f*sinf(t*pi))*2*radius/(bottom+top);
    }else{
      float y=2*t-1,a=sqrtf(1-y*y);
      normal={a*cosf(angle),y*r/h,a*sinf(angle)};
      V centre=l.p-l.n*(height*.5f)+V{0,l.bottom,0};
      ray=centre+V{normal.x*r,y*h,normal.z*r}-p;
      if((p-l.p).dot(l.n)<=0)continue;
      V q=p+ray*((l.p.y-p.y)/ray.y)-l.p;
      if(q.sq()>.25f*l.area)continue;
      weight=4*.89f;
    }
    energy+=weight*max(0.f,ray.z)*max(0.f,-ray.dot(normal))/(ray.sq()*ray.sq());
  }
  return min(9.f,float(5.7*l.power*energy/(N*N)));
}
int main(int argc,char** argv){
  assert(argc==3);
  FILE* file=fopen(argv[1],"rb");
  int meta[4];
  assert(file&&fread(meta,4,4,file)==4&&meta[3]==3);
  faces.resize(meta[2]);lights.resize(3);
  assert(fread(faces.data(),sizeof(Patch),faces.size(),file)==faces.size());
  assert(fread(lights.data(),sizeof(Light),3,file)==3&&loadCurves(file));
  fclose(file);
  assert(lights[2].n.y==0);
  const float y=lights[2].p.y;
  nodes.emplace_back(); // ideal unoccluded reference
  quality=512;
  float worst=0;
  for(const auto& l:lights){
    assert(l.circuit==512&&l.sun.sq()==0);
    for(float h:{-.54f,-.37f,-.245f,0.f,.208f,.346f,.452f,.628f})for(float x:{0.f,.18f}){
      V p={x,h+y,0};
      float ideal=reference(p,l),value=pleatedLight(p,{0,0,1},l,-1,.78f,.41f);
      float error=fabsf(value-ideal)/max(.1f,ideal);
      worst=max(worst,error);
      assert(error<.03f);
    }
  }
  const int arm=atoi(argv[2]);
  auto exposure=[&](bool includeArm){
    nodes.clear();order.clear();
    for(int i=0;i<int(faces.size());i++)if((faces[i].mask&1)&&(includeArm||!(faces[i].mask&4)||faces[i].y!=arm))order.push_back(i);
    build(0,order.size());
    Patch wall{};wall.n={0,0,1};
    auto at=[&](float x,float dy){return direct({x,y+dy,0},wall,{0,1,2},-1,509).rgb.y;};
    float centre=at(0,-.409f),side=(at(-.12f,-.409f)+at(.12f,-.409f))*.5f;
    printf("%s return arm. Lower centre %.4f, shoulders %.4f, upper %.4f, wall %.4f\n",includeArm?"With":"Without",centre,side,at(0,.43f),at(.35f,0));
    assert(at(0,.43f)>at(.35f,0)*3&&side>at(.35f,0)*3);
    if(includeArm)assert(centre<.91f*side);
    return centre;
  };
  const float withArm=exposure(true),withoutArm=exposure(false);
  assert(withArm<.91f*withoutArm);
  printf("48 unblocked comparisons, worst normalized error %.5f. Arm removes %.1f%% of centre irradiance\n",worst,100*(1-withArm/withoutArm));
}
