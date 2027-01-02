// Prefilter the reflected radiance of the *same* room that supplied the
// diffuse charts. No cube cameras, extra passes, or runtime mip generation.
#define POOL_CAPTURE
#include "transport.cpp"

namespace {
vector<C> field;
inline float signNZ(float a){return a<0?-1.f:1.f;}
V direction(float x,float z) {
  const float y=1-fabsf(x)-fabsf(z);
  if(y<0){
    const float old=x;
    x=(1-fabsf(z))*signNZ(x);
    z=(1-fabsf(old))*signNZ(z);
  }
  return V{x,y,z}.norm();
}
struct Sample{V rgb;float distance;};
Sample sampleRoom(V origin,V d,const vector<int>& candidates){
  auto h=trace<false>(origin,d,48,-1);
  // Trim and sockets are real occluders. A small allowance in depth lets
  // the luminous panel sit against its own carrier. Rectangular specular
  // glints are evaluated separately so only keep the diffuse veil here.
  float t=h.t+.025f;
  V luminous{};
  for(int i:candidates){
    const Light& l=lights[i];const float dn=d.dot(l.n);
    if(dn>=-.0001f)continue;
    const V v=l.p-origin;
    const float z=v.dot(l.n)/dn;
    if(z<=.002f||z>=t)continue;
    const V q=d*z-v;
    if(fabsf(q.dot(l.u))>l.u.sq()||fabsf(q.dot(l.v))>l.v.sq())continue;
    t=z;
    const float source=l.sun.sq()>.1f?3.65f:min(2.1f,l.power*1.38f/max(l.area,.02f));
    luminous=l.c*source;
  }
  if(t<h.t+.025f)return {luminous,t};
  if(h.id<0)return {{},24};
  const C c=lookup(field,h);
  return {c.rgb+V{1,.66f,.39f}*c.reserve,h.t};
}
Sample cone(V p,V d,const vector<int>& candidates,int n,float alpha,float phase){
  V a=d.cross(fabsf(d.y)<.93f?V{0,1,0}:V{1,0,0}).norm(),b=d.cross(a);
  V flux{};float weights=0,dist=0;
  for(int i=0;i<n;i++){
    const float phi=phase+i*2.39996323f,q=(i+.5f)/n;
    const float r=alpha*sqrtf(q/(1-q));
    const float weight=1/(1+r*r);
    const V ray=(d+(a*cosf(phi)+b*sinf(phi))*r).norm();
    auto s=sampleRoom(p,ray,candidates);
    flux=flux+s.rgb*weight;
    dist+=s.distance*weight;
    weights+=weight;
  }
  return {flux/weights,dist/weights};
}
}
// Project the far side of a large glazed enclosure onto six walls. A
// single spherical capture cannot keep a reflected mullion in register
// when the eye crosses two adjacent panes. Map detail in surface metres
// and filter in linear radiance *before* packing the three footprints.
void captureShell(vector<unsigned char>& out,V lo,V hi){
  constexpr int side=168,rows=side*2+side/2+side/4;
  const size_t start=out.size();
  out.resize(start+512*rows*4,255);
  vector<int> ids;
  for(int i=0;i<int(lights.size());++i){
    const V p=lights[i].p;
    if(p.x>lo.x&&p.y>=lo.y&&p.z>lo.z&&p.x<hi.x&&p.y<hi.y&&p.z<hi.z)ids.push_back(i);
  }
  vector<V> base(side*side*6);
  parallel(side*6,[&](int row){
    const int face=row/side,axis=face%3,y=row%side;
    const int u=(axis+1)%3,v=(axis+2)%3;
    V ray{};ray[axis]=face>=3?1:-1;
    // The floor and roof are taken inside the edge trim. The wall
    // origins lie inside the sill and outside the freestanding furniture.
    const float inset=axis==1?(face<3?.068f:2.75f):.81f;
    for(int x=0;x<side;++x){
      V sum{};
      for(int j=0;j<4;++j)for(int i=0;i<4;++i){
        V p=face<3?lo:hi;
        p[u]=lo[u]+(x+(i+.5f)*.25f)*(hi[u]-lo[u])/side;
        p[v]=lo[v]+(y+(j+.5f)*.25f)*(hi[v]-lo[v])/side;
        auto s=sampleRoom(p-ray*inset,ray,ids);
        // A doorway may see a second room. Truncate the path before
        // sampling the far wall of a different wing of the building.
        if(s.distance<inset+5.f)sum=sum+s.rgb;
      }
      base[row*side+x]=sum*(1.f/16);
    }
  });
  for(int scale:{1,2,4}){
    const int w=side/scale,top=scale==1?0:side*2+(scale==4?side/2:0);
    parallel(6*w,[&](int row){
      const int face=row/w,y=row%w;
      const int sy=top+y+(scale==1?(face/3)*side:0),sx=(scale==1?face%3:face)*w;
      for(int x=0;x<w;++x){
        V value{};float wt=0;
        for(int j=1-scale;j<scale*2-1;++j)for(int i=1-scale;i<scale*2-1;++i){
          int xx=clamp(x*scale+i,0,side-1),yy=clamp(y*scale+j,0,side-1);
          float f=(i-.5f*(scale-1))/scale,g=(j-.5f*(scale-1))/scale;
          float weight=expf(-1.23f*(f*f+g*g));
          value=value+base[(face*side+yy)*side+xx]*weight;wt+=weight;
        }
        for(int c=0;c<3;c++)out[start+4*(sy*512+sx+x)+c]=clamp(int(127.5f*sqrtf(max(0.f,value[c]/wt))+.5f),0,255);
      }
    });
  }
  printf("6 orthographic faces, 168/84/42, %zu local sources\n",ids.size());
}
// Mean incident radiance in an air cell. Visible surface radiance comes
// from the same transport solution as the walls. Integrate each emitter
// separately so that a 38 mm strip is not missed by the sky samples.
C airLight(V p){
  constexpr int samples=64;
  C ambient{};
  for(int i=0;i<samples;i++){
    const float y=2*(i+.5f)/samples-1,r=sqrtf(1-y*y),angle=i*2.39996323f;
    const auto h=trace<false>(p,{r*cosf(angle),y,r*sinf(angle)},40,-1);
    if(h.id>=0)ambient=ambient+lookup(field,h);
  }
  ambient=ambient*(1.f/samples);
  for(const Light& l:lights){
    const V diff=l.p-p;
    const float back=-diff.dot(l.n),d2=diff.sq();
    if(back<.005f||d2>256||l.power<=0)continue;
    const int n=d2<6?9:4;
    float sum=0;
    for(int k=0;k<n;k++){
      const V ray=diff+l.u*(2*((k+.5f)/n)-1)+l.v*(2*fract(.2113f+k*.618034f)-1);
      const float q=ray.sq(),d=sqrtf(q);
      if(trace<true>(p,ray/d,d-.012f,-1).id>=0)continue;
      sum+=back*l.falloff(back*back/q,ray,q)/(d*max(.054f,q+l.area*.177f));
    }
    // Power in the transport kernel is normalized to a diffuse wall.
    // Isotropic scattering divides the subtended flux by 4 pi.
    const float local=min(2.8f,sum*1.425f*l.power/n);
#ifndef FIXED_SUN
    if(l.bank()==7)ambient.reserve+=local;
    else
#endif
    ambient.rgb=ambient.rgb+l.c*local;
  }
  return ambient;
}
void airGrid(vector<unsigned char>& out,V lo,V hi,int rows){
  const size_t base=out.size();
  out.resize(base+size_t(512)*rows*4);
  parallel(rows*4,[&](int line){
    const int slice=line%4,row=line/4;
    for(int column=0;column<128;column++){
      const V p=lo+(hi-lo)*V{(column+.5f)/128,(slice+.5f)*.25f,(row+.5f)/rows};
      const C s=airLight(p);
      const size_t k=base+4*(row*512+slice*128+column);
      for(int c=0;c<3;c++)out[k+c]=clamp(int(sqrtf(max(0.f,s.rgb[c]))*127.5f+.5f),0,255);
      out[k+3]=clamp(int(sqrtf(max(0.f,s.reserve))*180.f+.5f),0,254)+1;
    }
  });
  printf("%d air samples, %d rows\n",512*rows,rows);
}
int main(int argc,char** argv){
  const bool shell=argc>=14&&string(argv[argc-7])=="--shell";
  const int shellArgs=argc-7;
  if(shell)argc-=7;
  const bool air=argc>=15&&string(argv[argc-8])=="--air";
  if(air)argc-=8;
  const int count=(argc-4)/3;
  if(count<1||count>63||(argc-4)%3)return 2;
  FILE* f=fopen(argv[1],"rb");if(!f)return 3;
  int header[4];if(fread(header,sizeof(int),4,f)!=4)return 4;
  width=header[0];height=header[1];faces.resize(header[2]);lights.resize(header[3]);
  if(fread(faces.data(),sizeof(Patch),faces.size(),f)!=faces.size()||
    fread(lights.data(),sizeof(Light),lights.size(),f)!=lights.size())return 5;
  if(!loadCurves(f))return 9;
  fclose(f);
  for(int i=0;i<int(faces.size());i++)if(faces[i].mask&1)order.push_back(i);
  build(0,order.size());
  field.resize(width*height);
  {
    vector<unsigned char> buf(field.size()*4);
    FILE* src=fopen(argv[2],"rb");if(!src||fread(buf.data(),1,buf.size(),src)!=buf.size())return 6;
    fclose(src);
    for(size_t i=0;i<field.size();i++){
      auto& c=field[i];
      for(int k=0;k<3;k++){
        const float v=buf[i*4+k]*.01f;
        c.rgb[k]=v*v;
      }
#ifndef FIXED_SUN
      const float warm=max(0,int(buf[i*4+3])-32)*.01f;
      c.reserve=.5f*warm*warm;
#endif
    }
  }
  threads=min(8,max(2,int(thread::hardware_concurrency())-2));
  if(getenv("POOL_JOBS"))threads=max(1,atoi(getenv("POOL_JOBS")));
  vector<V> centres;
  vector<vector<int>> candidates(count);
  for(int i=0;i<count;i++){
    V p{};for(int k=0;k<3;k++)p[k]=float(atof(argv[4+3*i+k]));
    centres.push_back(p);
    for(int j=0;j<int(lights.size());j++){
      const Light& l=lights[j];
      if((p-l.p).dot(l.n)>.001f&&(l.sun.sq()>.1f||(p-l.p).sq()<196))
        candidates[i].push_back(j);
    }
  }
  // 8 cells per row. 40, 20 and 10 texel octahedral maps have a one
  // texel gutter sampled across each fold, independent of filtering.
  vector<unsigned char> out(512*48*((count+7)/8)*4);
  for(size_t i=3;i<out.size();i+=4)out[i]=255;
  parallel(count*76,[&](int row){
    const int i=row/76;
    int y=row%76,side=40,sx=(i%8)*64,sy=(i/8)*48;
    float alpha=.041f;int n=20;
    if(y>=64){side=10;alpha=.49f;n=134;sx+=42;sy+=22;y-=64;}
    else if(y>=42){side=20;alpha=.169f;n=55;sx+=42;y-=42;}
    for(int x=0;x<side+2;x++){
      const int k=((sy+y)*512+sx+x)*4;
      V d=direction(2*(x-.5f)/side-1,2*(y-.5f)/side-1);
      auto s=cone(centres[i],d,candidates[i],n,alpha,rand01(k^73539)*2*pi);
      for(int j=0;j<3;j++)out[k+j]=clamp(int(sqrtf(max(0.f,s.rgb[j]))*127.5f+.5f),0,255);
      out[k+3]=clamp(int(255*sqrtf(s.distance/24)+.5f),1,255);
    }
  });
  if(shell){
    V lo{},hi{};
    for(int i=0;i<3;++i){
      lo[i]=float(atof(argv[shellArgs+1+i]));hi[i]=float(atof(argv[shellArgs+4+i]));
      if(!(lo[i]+4<hi[i]))return 10;
    }
    captureShell(out,lo,hi);
  }
  if(air){
    V lo{},hi{};
    for(int i=0;i<3;++i){
      lo[i]=float(atof(argv[argc+1+i]));hi[i]=float(atof(argv[argc+4+i]));
      if(!(lo[i]<hi[i]))return 11;
    }
    const int rows=atoi(argv[argc+7]);
    if(rows<4||rows>256)return 12;
    airGrid(out,lo,hi,rows);
  }
  FILE* dst=fopen(argv[3],"wb");if(!dst)return 7;
  if(fwrite(out.data(),1,out.size(),dst)!=out.size())return 8;
  fclose(dst);
  printf("%d localized reflection captures, %zu occluder faces\n",count,order.size());
}
