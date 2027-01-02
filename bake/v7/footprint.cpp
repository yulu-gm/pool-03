// Specular visibility for a low, planar receiver. A 25 cm lookup at
// the reflected ray's ceiling intercept selects lamp IDs. Separate
// aperture maps are keyed by FLOOR position, never by the intercept.
// The two indices have different parallax as the operator walks.
#define POOL_CAPTURE
#include "transport.cpp"

namespace {
constexpr int pitch=512, side=96, selector=160;
constexpr float stepSize=.1875f;
int reachRows(int count){return selector+side*((count+14)/15);}
int reachIndex(int k,int x,int z){
  return 4*(pitch*(selector+side*(k/15)+z)+((k%15)/3)*side+x)+k%3;
}
V spot(const Light& l,int x,int z){
  return V{l.p.x+(x+.5f-side*.5f)*stepSize,.012f,l.p.z+(z+.5f-side*.5f)*stepSize};
}
int visibility(const Light& l,V p){
  if((p-l.p).dot(l.n)<=0)return 0;
  int lit=0;
  // Four by four stratification, sheared to resolve a long tube
  // behind the edge of a post or bars across the opal glass.
  for(int j=0;j<16;j++){
    float s=2*((j*7)%16+.5f)/16-1,t=2*(j+.5f)/16-1;
    const V d=l.p+l.u*s+l.v*t-p;
    const float r=sqrtf(d.sq());
    if(trace<true>(p,d/r,r-.001f,-1).id<0)lit++;
  }
  return (255*lit+8)/16;
}
void fill(vector<unsigned char>& out){
  const int count=int(lights.size());
  // Exactly two powered and two reserve candidates. A separate lookup
  // plane keeps the lower wall lights registered at grazing angles.
  parallel(selector,[&](int z){
    for(int x=0;x<256;x++){
      const V p{(x+.5f)*.25f-32,0,(z+.5f)*.25f-20};
      float best[4]={25,25,25,25};int ids[4]={};
      for(int j=0;j<count;j++){
        const auto& l=lights[j];
        if(l.power<=0)continue;
        const int i=l.bank()==7?2:0;
        const V q=p-l.p;
        const float d=q.x*q.x+q.z*q.z;
        if(d>=best[i+1])continue;
        if(d<best[i]){
          best[i+1]=best[i];ids[i+1]=ids[i];best[i]=d;ids[i]=j+1;
        }else{best[i+1]=d;ids[i+1]=j+1;}
      }
      for(int i=0;i<4;i++)out[4*(z*pitch+x+256*(i/2))+(i%2)]=ids[i];
    }
  });
  // Parallelize by row so no two workers touch even adjacent channels.
  parallel(side*((count+14)/15),[&](int row){
    int k0=row/side*15,z=row%side;
    for(int k=k0;k<min(k0+15,count);k++){
      const auto& light=lights[k];
      if(light.power<=0)continue;
      for(int x=0;x<side;x++){
        const auto p=spot(light,x,z);
        out[reachIndex(k,x,z)]=visibility(light,p);
      }
    }
  });
}
}
#ifndef POOL_FLOOR_TEST
int main(int argc,char** argv){
  if(argc!=3)return 2;
  FILE* f=fopen(argv[1],"rb");if(!f)return 3;
  int header[4];if(fread(header,sizeof(int),4,f)!=4||header[3]<1||header[3]>255)return 4;
  width=header[0];height=header[1];faces.resize(header[2]);lights.resize(header[3]);
  if(fread(faces.data(),sizeof(Patch),faces.size(),f)!=faces.size()||
    fread(lights.data(),sizeof(Light),lights.size(),f)!=lights.size())return 5;
  if(!loadCurves(f))return 6;
  fclose(f);
  for(int i=0;i<int(faces.size());i++)if(faces[i].mask&1)order.push_back(i);
  build(0,order.size());
  threads=min(8,max(2,int(thread::hardware_concurrency())-2));
  if(getenv("POOL_JOBS"))threads=max(1,atoi(getenv("POOL_JOBS")));
  vector<unsigned char> out(pitch*4*reachRows(int(lights.size())));
  for(size_t i=3;i<out.size();i+=4)out[i]=255;
  fill(out);
  FILE* dst=fopen(argv[2],"wb");if(!dst)return 7;
  if(fwrite(out.data(),1,out.size(),dst)!=out.size())return 8;
  fclose(dst);
  printf("%zu floor reflection footprints, %zu occluder faces\n",lights.size(),order.size());
}
#endif
