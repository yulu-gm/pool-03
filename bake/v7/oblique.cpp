// Bake the two tangential derivatives of received light per unit change
// of the surface normal. The ordinary chart still supplies the energy and
// sharp shadows. Both slopes use the same ray set for each side of the
// difference, including the two Snell paths at 03 and the 501 wall light.
#define POOL_CAPTURE
#include "transport.cpp"

namespace {
constexpr float stepN=.06125f;
constexpr int indirectPairs=24;
constexpr V luma={.228f,.682f,.09f};
vector<C> field;
struct Cell{int x,y,w,h;};
vector<Cell> cells;
struct Row{int face,y;};
vector<Row> rows;
V moment(V p,const Patch& f,const vector<int>& src,int id,int seed,float mean){
  // Differentiate only the receiver. Reuse its actual trace origin, area,
  // lamp samples and occluders so a thin trim cannot move with the slope.
  auto radiance=[&](V v){
    Patch g=f;g.n=(f.n+v*stepN).norm();
    C c=direct(p,g,src,id,seed);
    return c.rgb.dot(luma);
  };
  float a=radiance(f.u),b=radiance(f.u*(-1)),c=radiance(f.v),d=radiance(f.v*(-1));
  float beam=.25f*(a+b+c+d);
  V slope=(f.u*(a-b)+f.v*(c-d))/(2*stepN);
  // With cosine importance sampling the derivative has a 1/cos weight.
  // Sample opposite azimuths in pairs. The expected result for an evenly
  // illuminated hemisphere is exactly zero, even with few directions.
  float bounce=0;
  V tangent{};
  auto gather=[&](V w){
    Hit h=trace<false>(p,w,50.f,id);
    if(h.id<0)return 0.f;
    const float contact=.24f+.76f*min(1.f,h.t*12.f);
    return lookup(field,h).rgb.dot(luma)*contact;
  };
  const float initial=2*pi*rand01(seed^864547);
  for(int i=0;i<indirectPairs;i++){
    float t=(i+.5f)/indirectPairs,phi=initial+i*2.39996323f;
    V w=(f.u*cosf(phi)+f.v*sinf(phi))*sqrtf(t);
    const float co=sqrtf(1-t);
    const float pos=gather(f.n*co+w),neg=gather(f.n*co-w);
    bounce+=pos+neg;
    tangent=tangent+w*((pos-neg)/max(.235f,co));
  }
  bounce*=.5f/indirectPairs;
  slope=slope+tangent*(.5f/indirectPairs);
  // At thin edges a very small visible sliver can change more than the
  // entire measured flux. Limit the linearisation around the original
  // normal and use a small energy floor near fully occluded backs.
  const float divisor=max(.015f+.89f*mean,.014f+beam+bounce);
  const float scale=min(1/divisor,2.52f/sqrtf(slope.sq()+1.e-8f));
  return slope*scale+f.n*(beam/divisor);
}
}

#ifndef POOL_DERIVATIVE_TEST
int main(int argc,char**argv){
  const bool pairs=argc==6&&string(argv[5])=="pairs";
  if(argc!=5&&!pairs)return 2;
  FILE* f=fopen(argv[1],"rb");if(!f)return 3;
  int header[4];if(fread(header,sizeof(int),4,f)!=4)return 4;
  width=header[0];height=header[1];faces.resize(header[2]);lights.resize(header[3]);
  if(fread(faces.data(),sizeof(Patch),faces.size(),f)!=faces.size()||
      fread(lights.data(),sizeof(Light),lights.size(),f)!=lights.size()||!loadCurves(f))return 5;
  fclose(f);
  for(int i=0;i<int(faces.size());i++)if(faces[i].mask&1)order.push_back(i);
#ifdef FIXED_SUN
  for(const auto& l:lights)if(l.sun.sq()>.1f){firstSun=l.sun;break;}
#endif
  if(!order.empty())build(0,order.size());
  else nodes.emplace_back(); // receiver-only geometry has no blockers
  field.resize(width*height);
  vector<unsigned char> buf(field.size()*4);
  FILE* src=fopen(argv[2],"rb");if(!src||fread(buf.data(),1,buf.size(),src)!=buf.size())return 6;
  fclose(src);
  for(size_t i=0;i<field.size();i++){
    for(int k=0;k<3;k++){
      float v=buf[i*4+k]*.01f;
      field[i].rgb[k]=v*v;
    }
#ifndef FIXED_SUN
    const float backup=max(0.f,(int(buf[i*4+3])-32)*.01f);
    field[i].reserve=.5f*backup*backup;
#endif
  }
  FILE* coords=fopen(argv[3],"rb");int count;
  // Appended proxy triangles block rays but carry no additional chart.
  cells.resize(header[2]);
  if(!coords||fread(&count,sizeof(int),1,coords)!=1||count<1||count>512||
    fread(cells.data(),sizeof(Cell),cells.size(),coords)!=cells.size())return 7;
  fclose(coords);
  vector<vector<int>> sources(cells.size());
  vector<unsigned char> map(512*count*4,128),occupied(512*count);
  for(size_t i=3;i<map.size();i+=4)map[i]=255;
  if(pairs&&lights.size()>255)return 11;
  vector<unsigned char> local(pairs?map.size():0);
  // Alpha must stay non-zero. The codec can discard RGB on transparent
  // pixels. 63 steps per contribution suffice on a dot-averaged receiver.
  for(size_t i=3;i<local.size();i+=4)local[i]=1;
  int total=0;
  for(int i=0;i<int(cells.size());i++){
    const auto& cell=cells[i];const auto& patch=faces[i];
    if(!cell.w||!cell.h)continue;
    if(cell.x<0||cell.y<0||cell.x+cell.w>512||cell.y+cell.h>count||patch.mask&2)return 8;
    for(int j=0;j<int(lights.size());j++){
      const auto& l=lights[j];const V v=l.p-patch.p;
      if(l.sun.sq()<.1f&&(patch.n.dot(v)+fabsf(l.u.dot(patch.n))+fabsf(l.v.dot(patch.n))<-.1f||
          v.sq()>powf(12+patch.w+patch.h+sqrtf(l.area)+2*sqrtf(l.power),2)))continue;
      sources[i].push_back(j);
    }
    for(int y=0;y<cell.h;y++){
      rows.push_back({i,y});
      for(int x=0;x<cell.w;x++){
        int k=(cell.y+y)*512+cell.x+x;
        if(!k||occupied[k])return 9;
        occupied[k]=1;total++;
      }
    }
  }
  threads=min(8,max(2,int(thread::hardware_concurrency())-2));
  if(getenv("POOL_JOBS"))threads=max(1,atoi(getenv("POOL_JOBS")));
  quality=14;
  parallel(rows.size(),[&](int i){
    int j=rows[i].face,y=rows[i].y;
    Patch patch=faces[j];
    const Cell& cell=cells[j];
    patch.nx=cell.w;patch.ny=cell.h;
    for(int x=0;x<cell.w;x++){
      int k=((count-1-cell.y-y)*512+cell.x+x)*4;
      int u=cell.w==1?faces[j].nx/2:int(float(x)/(cell.w-1)*(faces[j].nx-1)+.5f);
      int v=cell.h==1?faces[j].ny/2:int(float(y)/(cell.h-1)*(faces[j].ny-1)+.5f);
      const C& baked=field[offset(faces[j],u,v)];
      float mean=baked.rgb.dot(luma);
      if(mean<.0021f&&(!pairs||baked.reserve<.001f))continue;
      const int id=j*1873+v*5+u;
      V hit=point(patch,x,y);
      V m=mean<.0021f?V{}:moment(hit,patch,sources[j],j,id,mean);
      if(pairs){
        PrincipalLights l;
        C flux=direct(hit,patch,sources[j],j,id,&l);
        // Leave all diffuse inter-reflection and other lamps untouched.
        const float total=max({.008f,mean,flux.rgb.dot(luma)});
        const int a=clamp(int(lroundf(63.f*l.x/total)),0,63);
        const int b=clamp(int(lroundf(63.f*l.y/total)),0,63-a);
        local[k]=a?l.a:0;local[k+1]=a;
        local[k+2]=b?l.b:0;local[k+3]=b+1;
        // Reserve light has a separate denominator and power supply. Give
        // it the second slot only where its own direct term is significant.
        if(l.standby>.0014f&&l.standby>l.y*.09f){
          const float aux=max({.004f,baked.reserve,flux.reserve});
          const int portion=clamp(int(lroundf(63.f*l.standby/aux)),0,63);
          if(portion>=2){local[k+2]=l.emergency;local[k+3]=portion+1;}
        }
      }
      for(int c=0;c<3;c++)map[k+c]=clamp(128+4*int(roundf(12*m[c])),0,252);
    }
  });
  FILE* out=fopen(argv[4],"wb");if(!out)return 10;
  if(pairs&&fwrite(local.data(),1,local.size(),out)!=local.size())return 10;
  if(fwrite(map.data(),1,map.size(),out)!=map.size())return 10;
  fclose(out);
  printf("Directional irradiance, %d samples, %d rows\n",total,count);
}
#endif
