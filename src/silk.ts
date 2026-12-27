import * as T from 'three'
import { bounce } from './bounce'
import { ductHangers, ductRuns, rackRows } from './levels'
import { seeded, type Uniforms } from './workshop'
import { lightCommon } from './surfaces'
import { wingLight } from './night'

// Abandoned tangle webs. Each supporting line droops independently, and
// secondary threads are tied to points on the actual sagging polylines.
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
type Point = T.Vector3
function tangle(seed: number) {
  const rand = seeded(seed)
  const xyz: number[] = [],
    tangents: number[] = [],
    profile: number[] = [],
    tri: number[] = []
  const kink = seeded(seed ^ 0x139aa83)
  function fibre(a: Point, b: Point, thickness: number, slack: number) {
    const span = a.distanceTo(b)
    const n = Math.max(2, Math.ceil(span * 15))
    const path: Point[] = []
    // A loaded guy sags in short spans between the two crossing ties.
    // Give it a small pull into the tangle, strongest at the tie.
    const cross = 0.24 + 0.49 * kink()
    const sidePull = Math.min(0.016, span * 0.023)
    const pull = v(sidePull * (kink() - 0.5), sidePull * (kink() - 0.85), sidePull * (kink() - 0.5))
    const x = (rand() - 0.5) * slack,
      z = (rand() - 0.5) * slack
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const bight = t * (1 - t) * 4
      path.push(
        a
          .clone()
          .lerp(b, t)
          .addScaledVector(v(x, -slack, z), bight)
          .addScaledVector(pull, Math.min(t / cross, (1 - t) / (1 - cross)))
      )
    }
    const dir = new T.Vector3()
    for (const [i, p] of path.entries()) {
      dir.subVectors(path[Math.min(i + 1, n)], path[Math.max(i - 1, 0)]).normalize()
      // A few dust knots interrupt nearly clear spans. The knots are
      // anchored in the catenary, so that they hold still across fields.
      const width = thickness * (0.196 + 0.936 * rand() + (rand() > 0.952 ? 0.774 : 0))
      const k = xyz.length / 3
      for (const sign of [-1, 1]) {
        xyz.push(p.x, p.y, p.z)
        tangents.push(dir.x, dir.y, dir.z)
        profile.push(sign, width)
      }
      if (i) tri.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
    return (t: number) => {
      const i = Math.min(n - 1, Math.floor(t * n))
      return path[i].clone().lerp(path[i + 1], t * n - i)
    }
  }
  function nest(root: Point, a: Point, b: Point, load = 1) {
    const size = a.distanceTo(b)
    const side = fibre(root, b, load * 0.00082, size * 0.049)
    const stay = fibre(root, a, load * 0.00076, size * 0.022)
    const lines = [fibre(a, b, load * 0.00091, size * (0.14 + 0.094 * rand()))]
    for (let i = 0; i < 18; i++) {
      const fraction = 0.04 + 0.89 * rand()
      const left = stay(fraction)
      const right = side(0.066 + 0.828 * rand())
      lines.push(
        fibre(
          left,
          right,
          load * (0.00017 + 0.00049 * rand()),
          left.distanceTo(right) * (0.026 + 0.167 * rand())
        )
      )
    }
    // Irregular diagonal ties and torn ends. No membrane, facing card
    // or repeated radial motif. Every thread has a depth in the room.
    const pick = () => lines[Math.floor(rand() * lines.length)](rand())
    for (let i = 0; i < Math.round(66 * load); i++) {
      const p = pick(),
        q = pick()
      fibre(p, q, (0.000151 + rand() * 0.000422) * load, p.distanceTo(q) * rand() * 0.102)
    }
    for (let i = 0; i < 4; i++) {
      const p = lines[0](rand())
      const loose = p
        .clone()
        .add(v(0.024 * (rand() - 0.5), -(0.027 + 0.127 * rand()) * load, 0.038 * (rand() - 0.5)))
      fibre(p, loose, load * (i === 0 ? 0.00111 : 0.00051), 0.009)
      if (i === 0) fibre(loose, pick(), 0.00045, 0.021)
    }
  }
  function mesh(material: T.ShaderMaterial) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setAttribute('strand', new T.Float32BufferAttribute(tangents, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(profile, 2))
    g.setIndex(tri)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    const m = new T.Mesh(g, material)
    m.renderOrder = 2
    return m
  }
  return { mesh, nest, fibre }
}

// Expand across the fibre by a pixel, then integrate its actual width
// into the opacity. Bare silk is practically invisible in 480i. Dust
// catches the light along the heavier strands and at the intersections.
const vertex =
  bounce +
  /* glsl */ `
attribute vec3 strand;
uniform vec2 size;
varying vec3 P,room,fibreDir;
varying vec2 width;
void main(){
 P=position;fibreDir=strand;
 vec4 a=projectionMatrix*viewMatrix*vec4(P,1.);
 vec4 t=projectionMatrix*viewMatrix*vec4(strand,0.);
 vec2 axis=(t.xy*a.w-a.xy*t.w)*size;
 axis/=max(length(axis),.00001);
 float coverage=uv.y*size.y*projectionMatrix[1][1]*.5/max(.12,a.w);
 float support=1.029+.293*coverage;
 a.xy+=vec2(axis.y,-axis.x)*(uv.x*2.*support/size)*a.w;
 width=vec2(uv.x,coverage/support);
 vec3 d=vec3(.527,.647,.551);
 vec3 probe=P-vec3(.121,.105,.028);
 room=.46*diffuseAt(probe,d)+.54*diffuseAt(probe,-d);
 gl_Position=a;
}`
const fragment =
  lightCommon +
  wingLight +
  /* glsl */ `
varying vec3 P,room,fibreDir;
varying vec2 width;
void main(){
 vec3 toEye=cameraPosition-P;
 float d=length(toEye);
 float light=1.-smoothstep(3.8,8.02,d);
 float opacity=light*max(.0,1.-abs(width.x))*min(1.,width.y*(1.+.218*smoothstep(1.8,3.7,d)));
 if(opacity<.00053)discard;
 vec3 tangent=normalize(fibreDir);
 vec3 V=toEye/max(.001,d);
 vec3 L=normalize(beamOrigin-P);
 vec3 beam=torch(P,L);
 vec3 glow=room*failingTube(P);
 vec2 p=vec2(P.x+.731*P.z,P.y-.286*P.z);
 float clump=texture2D(tField,p*2.41).r;
 float dust=texture2D(tField,p*9.78).g;
 // A dusty strand reflects its surroundings. Only a short length of a
 // curved fibre faces the half vector of the camera lamp at a time.
 float spec=exp(-sq(dot(tangent,normalize(L+V))*5.82));
 float lint=smoothstep(.31,.76,.58*clump+.42*dust);
 vec3 pigment=mix(vec3(.692,.697,.646),vec3(.819,.762,.661),lint);
 vec3 scatter=glow*(1.38+.561*lint)+.122*sqrt(max(glow,vec3(0.)));
 vec3 direct=beam/(1.+.324*beam);
 vec3 c=pigment*(scatter+direct*(.173+.118*lint))+.139*spec*direct;
 gl_FragColor=vec4(airOf(c,P),min(.615,opacity*(.528+.44*lint+.067*spec)));
}`

export function cobwebs(u: Uniforms, group: T.Group) {
  const material = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const meshes: T.Mesh[] = []
  function set(seed: number, build: (threads: ReturnType<typeof tangle>) => void) {
    const t = tangle(seed)
    build(t)
    const mesh = t.mesh(material)
    meshes.push(mesh)
    group.add(mesh)
  }
  // Sheltered side of the loading well. One anchor is the cantilever
  // supporting the drop rod. The other end lies on the standing seam.
  const x = ductRuns[2],
    left = x - 0.504
  set(3139, ({ nest, fibre }) => {
    const z = ductHangers[9]
    nest(v(left, 3.497, z), v(left, 3.092, z), v(x - 0.229, 3.559, z - 0.621), 1.107)
    nest(v(left, 2.975, z), v(left, 3.253, z), v(x - 0.44, 2.944, z - 0.505), 1.11)
    const silk = fibre(v(left, 3.382, z), v(x - 0.44, 2.944, z + 0.572), 0.000962, 0.104)
    fibre(silk(0.64), v(left, 2.984, z), 0.00084, 0.026)
    const a = ductHangers[8]
    nest(v(left, 2.969, a), v(left, 3.309, a), v(x - 0.44, 2.944, a + 0.548), 0.92)
    nest(v(left, 3.495, a), v(x - 0.237, 3.557, a - 0.717), v(left, 3.205, a), 0.75)
    const b = ductHangers[7]
    nest(v(left, 2.766, b), v(left, 3.146, b), v(x - 0.442, 2.811, b + 0.508), 0.95)
  })
  for (const [j, i] of [
    [0, 3],
    [1, 14],
    [2, 10],
    [2, 5],
  ]) {
    set(5429 + 188 * i, ({ nest }) => {
      const z = ductHangers[i],
        x = ductRuns[j]
      nest(v(x + 0.939, 2.828, z), v(x + 0.942, 3.284, z), v(x + 0.836, 2.886, z - 0.481), 0.833)
      nest(v(x + 0.834, 2.647, z), v(x + 0.411, 2.648, z), v(x + 0.836, 2.779, z + 0.529), 0.832)
      nest(v(x - 0.502, 2.639, z), v(x - 0.446, 2.677, z - 0.517), v(x - 0.504, 2.952, z), 0.68)
    })
  }
  // Sagging feeder corners, out of reach of routine maintenance.
  for (const x of [rackRows[1], rackRows[3]])
    set(2305 + Math.round(x), ({ nest }) => {
      nest(v(x - 0.4, 7.051, 9.61), v(x - 0.4, 7.448, 9.61), v(x - 0.38, 7.122, 10.244), 0.923)
      nest(v(x - 0.394, 6.961, 13.09), v(x - 0.381, 6.984, 12.584), v(x - 0.252, 6.656, 14.037), 0.72)
    })
  set(3724, ({ nest }) => {
    nest(v(51.553, 7.04, 2.59), v(51.553, 7.484, 2.59), v(51.677, 7.125, 3.137), 0.92)
    nest(v(51.553, 7.038, 1.69), v(52.15, 7.038, 1.69), v(51.737, 7.063, 1.161), 0.86)
    nest(v(51.554, 7.112, -1.137), v(51.737, 7.17, -1.611), v(51.553, 7.538, -1.137), 0.79)
  })
  return (eye: T.Vector3) => {
    for (const web of meshes) web.visible = web.geometry.boundingBox!.distanceToPoint(eye) < 8.75
  }
}
