import * as T from 'three'
import { cameraRig, fieldCoat, head, joints, left, right, torso } from './fieldCoat'
import type { Operator } from './operator'

// Only the glass of the ticket cabinet sees this mesh. All the bone
// transforms are uploaded together, with no extra render target, lights,
// texture or per-frame vertex generation.
export function reflectedOperator(mobile: boolean) {
  const scene = new T.Scene()
  const bones = Array.from({ length: joints }, () => new T.Matrix4())
  const material = new T.ShaderMaterial({
    uniforms: { bones: { value: bones } },
    vertexShader: /* glsl */ `
      attribute vec3 pigment;
      attribute float coating;
      uniform mat4 bones[${joints}];
      varying vec3 local,world,N;
      varying vec4 surface;
      varying float cover;
      // The ceiling bank is a broad source. Its projection past the
      // camera and raised sleeves changes with the grip, not with the
      // reflected viewing direction.
      float shadow(vec3 centre,float radius){
        vec3 d=centre-world;
        vec3 l=normalize(vec3(.39,1.,-.35));
        float run=dot(d,l);
        return smoothstep(.0,.089,run)*(1.-smoothstep(.17*radius,radius+.409*max(.0,run),length(d-run*l)));
      }
      void main(){
        int slot=int(coating);
        mat4 joint=bones[slot%16];
        int bone=slot%16;
        surface=vec4(pigment,float(slot/16));
        local=position;
        world=(joint*vec4(position,1.)).xyz;
        cover=0.;
        if(bone<${cameraRig}||bone==${left}||bone==${right}){
          cover=shadow((bones[${cameraRig}]*vec4(0.,0.,.173,1.)).xyz,.142);
          if(bone==${torso}){
            vec4 elbow=vec4(0.,.37,0.,1.);
            cover=max(cover,shadow((bones[${left + 1}]*elbow).xyz,.137));
            cover=max(cover,shadow((bones[${right + 1}]*elbow).xyz,.137));
            cover=max(cover,shadow(bones[${head}][3].xyz,.149));
          }
        }
        mat3 m=mat3(joint);
        vec3 scale=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
        N=normalize(m*(normal/max(scale,vec3(.0001))));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 local,world,N;
      varying vec4 surface;
      varying float cover;
      float mark(float d,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(d));}
      void main(){
        vec3 n=normalize(N),v=normalize(cameraPosition-world);
        vec3 ink=surface.rgb;
        float m=surface.w;
        float edge=1.-abs(dot(n,v));
        vec3 tube=normalize(vec3(.39,1.,-.35));
        float top=max(.0,dot(n,tube));
        float ambient=.203+.099*max(.0,n.y)+.221*max(.0,n.x);
        vec3 light=vec3(1.065,1.,.877)*(ambient+.921*top)*(1.-.396*cover);
        light+=vec3(.187,.232,.303)*max(.0,dot(n,vec3(-.35,.282,.891)));
        float shine=.007;
        if(m<2.5){
          // Stretch the folds around the elbow. The grain and seams are
          // in the rest pose so they cannot slide as the camera turns.
          float warp=sin(dot(local,vec3(55.1,16.13,29.7)));
          float rumple=sin(43.*local.y+19.*local.x+warp*1.3);
          float thread=sin(108.*local.x+17.*local.z);
          ink*=.917+.081*warp+.081*rumple+.037*thread;
          if(m>1.5){
            float hem=mark(local.y+.063*warp-.791,.017,.019);
            float pull=mark(local.y-.063*thread-.32,.021,.029);
            ink*=1.-.247*hem-.123*pull;
          }
          if(m>.5&&m<1.5&&local.z<.0){
            float x=local.x+.004*warp,y=local.y;
            float aa=clamp(fwidth(x)*.69,.002,.029);
            float zipper=mark(x,.013,aa);
            float tab=mark(x,.008,aa)*mark(y-.848,.034,.013);
            float pocket=mark(abs(x)-.113,.064,aa)*mark(y-.586-.273*x,.029,.024);
            float fold=mark(abs(x)-.141,.031,aa)*mark(y-.181+abs(x)*1.35-.136,.114,.039);
            float yoke=mark(y-.746+.329*abs(x),.017,.022);
            ink*=1.-.482*zipper-.39*pocket-.39*fold-.382*yoke;
            ink*=.539+.461*smoothstep(-.154,-.067,y);
            ink+=vec3(.193,.168,.108)*tab;
            float strap=mark(x-.341*y+.167,.024,aa);
            float welt=mark(abs(x-.341*y+.167)-.021,.003,aa);
            ink=mix(ink,vec3(.013,.018,.019)+.041*welt,strap);
            light*=.65+.35*smoothstep(-.164,.011,y);
            light*=1.-.343*smoothstep(.613,1.14,y);
          }
          light*=.84+.16*smoothstep(.33,1.11,world.y);
        }else if(m<4.5){
          light*=.713;
          shine=.006;
        }else{
          // Brushed housing, rubber eyecup, aluminium focus rings and
          // one low amber lamp beside the objective.
          vec3 r=reflect(-v,n);
          float strip=pow(max(.0,dot(r,tube)),16.);
          shine=m<5.5?.018:.068;
          ink+=vec3(.51,.56,.58)*strip*shine*9.;
          if(m>6.5&&m<7.5){
            vec2 p=local.xy/.051;
            float radius=length(p);
            float aa=clamp(fwidth(radius)*.71,.043,.269);
            float rim=mark(radius-.885,.049,aa);
            // Resolve the focus ring analytically. At 288 px a thin
            // geometric rim broke into a row of dots. Reflected light
            // moves across the front element as the camera tilts.
            float streak=mark(p.y+.26-.19*p.x-.38*r.y,.079,.116)*mark(p.x+.13-.29*r.z,.367,.18);
            ink=vec3(.006,.007,.016)+vec3(.061,.089,.143)*dot(p,p);
            ink*=1.-.836*smoothstep(.677-aa,.697+aa,radius);
            ink+=vec3(.52,.679,.845)*streak+vec3(.296,.351,.407)*rim;
          }
          if(m>7.5&&m<8.5)light+=vec3(.73,.42,.12);
        }
        gl_FragColor=vec4(ink*light+vec3(.74,.851,.916)*edge*edge*shine,1.);
      }`,
  })
  const coat = new T.Mesh(fieldCoat(mobile), material)
  coat.frustumCulled = false
  scene.add(coat)
  const up = new T.Vector3(0, 1, 0),
    lat = new T.Vector3(),
    back = new T.Vector3(),
    travel = new T.Vector3()
  const xAxis = new T.Vector3(),
    yAxis = new T.Vector3(),
    zAxis = new T.Vector3()
  const pole = new T.Vector3(),
    hinge = new T.Vector3(),
    along = new T.Vector3()
  // The +Y column carries the exact bone length. Projecting the same
  // lateral axis onto each joint keeps the weave from spinning.
  function link(slot: number, a: T.Vector3, b: T.Vector3) {
    yAxis.subVectors(b, a)
    zAxis.crossVectors(lat, yAxis).normalize()
    xAxis.crossVectors(yAxis, zAxis).normalize()
    bones[slot].makeBasis(xAxis, yAxis, zAxis).setPosition(a)
  }
  function pair(slot: number, a: T.Vector3, b: T.Vector3, upper: number, lower: number) {
    along.subVectors(b, a)
    const run = Math.max(0.001, along.length())
    along.multiplyScalar(1 / run)
    const chord = (upper * upper - lower * lower + run * run) / (2 * run)
    pole.addScaledVector(along, -pole.dot(along)).normalize()
    hinge
      .copy(a)
      .addScaledVector(along, chord)
      .addScaledVector(pole, Math.sqrt(Math.max(0.001, upper * upper - chord * chord)))
    link(slot, a, hinge)
    link(slot + 1, hinge, b)
  }
  const pelvic = new T.Vector3(),
    chest = new T.Vector3(),
    neck = new T.Vector3()
  const tilt = new T.Euler()
  const stance = new T.Vector3(),
    wrist = new T.Vector3(),
    start = new T.Vector3(),
    ankle = new T.Vector3()
  function pose(view: T.PerspectiveCamera, p: Operator, firstPerson = false) {
    const stride = p.stride,
      sway = stride * Math.cos(p.phase)
    const yaw = p.angle - 0.141 + 0.061 * sway
    lat.set(Math.cos(yaw), 0, -Math.sin(yaw))
    back.crossVectors(lat, up)
    const rig = bones[cameraRig]
    rig.makeRotationFromQuaternion(view.quaternion).setPosition(view.position)
    neck.set(-0.044, -0.006, 0.351).applyMatrix4(rig)
    neck.y = T.MathUtils.clamp(neck.y, view.position.y - 0.082, view.position.y + 0.057)
    bones[head]
      .makeRotationFromEuler(tilt.set(view.rotation.x * 0.594, view.rotation.y, view.rotation.z * 0.6, 'YXZ'))
      .setPosition(neck)
    stance.set(p.x, p.floor, p.z)
    pelvic
      .copy(stance)
      .addScaledVector(lat, -0.042 + 0.024 * sway)
      .addScaledVector(up, 0.873 - 0.341 * p.crouch)
      .addScaledVector(back, 0.391 + 0.126 * p.crouch - 0.066 * stride)
    chest
      .copy(neck)
      .addScaledVector(lat, 0.013 + 0.009 * sway)
      .addScaledVector(up, -0.25)
      .addScaledVector(back, 0.022)
    chest.y = T.MathUtils.clamp(chest.y, pelvic.y + 0.316, pelvic.y + 0.487)
    // The taped-on lens projects forward of the belt. Looking down moves
    // the viewfinder, not the shoulder and belt over the toes.
    if (firstPerson) chest.copy(pelvic).addScaledVector(up, 0.409).addScaledVector(back, 0.031)
    link(torso, pelvic, chest)
    travel.set(p.vx, 0, p.vz)
    if (travel.lengthSq() < 0.03) travel.copy(back).negate()
    travel.normalize()
    for (const s of [-1, 1]) {
      const side = s > 0 ? right : left
      start.set(s * 0.198, s > 0 ? 0.936 : 0.896, -0.007).applyMatrix4(bones[torso])
      if (s > 0) wrist.set(0.102, -0.071, 0.195)
      else wrist.set(-0.09, -0.101, 0.133)
      wrist.applyMatrix4(rig)
      pole
        .copy(up)
        .negate()
        .addScaledVector(lat, s > 0 ? 0.59 : -0.194)
        .addScaledVector(back, -0.47)
      pair(side, start, wrist, 0.308, 0.266)

      start.copy(pelvic).addScaledVector(lat, s * 0.094)
      const reach = (0.309 - 0.13 * p.step) * s * sway
      const rise = 0.092 * stride * Math.max(0, -s * Math.sin(p.phase))
      ankle
        .copy(stance)
        .addScaledVector(lat, s * 0.127 - 0.039)
        .addScaledVector(back, 0.411 + s * 0.098 * (1 - stride))
        .addScaledVector(travel, reach)
        .addScaledVector(up, 0.083 + rise)
      pole
        .copy(back)
        .negate()
        .addScaledVector(lat, s * (0.246 + 0.25 * p.crouch))
      const foot = p.feet?.[s < 0 ? 0 : 1]
      if (foot) ankle.set(foot.x, foot.y, foot.z)
      pair(side + 2, start, ankle, 0.435, 0.411)
      bones[side + 4]
        .makeRotationFromEuler(tilt.set(foot?.pitch ?? 0, foot?.angle ?? yaw - s * 0.124, 0, 'YXZ'))
        .setPosition(ankle)
    }
  }
  function draw(
    renderer: T.WebGLRenderer,
    view: T.PerspectiveCamera,
    film: T.PerspectiveCamera,
    p: Operator
  ) {
    pose(view, p)
    const clearing = renderer.autoClear
    renderer.autoClear = false
    try {
      renderer.render(scene, film)
    } finally {
      renderer.autoClear = clearing
    }
  }
  return { draw, pose, bones, coat }
}
