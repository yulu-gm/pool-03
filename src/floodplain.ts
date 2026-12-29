import * as T from 'three'
import type { Kit } from './workshop'
import { M, SEA, type V, type Plan } from './plan'

// The blade plane and its frame share one wall datum.
const intakeX = 15.51,
  intakeZ = -39.52
export const floodWear = /* glsl */ `
    if(flooded>.0&&abs(n.y)<.5&&P.y<.713) {
      vec2 support=vec2(P.x+P.z,P.y);
      vec3 pores=texture2D(tField,support*vec2(2.751,5.913)+.047*grain.gr).rgb;
      float aa=min(.021,footprint*.68);
      // Exposed porous liner above the curled lower edge of one dropped lap.
      if(n.z>.9&&abs(P.z+37.14)<.003&&P.x<13.38&&P.x>12.756){
        float along=P.x-12.779;
        float torn=along-.068-.49*(.476-P.y)+.033*(pores.r-.41)+.043*(grain.b-.47);
        float loss=(1.-smoothstep(-aa,.008+aa,torn))*smoothstep(.11,.141,P.y);
        float edge=1.-smoothstep(.0,.006+aa,abs(torn));
        vec3 lining=vec3(.362,.287,.178)*(.551+.418*pores.g+.362*grain.b);
        a=mix(a,lining,loss)*(1.-edge*.41*loss);
      }
      // The former water level runs round the corners at one elevation.
      // Salt has travelled higher up the paper, particularly at each lap.
      vec3 bloom=texture2D(tField,support*vec2(.493,1.287)+.098*s.bg).rgb;
      float lap=abs(fract((q.x+.09)/.612+.5)-.5)*.612;
      float wick=smoothstep(.347,.76,.473*bloom.x+.423*grain.y+.314*pores.x);
      float salt=.37*bloom.g+.234*pores.b+.39*patina+.25*grain.y;
      float old=P.y-.217+.071*(bloom.x-.46)+.016*(pores.g-.51)-.017*wick;
      float line=1.-smoothstep(.0,.017+aa,abs(old));
      float second=1.-smoothstep(.0,.009+aa,abs(old+.043+.015*(s.g-.52)));
      float peel=old-.086*wick-.191*exp(-37.*lap)*wick-.129*oxide;
      float skin=(1.-smoothstep(-.077,.071,peel))*smoothstep(.109,.124,P.y);
      float stain=smoothstep(.223,.582,salt);
      a*=1.-flooded*skin*vec3(.237,.319,.353)*(.55+.84*stain);
      a*=1.-flooded*(line*.68+second*.43)*(.293+.64*stain)*vec3(.706,.773,.845);
      a+=flooded*skin*vec3(.268,.226,.169)*smoothstep(.49,.763,salt+.227*wick);
      // The saturated fibreboard darkens in the splash zone, then breaks
      // down to an uneven mineral and paint crust just below the surface.
      float mark=P.y+.115+.013*(grain.g-.52)+.021*(pores.r-.5);
      float brine=(1.-smoothstep(.022,.051,abs(mark)))*flooded;
      float scum=smoothstep(.247,.74,salt+.211*bloom.g);
      float loss=(1.-smoothstep(-.069,.012,mark))*flooded;
      a=mix(a,vec3(.163,.151,.098)*(.48+.66*pores.g),loss*(.327+.644*scum));
      a+=vec3(.092,.103,.083)*scum*brine;
      a*=1.-brine*(.33+.28*scum);

      // At the entry a whole louvre is less than one mobile pixel tall.
      // Intersect the ray with the blade plane, then integrate the visible
      // fraction of the 27 mm repeat. Keep the frame and supports solid.
      if(n.z>.99&&abs(P.z-(${intakeZ}))<.002&&abs(P.x-${intakeX})<.591){
        vec2 ray=view.xy/max(.17,view.z);
        vec2 uv=P.xy-vec2(${intakeX},${SEA})+.021*ray;
        if(abs(uv.x)<.59&&abs(uv.y-.11)<.247){
          float layer=uv.y/.027-.5;
          float fw=clamp(fwidth(layer),.002,2.);
          float row=floor(layer+.5);
          float nick=smoothstep(-.421,-.242,uv.x)*(1.-smoothstep(-.163,.007,uv.x));
          float pitch=.324+.032*sin(1.74*row)-.23*nick*step(abs(row-4.),.1);
          float span=clamp(.189+.59*abs(pitch+ray.y),.164,.956);
          vec2 pair=layer+.5*span+fw*vec2(-.5,.5);
          vec2 integral=floor(pair)*span+min(fract(pair),vec2(span));
          float visible=mix((integral.y-integral.x)/fw,span,smoothstep(.26,1.,fw));
          // Roll the exposed lip towards the lamp. The rear fold sits in
          // the shadow of the blade above. Integrate that contrast at range.
          float axis=clamp(fract(layer+.5*span)/span,.0,1.);
          float relief=1.-smoothstep(.036,.381,fw);
          float shoulder=exp(-abs(axis-.135)*11.);
          float bend=1.32-.94*axis+.37*shoulder;
          float tide=1.-smoothstep(.012,.221,uv.y+.063*(pores.r-.436));
          float corrosion=smoothstep(.372,.827,salt+.106*grain.y+.276*tide);
          vec3 enamel=mix(vec3(.571,.543,.438),vec3(.163,.069,.028),corrosion*.89);
          enamel*=.83+.23*pores.r+.14*grain.g-.54*(1.-smoothstep(.0,.038,.554-abs(uv.x)));
          enamel*=mix(.951,bend,relief)*(1.-tide*vec3(.216,.294,.329));
          a=mix(vec3(.027,.024,.018),enamel,visible);
          normal=normalize(n+vec3(.0,visible*.423,.0));
        }
      }
    }
`

// All hardware is shallow enough to sit inside the walker's clearance.
// Anchor it to the actual wet face so a shifted pier can't leave it floating.
export function floodplain(plan: Plan): Plan['sets'] {
  const pieces: Plan['sets'] = []
  function fit(tag: string, x: number, z: number) {
    const wall = plan.faces.find(
      ({ p, u, m }) =>
        m === M.paper &&
        p[1] < SEA &&
        x >= p[0] - 0.001 &&
        x <= p[0] + u[0] + 0.001 &&
        z >= p[2] - 0.001 &&
        z <= p[2] + u[2] + 0.001
    )
    if (!wall) return
    const { p, n } = wall
    pieces.push({
      kind: 'highwater',
      tag,
      p: [n[0] ? p[0] : x, SEA, n[2] ? p[2] : z],
      r: Math.atan2(n[0], n[2]),
      size: 1,
    })
  }
  fit('return', intakeX, intakeZ)
  fit('line', 13.803, -33.462)
  fit('torn', 12.975, -37.14)
  fit('stub', 14.265, -42.594)
  return pieces
}

const rust = 0x6a4833
const face: V = [Math.PI * 0.5, 0, 0]

// Split the uprights at the interface. A tall quad with a
// submerged bottom edge would bend the part above water when refracted.
function intake(k: Kit) {
  const w = 1.184
  k.shade([0, 0.091, 0.001], 1.206, 0.508, 0.038, 0.329)
  for (const side of [-1, 1]) {
    const h = side === 1 ? 0.358 : 0.138
    for (const a of [-1, 1]) {
      k.box(
        [a * (w * 0.5 - 0.018), side * h * 0.5, 0.019],
        [0.036, h, 0.034],
        side > 0 ? 0x978c6d : rust,
        side > 0 ? 26 : 7
      )
      k.box([a * (w * 0.5 - 0.004), side * h * 0.5, 0.036], [0.006, h, 0.004], 0x6a6252, 26)
      const x = a * (w * 0.5 - 0.021),
        y = side * (h - 0.052)
      k.cyl([x, y, 0.037], 0.006, 0.004, 0x776351, 7, face, 0.007, 10)
      k.box([x, y, 0.0391], [0.008, 0.0016, 0.0006], 0x181715, 6, [0, 0, a * 0.58])
    }
    for (const x of [-0.32, 0, 0.32])
      k.box([x, (h - 0.028) * side * 0.5, 0.017], [0.008, h - 0.028, 0.032], 0x746f60, 26)
    k.box([0, side * (h - 0.014), 0.021], [w - 0.072, 0.028, 0.031], side > 0 ? 0xa59c85 : rust, 26)
  }
}

// A surface-mounted low-voltage run. One cleat has let go, leaving
// the jacket in a U below the old flood mark, still captive at both ends.
function drop(k: Kit, upperHall: boolean) {
  const body = 0xbba783,
    cord = 0x806b4b
  const h = upperHall ? 0.258 : 0.471
  const len = (upperHall ? 5.45 : 2.72) - SEA - h
  k.shade([0, h - 0.01, 0.001], 0.137, 0.17, 0.039, 0.351)
  k.bevel([0, h, 0.017], [0.123, 0.139, 0.037], 0x615c4c, 26, 0.005)
  k.bevel([0, h, 0.038], [0.128, 0.143, 0.009], body, 26, 0.003)
  for (const s of [-1, 1]) {
    k.cyl([0, h + s * 0.057, 0.043], 0.004, 0.003, 0x706553, 7, face, 0.0045, 10)
    k.box([0, h + s * 0.057, 0.0447], [0.006, 0.0016, 0.0005], 0x1b1917, 6, [0, 0, s * 0.397])
    const x = 0.025 * s
    k.box([x, h - 0.007, 0.047], [0.032, 0.036, 0.011], 0x72674d, 6)
    k.box([x, h - 0.008, 0.052], [0.019, 0.017, 0.004], 0x211e15, 6)
    k.box([x, h - 0.016, 0.0524], [0.009, 0.009, 0.004], 0x221d16, 6)
    k.box([x, h + 0.028, 0.0428], [0.031, 0.013, 0.0007], 0xc9bc88, 29)
  }
  const end = -0.356
  k.rod([0, h + 0.068, 0.013], [0, h + len, 0.013], 0.0086, 0x878271, 26)
  for (let y = h + 0.099; y < h + len - 0.047; y += 0.624) {
    k.box([0, y, 0.008], [0.043, 0.014, 0.017], 0x8c8776, 26)
    k.cyl([-0.017, y, 0.018], 0.0036, 0.004, 0x644f39, 7, face)
  }
  k.cyl([0, h + len - 0.014, 0.018], 0.016, 0.029, 0x716857, 26)
  if (upperHall) return
  k.bevel([0.025, h - 0.011, 0.062], [0.022, 0.024, 0.029], 0x6f6a53, 6, 0.003)
  k.rod([0.025, h - 0.011, 0.072], [0.036, h - 0.018, 0.098], 0.0066, cord, 6, 0.0048)
  k.pipe(
    [
      [0.036, h - 0.018, 0.098],
      [0.045, h - 0.036, 0.108],
      [0.051, 0.249, 0.114],
      [0.024, 0, 0.088],
      [-0.038, -0.139, 0.077],
      [end + 0.132, -0.163, 0.151],
      [end + 0.076, -0.112, 0.126],
      [end + 0.044, 0, 0.073],
      [end, 0.309, 0.023],
      [end, 0.512, 0.006],
    ],
    0.0045,
    cord,
    6,
    52,
    8
  )
  for (const y of [0.302, 0.508]) {
    k.box([end, y, 0.013], [0.036, 0.014, 0.026], 0x857b5f, 26)
    k.cyl([end - 0.012, y, 0.027], 0.0033, 0.005, rust, 7, face)
  }
  k.shade([end, 0.404, 0.001], 0.012, 0.241, 0.019, 0.239)
}

// The paper has come free at the edge of the pierced column. Its top
// is still glued to the lap and the lower corner lies just in the water.
function backing(k: Kit) {
  const g = new T.PlaneGeometry(1, 1, 22, 21)
  const { position: p, uv } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      v = 1 - uv.getY(i)
    const edge = Math.sin(39 * u) + 0.662 * Math.sin(119 * u)
    const rip = Math.sin(19 * v) + 0.32 * Math.sin(59 * v + 1.312) + 0.47 * Math.cos(127 * v + 1.69)
    const width = 0.19 + 0.057 * u
    const root = 0.426 - 0.158 * u + 0.011 * edge
    const h = root - v * (0.22 + 0.196 * u + 0.026 * edge)
    const curl = v * (0.046 + 0.057 * u + 0.016 * Math.sin(11.45 * u + 2 * v))
    p.setXYZ(
      i,
      0.097 - width * (1 - u) + 0.008 * rip * u * u + 0.013 * u * v - 0.112 * v * v,
      h - 0.028 * v * v * Math.sin(17 * u + 1.695),
      -0.00025 + curl * (1 + 0.19 * Math.sin(8.37 * v + u)) + 0.013 * Math.sin(8 * v) * v
    )
  }
  k.shade([-0.051, 0.242, 0.001], 0.206, 0.278, 0.082, 0.273)
  for (let side = 0; side < 2; side++) {
    if (side)
      for (let i = 0; i < g.index!.count; i += 3) {
        const ix = g.index!,
          a = ix.getX(i)
        ix.setX(i, ix.getX(i + 1))
        ix.setX(i + 1, a)
      }
    g.computeVertexNormals()
    k.add(g, [0, 0, 0], [1, 1, 1], side ? 0x927955 : 0xd0bb87, 29)
  }
  g.dispose()
}

export function fitFlood(k: Kit, item: Plan['sets'][number]) {
  if (item.kind !== 'highwater') return
  if (item.tag === 'return') intake(k)
  else if (item.tag === 'torn') backing(k)
  else drop(k, item.tag === 'stub')
}
