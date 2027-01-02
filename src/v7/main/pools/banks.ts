import {waters,sunLadders,diveLadders,type PoolLadder} from './data'
import {moonBasin} from '../moon/apertures'
import {rooms} from '../../shared/world'

// glsl receives metres in floor space from the actual liquid mesh. This
// representation costs no texture and keeps the drain lip and treads aligned
// as the water draws down. The result is (inward normal x,z, gap to shore).
type Bounds={l:number,r:number,t:number,b:number}
const f=(n:number)=>n.toFixed(6)
const rect=({l,r,t,b}:Bounds,pad:number)=>'vec4('+[l+pad,t+pad,r-pad,b-pad].map(f).join(',')+')'
function rails(list:PoolLadder[]){
  return list.map(({x,z,nx,nz})=>{
    const offset=[x+nx*.217,z+nz*.217],long=nx!==0
    return 'tubeEdge(edge,(at-vec2('+offset.map(f).join(',')+')).'+(long?'yx':'xy')+', '+(long?'true':'false')+');'
  }).join('\n')
}
const {sun,well,columns,abyss}=waters,wet=rooms.wet
export const bankProfile=/* glsl */`
vec3 rimEdge(vec2 at,vec4 rectangle){
  vec2 a=at-rectangle.xy,b=rectangle.zw-at;
  vec2 d=min(a,b);
  vec2 grad=sign(b-a);
  return d.x<d.y?vec3(grad.x,0.,d.x):vec3(0.,grad.y,d.y);
}
void tubeEdge(inout vec3 edge,vec2 a,bool rotated){
  vec2 v=vec2(a.x-(a.x<.0?-.308:.308),a.y);
  float d=length(v);
  if(d-.023<edge.z)edge=vec3((rotated?v.yx:v)/max(.0001,d),d-.023);
}
vec3 postEdge(vec2 v,float r){
  float d=length(v);
  return vec3(v/max(.0001,d),d-r);
}
vec3 tileEdge(vec2 offset,vec2 halfSize){
  vec2 d=max(vec2(0.),abs(offset)-halfSize)*sign(offset);
  return postEdge(d,0.);
}
vec3 nearEdge(vec3 a,vec3 b){return a.z<b.z?a:b;}
vec3 wetBoundary(vec2 at,float height){
  vec3 edge;
  if(leak.w>.5)return rimEdge(at,${rect({l:wet.l,r:wet.right,t:wet.t,b:wet.b},.102)});
  if(night>.5){
    edge=rimEdge(at,${rect(moonBasin,.009)});
    // Pairs of vertical handrail posts, including the long bathing rail.
    vec2 a=at-vec2(7.20,4.3775-1.571);
    a.y+=clamp(floor(-a.y/1.4138+.5),0.,5.)*1.4138;
    a.x-=a.x<.0?-1.33:1.33;
    if(abs(a.x)<.38)edge=nearEdge(edge,postEdge(a,.03));
    a=at-vec2(2.61,-12.9025+1.571);
    a.x-=a.x<.0?-.921:.921;
    if(abs(a.x)<.38)edge=nearEdge(edge,postEdge(a,.03));
    return vec3(-edge.y,edge.x,edge.z);
  }
  if(at.x>${f(sun.l-.2)}){
    edge=rimEdge(at,${rect(sun,.016)});
    ${rails(sunLadders)}
    // Above the final 330 mm tread there is no open water.
    if(at.y<-.04)edge=nearEdge(edge,tileEdge(at-vec2(18.4,-.355),vec2(1.008,.169)));
  }else if(at.y<${f(abyss.b+.05)}){
    edge=rimEdge(at,${rect(abyss,.016)});
    ${rails(diveLadders)}
    edge=nearEdge(edge,tileEdge(at-vec2(-8.25,-39.36),vec2(.09,.585)));
  }else if(at.x<${f(columns.r+.05)}){
    edge=rimEdge(at,${rect(columns,.001)});
    vec2 a=at-vec2(-34.56,-11.52);
    a.x-=3.25*clamp(floor(a.x/3.25+.5),0.,8.);
    a.y-=a.y<.0?-2.62:2.62;
    edge=nearEdge(edge,tileEdge(a,vec2(.4595)));
  }else{
    edge=rimEdge(at,${rect(well,.014)});
    // Move the water boundary down the thirteen actual treads. Do not
    // leave a stationary bright line behind when the pump is engaged.
    float covered=clamp(floor(13.*height/2.105),0.,12.);
    float end=8.055+covered*(3.87/13.);
    vec2 halfSpan=vec2((11.93-end)*.5,1.425);
    edge=nearEdge(edge,tileEdge(at-vec2(end+halfSpan.x,0.),halfSpan));
  }
  // P−1 reflects its local X axis. Return a world-space direction.
  return vec3(-edge.x,edge.y,max(.0,edge.z));
}
`
