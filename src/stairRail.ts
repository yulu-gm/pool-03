import * as T from 'three'
import { SEA, railSeat, type Plan, type V } from './plan'
import { bounce } from './bounce'

type Add = (geometry: T.BufferGeometry, p: V, c: V, finish: number) => void
const steel: V = [0.69, 0.724, 0.728],
  collar: V = [0.54, 0.573, 0.587],
  seal: V = [0.035, 0.038, 0.036]
const tau = 2 * Math.PI
const radius = 0.0254,
  post = 0.018,
  bend = 0.155

// Use the actual tops of the tiled cheek walls. The first socket must
// clear the parapet behind it, the last sits below the water line.
export function stairRail(plan: Plan, [x, datum, lip]: V, add: Add) {
  const curb = plan.curbs.find(({ wall: [l, r] }) => x > l && x < r)
  if (!curb || curb.tops.length < 2) throw Error('Missing pool stair mounting surfaces')
  const caps = curb.tops.map(([, , lo, hi, y]) => ({ z: (lo + hi) * 0.5 - lip, y: y - datum }))
  const first = caps[0],
    last = caps[caps.length - 1]
  const slope = (first.y - last.y) / (last.z - first.z)
  const crown = (z: number) => first.y + 0.825 - slope * (z - first.z)
  const theta = Math.PI / 2 + Math.atan(slope)
  const z0 = first.z + bend,
    z1 = last.z - bend
  const y0 = crown(z0 - bend * Math.cos(theta)) - bend * Math.sin(theta)
  const y1 = crown(z1 - bend * Math.cos(theta)) - bend * Math.sin(theta)

  // A mandrel bend at either end and an exactly straight centre span.
  // Keep all rings tangent, with no coincident tube ends or spline sag.
  const rings = [{ z: first.z, y: first.y + 0.018, a: 0 }]
  for (const end of [0, 1]) {
    const count = end ? 10 : 15
    for (let j = 0; j <= count; j++) {
      const a = end ? theta + ((Math.PI - theta) * j) / count : (theta * j) / count
      rings.push({ z: (end ? z1 : z0) - bend * Math.cos(a), y: (end ? y1 : y0) + bend * Math.sin(a), a })
    }
  }
  // Refraction changes the projected height only below the interface.
  // A ring exactly at the waterline keeps the dry segment plumb.
  const waterline = SEA - datum
  const end = last.y + 0.018
  if (y1 > waterline && end < waterline) {
    for (let i = 0; i < 4; i++)
      rings.push({ z: last.z, y: waterline + ((end - waterline) * i) / 4, a: Math.PI })
  }
  rings.push({ z: last.z, y: end, a: Math.PI })
  const sides = 24
  const sweep = new T.CylinderGeometry(1, 1, 1, sides, rings.length - 1, true)
  let distance = 0
  for (const [i, { z, y, a }] of rings.entries()) {
    if (i) distance += Math.hypot(z - rings[i - 1].z, y - rings[i - 1].y)
    for (let j = 0; j <= sides; j++) {
      const t = (j * tau) / sides,
        k = i * (sides + 1) + j
      const nx = Math.sin(t),
        ny = Math.cos(t) * Math.sin(a),
        nz = -Math.cos(t) * Math.cos(a)
      sweep.attributes.position.setXYZ(k, radius * nx, y + radius * ny, z + radius * nz)
      sweep.attributes.normal.setXYZ(k, nx, ny, nz)
      sweep.attributes.uv.setXY(k, distance, t * radius)
    }
  }
  add(sweep, [0, 0, 0], steel, 9)

  function socket(z: number, y: number, r: number) {
    add(new T.CylinderGeometry(0.066, 0.07, 0.007, 24), [0, y + 0.0019, z], seal, 0)
    const profile = [
      [0.068, 0.004],
      [0.068, 0.01],
      [0.065, 0.014],
      [0.044, 0.014],
      [r + 0.011, 0.017],
      [r + 0.008, 0.024],
      [r + 0.007, 0.033],
      [r + 0.005, 0.035],
      [r + 0.0003, 0.035],
    ]
    add(
      new T.LatheGeometry(
        profile.map(([w, h]) => new T.Vector2(w, h)),
        24
      ),
      [0, y, z],
      collar,
      11
    )
    add(new T.CylinderGeometry(r + 0.002, r + 0.003, 0.004, 24), [0, y + 0.036, z], seal, 0)
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3 + 0.32,
        px = 0.052 * Math.sin(a),
        pz = z + 0.052 * Math.cos(a)
      add(new T.CylinderGeometry(0.009, 0.0098, 0.0027, 12), [px, y + 0.0149, pz], steel, 11)
      add(new T.CylinderGeometry(0.0066, 0.0072, 0.006, 6), [px, y + 0.0187, pz], collar, 11)
      add(new T.CylinderGeometry(0.0024, 0.0024, 0.001, 6), [px, y + 0.0214, pz], seal, 0)
    }
  }
  socket(first.z, first.y, radius)
  socket(last.z, last.y, radius)
  for (let i = 1; i < caps.length - 1; i++) {
    if (!railSeat(i, caps.length)) continue
    const { y, z } = caps[i]
    socket(z, y, post)
    // Fish-mouth the end to the sloping rail. The outward lip on the
    // second ring is a small continuous weld, seated into the tube.
    const shaft = new T.CylinderGeometry(post, post, 1, 16, 3, true)
    for (let j = 0; j < shaft.attributes.position.count; j++) {
      const row = Math.floor(j / 17)
      const a = ((j % 17) * tau) / 16
      const r = post + (row === 1 ? 0.0018 : row === 0 ? 0.001 : 0)
      const px = r * Math.sin(a),
        dz = r * Math.cos(a)
      const seat = crown(z + dz) - Math.sqrt((radius * radius - px * px) * (1 + slope * slope))
      const h = row === 3 ? y + 0.02 : seat + [0.0008, -0.0027, -0.006][row]
      shaft.attributes.position.setXYZ(j, px, h, dz)
      shaft.attributes.uv.setXY(j, h - y - 0.036, a * post)
      const weld = row === 0 ? 0.48 : row === 2 ? -0.42 : 0
      shaft.attributes.normal.setXYZ(j, Math.sin(a), weld, Math.cos(a))
    }
    add(shaft, [0, 0, z], steel, 10)
  }
}

// One set of actual emitters for the satin treads and the steel tubing.
export function stairLights(plan: Plan) {
  const panels = plan.lamps.filter(({ p: [x, y, z] }) => x > 5.98 && x < 16 && y > 5 && z < -39.52)
  return {
    lampPlane: { value: panels[0].p[1] },
    stairLamps: { value: panels.map(({ p, sz }) => new T.Vector4(p[0], p[2], sz[0] / 2, sz[1] / 2)) },
  }
}

export const stairSources = /* glsl */ `
uniform vec4 stairLamps[PANELS];
uniform float lampPlane;
float aperture(vec2 q,vec2 extent,float s){
  vec2 a=smoothstep(-s,s,extent-q)-smoothstep(-s,s,-extent-q);
  return a.x*a.y;
}
vec3 stairGlint(vec3 p,vec3 r,bool east,float cone){
  vec3 glint=vec3(.0);
  if(east&&r.y>.04){
    float d=(lampPlane-p.y)/r.y;
    vec2 hit=p.xz+d*r.xz;
    for(int i=0;i<PANELS;i++){
      vec4 lamp=stairLamps[i];
      glint+=vec3(1.,.923,.73)*aperture(hit-lamp.xy,lamp.zw,d*cone+.024);
    }
  }else if(!east){
    float d=(p.z+53.56)/max(.05,-r.z);
    vec2 q=p.xy+d*r.xy-vec2(-3.5,5.495);
    float front=aperture(q,vec2(2.01,2.445),d*cone+.027)*smoothstep(.04,.26,-r.z);
    d=(p.x+10.8)/max(.05,-r.x);
    q=p.zy+d*r.zy;
    vec2 bay=vec2(mod(q.x+53.56,5.75)-2.875,q.y-7.4);
    float side=aperture(bay,vec2(1.405,2.39),d*cone+.031)*smoothstep(.04,.26,-r.x);
    side*=smoothstep(-53.56,-52.09,q.x)*(1.-smoothstep(-32.03,-30.56,q.x));
    glint=vec3(1.,.983,.91)*front+vec3(.594,.813,1.)*side;
  }
  return glint;
}
`

export const stairSteel =
  bounce +
  stairSources +
  /* glsl */ `
uniform vec2 lens,size;
// The cylindrical surface sees a narrow image of the surrounding room.
// Project the gallery, ceiling, opposite openings and submerged treads
// in the reflection direction. Blur their boundaries as the cone widens.
vec3 roomImage(vec3 p,vec3 r,bool east,float spread){
  vec2 lo=east?vec2(5.98,-53.56):vec2(-10.,-53.56);
  vec2 hi=east?vec2(20.48,-39.84):vec2(5.34,-30.56);
  vec2 farWall=mix(lo,hi,step(vec2(.0),r.xz));
  vec2 d=abs(farWall-p.xz)/max(abs(r.xz),vec2(.001));
  float side=min(d.x,d.y);
  vec3 hit=p+r*side;
  float blur=.036+spread*side;
  float ceiling=east?5.45:10.7;
  float fromTop=smoothstep(-blur,blur,hit.y-ceiling);
  float gallery=smoothstep(-blur,blur,-48.44-hit.z);
  float water=1.-smoothstep(-blur,blur,hit.y+.115);
  float band=1.-smoothstep(.0,blur+.153,abs(hit.y-.04));
  vec3 wall=east?vec3(.065,.057,.036):vec3(.112,.154,.169);
  if(east){
    float arch=aperture(hit.zy-vec2(-44.33,.859),vec2(1.865,1.33),blur);
    wall+=vec3(.037,.094,.128)*arch*(1.-smoothstep(5.98,6.23,hit.x));
  }
  vec3 image=wall*(1.-.74*band);
  image=mix(image,wall*vec3(1.56,1.64,2.04),fromTop);
  vec3 wet=east?vec3(.008,.016,.014):vec3(.009,.058,.071);
  image=mix(image,mix(wet,wall,gallery),water);
  float drop=-(r.y+.40909*r.z);
  float t=(p.y-2.70+.40909*(p.z+48.44))/max(.02,drop);
  vec2 foot=p.xz+r.xz*t;
  if(drop>.0&&t>.0){
    float floorBlur=t*spread+.048;
    vec2 center=vec2(east?10.74:-3.5,-44.48);
    float tread=aperture(foot-center,vec2(east?1.64:2.01,3.96),floorBlur);
    image=mix(image,wall*vec3(1.19,1.29,1.73),tread*smoothstep(.0,.075,drop));
  }
  return image;
}
vec3 stairMetal(vec3 p,vec3 n,vec3 v,vec3 c,vec2 uv,float finish,float sun,vec3 torchLight){
  bool hardware=finish>10.5;
  bool east=p.x>5.66;
  // Mirror the pool itself, not the cubemap from the other end of the
  // building. Clamp broad reflections to the room's baked irradiance.
  vec2 q=hardware?p.xz:uv;
  vec3 tool=texture2D(tField,q*vec2(1.12,22.6)).rgb-.5;
  vec3 tarnish=texture2D(tField,p.zy*.89+p.x*.31).rgb;
  float tide=exp(-abs(p.y+.107)*29.);
  float dull=smoothstep(.46,.93,tarnish.x*.71+tarnish.y*.41)+.41*tide;
  float pixel=length(cameraPosition-p)*2.*lens.y/max(size.y,1.);
  float angle=pixel/(finish<9.5?${radius}:${post});
  float thin=smoothstep(.18,1.,angle);
  float spread=min(.47,.058+.055*dull+.132*thin+.174*length(fwidth(n))+(hardware?.051:.0));
  vec3 r=reflect(-v,normalize(n+.017*tool+.014*(tarnish-.5)));
  float edge=pow(1.-sat(dot(v,n)),4.);
  vec3 ambient=diffuseAt(p+n*.164,n);
  vec3 room=diffuseAt(p+r*.173,r);
  float gloss=hardware?.37:.63;
  vec3 light=roomImage(p,r,east,spread);
  vec3 steel=.105*ambient+.117*room+light*gloss;
  float horizon=1.-smoothstep(.0,.146+spread,abs(r.y+.044));
  steel*=1.-.47*horizon;
  steel+=.086*sun*sunColor;
  // A finite image of each ceiling panel, broadened by the brush and
  // by the pixel footprint. Small highlights lose energy as they spread.
  // For a round section the reflected direction sweeps twice the
  // surface arc. The same pixel spans more arc near the silhouette.
  float cone=min(.98,max(spread,.74*angle/max(.37,abs(dot(v,n)))));
  vec3 glint=stairGlint(p,r,east,cone);
  float haze=hardware?.44:.773;
  steel+=glint*haze*(.87-.34*dull);
  // The reflected image becomes smaller than a pixel on the far rail.
  // Approach the directional irradiance instead of flashing white dots.
  steel=mix(steel,.29*ambient+.19*room,.65*thin);
  steel+=torchLight*(.037+.239*pow(sat(dot(v,n)),41.));
  float spots=smoothstep(.58,.83,texture2D(tField,p.xy*4.2+p.zy*3.62).g);
  float patina=spots*(.099+.56*tide+.117*(1.-smoothstep(.0,.44,p.y)));
  float weld=finish>9.5&&!hardware?1.-smoothstep(.0,.033,min(uv.x,.762-uv.x)):.0;
  // A ground butt joint between two stock lengths of tube.
  if(finish<9.5) {
    float width=max(fwidth(uv.x),.0004);
    float seam=abs(uv.x-4.490);
    weld=(1.-smoothstep(.0,.005+width,seam))*min(1.,.0038/width);
    dull+=.427*(1.-smoothstep(.001,.018,seam));
  }
  steel*=c*(1.01+.504*edge)*(1.+.393*tool.r+.213*tool.b-.33*weld);
  steel*=1.-vec3(.092,.144,.21)*dull;
  return mix(steel,vec3(.073,.065,.044),patina)+.004+.008*tide;
}
`
