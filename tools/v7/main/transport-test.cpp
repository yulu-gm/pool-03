// Queries use the exact same CPU shadow and colour lookup code as the baker.
#define POOL_CAPTURE
#include "../../../bake/v7/transport.cpp"
int main(int argc,char** argv){
  // A 2x4 troffer and an unprofiled diffuse panel of the same power
  // integrate to the same flux. The encoded lobe is no circuit number.
  for(int bank=0;bank<=8;bank++){
    Light a={};a.circuit=bank;
    assert(a.bank()==bank&&a.profile(0)==1&&a.profile(1)==1);
    a.circuit|=256;
    assert(a.bank()==bank&&a.profile(0)<.15f&&a.profile(1)>2.7f);
    double power=0;
    for(int j=0;j<4096;j++){
      float c=(j+.5f)/4096;
      power+=2*c*a.profile(c*c)/4096;
    }
    assert(abs(power-1)<.000001);
    a.circuit=bank|1024;
    double strip=0;
    for(int j=0;j<4096;j++){
      float c=(j+.5f)/4096,r=sqrt(1-c*c);
      V d={0,-c,r};
      a.u=V{.604f,0,0};a.v=V{0,0,.0765f};
      float across=a.falloff(c*c,d,1);
      a.u=V{.0315f,0,0};a.v=V{0,0,.604f};
      float along=a.falloff(c*c,d,1);
      assert(a.bank()==bank&&across>=along);
      if(j==2048)assert(across>along+.17f);
      strip+=c*(along+across)/4096;
    }
    assert(abs(strip-1)<.000001);
  }
  assert(argc==2);
  FILE* f=fopen(argv[1],"rb");
  assert(f);
  int info[4];
  assert(fread(info,sizeof(int),4,f)==4&&info[3]==0);
  width=info[0];height=info[1];
  faces.resize(info[2]);
  assert(fread(faces.data(),sizeof(Patch),faces.size(),f)==faces.size());
  assert(loadCurves(f)&&faces.size()==size_t(info[2]+9));
  assert(fgetc(f)==EOF);
  fclose(f);
  for(int i=0;i<int(faces.size());i++)if(faces[i].mask&1)order.push_back(i);
  build(0,order.size());
  vector<C> field(width*height,C{{1.f,1.f,1.f},1.f,{}});
  auto close=[](float x,float y){assert(fabs(x-y)<.00001f);};
  int rays=0;
  for(int side:{-1,1}){
    const V d={float(side),0,0};
    for(int i=0;i<43;i++)for(int j=0;j<43;j++){
      const float u=(i+.4f)/43,v=(j+.4f)/43;
      const V p={2.f-side,v,-u};
      const auto h=trace<false>(p,d,3,-1);
      const auto shadow=trace<true>(p,d,3,-1);
      if(u+v<1){
        assert(h.id==4&&shadow.id==4);
        close(h.t,1);close(h.u,u-.5f);close(h.v,v-.5f);
        const V c=lookup(field,h).rgb;
        close(c.x,.9f);close(c.y,0);close(c.z,0);
      }else assert(h.id<0&&shadow.id<0);
      assert(trace<true>(p,d,.91f,-1).id<0);
      for(int k=0;k<6;k++)assert(trace<false>(p,d,3,k).id<0);
      rays+=9;
    }
    assert(trace<false>({-.73f,.25f,float(side)},{0,0,float(-side)},2,-1).id==9);
    assert(trace<false>({.27f,.25f,float(side)},{0,0,float(-side)},2,-1).id==-1);
    rays+=2;
  }
  for(int i=0;i<51;i++)for(int j=0;j<51;j++){
    const float u=(i+.23f)/26-1,v=(j+.32f)/26-1;
    const float r2=.75f*.75f, sq=u*u+v*v;
    const V d={0,-1,0};
    const auto cap=trace<false>({8+u,3,v},d,4,-1);
    const auto globe=trace<false>({13+u,3,v},d,4,-1);
    const auto tube=trace<false>({19+u,3,v},d,4,-1);
    assert((cap.id>=0)==(sq<=r2));
    assert((globe.id>=0)==(sq<=r2));
    const bool barrel=fabsf(u)<.825f&&v*v<r2;
    assert((tube.id>=0)==barrel);
    if(sq<r2){
      close(cap.t,2-.825f);
      close(globe.t,2-sqrtf(r2-sq));
    }
    if(barrel)close(tube.t,2-sqrtf(r2-v*v));
    assert(trace<false>({19+u,3,v},d,4,50).id<0);
    rays+=4;
  }
  // The final tube lies along world X. Compare all four quarter sheets
  // to their analytic normals, then follow light back from an independently
  // parameterised circle. Fill a real C field and check the two sides of
  // every quadrant boundary, including the last-to-first closure.
  int ring[]={48,53,49,52,48};
  for(int side=0;side<4;side++){
    const auto &a=faces[ring[side]],&b=faces[ring[side+1]];
    assert((a.mask&128)&&a.nx==5&&a.ny==11);
    for(int i=0;i<a.nx;i++)for(int j=0;j<a.ny;j++){
      Patch q=barrel(a,i);V p=onBarrel(q,j);
      assert(fabsf(p.x-19.f)<=.821f);
      close(hypotf(p.y-1,p.z),.7518f);
      close(q.n.sq(),1);close(q.u.dot(q.n),0);
      if(i==a.nx-1){
        const V seam=onBarrel(barrel(b,0),j);
        assert((p-seam).sq()<1.e-10f);
      }
      field[offset(a,i,j)]={{float(side)+j*.1f,0,0},float(side),{}};
    }
  }
  joinBarrels(field);
  for(int side=0;side<4;side++){
    const auto &a=faces[ring[side]],&b=faces[ring[side+1]];
    for(int j=0;j<a.ny;j++){
      const C& c=field[offset(a,4,j)];const C& d=field[offset(b,0,j)];
      close(c.rgb.x,d.rgb.x);close(c.reserve,d.reserve);
      close(c.reserve,.5f*(side+(side+1)%4));
      close(c.rgb.x,c.reserve+j*.1f);
    }
  }
  for(int i=0;i<720;i++)for(int j=0;j<16;j++){
    float t=(i+.25f)*pi/360,h=(j+.5f)/16-.5f;
    V r={0,cosf(t),sinf(t)},p={19+h*1.65f,1,0};
    auto q=trace<false>(p+r*1.5f,r*(-1),1,-1);
    assert(q.id>=48&&q.id<54);
    const auto& a=faces[q.id];
    assert(a.mask&128);
    close(q.t,.75f);close(q.v,-h*1.65f);
    const float angle=q.u*pi/(4*a.w);
    assert(fabsf(angle)<=pi*.25f);
    assert((a.n*cosf(angle)+a.u*sinf(angle)-r).sq()<1.e-10f);
    C c=lookup(field,q);close(c.rgb.x/.9f-c.reserve/.405f,.5f-h);
    assert(trace<true>(p+r*1.5f,r*(-1),1,q.id).id<0);
    rays+=2;
  }
  printf("PASS · %d silhouette, chart lookup, blocker range, transparent and self-shadow rays\n",rays);
}
