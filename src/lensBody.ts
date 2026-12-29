import * as T from 'three'
import type { Operator, createOperator } from './operator'
import { joints, left, right } from './fieldCoat'
import { lightCommon } from './surfaces'
import { apparentPosition } from './water'
import { bounce } from './bounce'
import { reserveLight } from './backupLight'

// A second set of indices on the reflected operator's mesh. The DV and
// jacket are behind the lens. Draw only thighs, lower legs and work shoes
// into the same depth buffer as the treads, before refraction and noise.
export function lowerBody(
  u: Record<string, T.IUniform>,
  op: ReturnType<typeof createOperator>,
  scene: T.Scene
) {
  let mesh: T.Mesh | undefined
  function mount() {
    const { coat, bones } = op.wardrobe(),
      src = coat.geometry
    const g = new T.BufferGeometry()
    for (const [key, value] of Object.entries(src.attributes)) g.setAttribute(key, value)
    const ix = src.index!,
      foot: number[] = []
    const kind = src.getAttribute('coating')
    for (let i = 0; i < ix.count; i += 3) {
      const joint = kind.getX(ix.getX(i)) % 16
      if (
        joint === 0 ||
        (joint >= left + 2 && joint <= left + 4) ||
        (joint >= right + 2 && joint <= right + 4)
      )
        foot.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2))
    }
    g.setIndex(foot)
    const material = new T.ShaderMaterial({
      uniforms: { ...u, legs: { value: bones } },
      vertexShader:
        apparentPosition +
        /* glsl */ `
       attribute vec3 pigment;
       attribute float coating;
       uniform mat4 legs[${joints}];
       varying vec3 N,local,P;
       varying vec4 detail;
       void main(){
         int part=int(coating);
         mat4 bind=legs[part%16];
         P=(bind*vec4(position,1.)).xyz;
         mat3 m=mat3(bind);
         vec3 scale=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
         N=normalize(m*(normal/max(scale,vec3(.0001))));
         local=position;
         detail=vec4(pigment,float(part/16));
         gl_Position=projectionMatrix*viewMatrix*vec4(throughSurface(P),1.);
       }`,
      fragmentShader:
        lightCommon +
        bounce +
        reserveLight +
        /* glsl */ `
       varying vec3 N,local,P;
       varying vec4 detail;
       uniform float blackout;
       float seamWidth(float d,float r,float aa){return 1.-smoothstep(r-aa,r+aa,abs(d));}
       void main(){
          vec3 n=normalize(N),v=normalize(cameraPosition-P);
          vec3 a=detail.rgb;
          float material=detail.w;
          vec2 st=local.xz+vec2(.63,-.41)*local.y;
          vec3 grain=texture2D(tField,st*1.4).rgb;
          vec3 grit=texture2D(tField,st*.367).rgb;
          float shade=1.,shine=.013;
          float fade=smoothstep(-.182,-.103,P.y);
          if(material<1.5){
            float zipper=seamWidth(local.x-.005*sin(17.*local.y),.011,.004);
            float tab=seamWidth(local.y+.173,.026,.012);
            float ridge=seamWidth(abs(local.x)-.019,.0016,.0017);
            float casing=seamWidth(local.y+.136,.018,.014);
            a*=.629+.243*grit.g+.132*grain.g+.053*sin(128.*local.x+3.*local.y);
            a*=1.-zipper*.553-.367*casing+.25*ridge;
            a+=vec3(.063,.035,.012)*tab*zipper;
            shade=.694;
          }else if(material<3.){
            float hem=local.y;
            float pull=25.51*local.x+2.2*sin(11.41*hem)+local.z*23.+3.6*grit.r;
            float fold=sin(39.78*hem+pull)+.44*sin(72.1*hem+24.3*local.x);
            float gather=.023+.061*(1.-smoothstep(.176,.461,abs(hem-.89)));
            float occlude=smoothstep(-.099,.121,hem)*(1.-smoothstep(.871,1.12,hem));
            shade=.574+.414*occlude;
            float joint=seamWidth(local.z-.006*sin(hem*13.),.003,.0023);
            float stitch=seamWidth(abs(local.z-.006*sin(hem*13.))-.0047,.001,.0014);
            float cotton=(grain.g-grain.r)*1.78;
            a*=.863+.248*grain.g+gather*fold+.056*cotton-.288*joint+.098*stitch;
            n=normalize(n+vec3(.023*fold,.091*fold,.26*(grain.g-.49)));
            a*=1.-.43*(1.-smoothstep(-.034,.069,P.y-.041*grit.g));
            shine=.005;
          }else if(material<9.5){
            float scuff=smoothstep(.47,.77,.64*grain.r+.36*grit.g);
            float cap=1.-smoothstep(-.144,-.131,local.z);
            float welt=1.-smoothstep(-.049,-.023,local.y);
            float crease=sin(389.*local.z+18.*local.x+.7*sin(186.*local.x));
            float bend=crease*(1.-cap)*(1.-smoothstep(-.13,-.072,local.z));
            n=normalize(n+.22*(grain.rbg-.5)+vec3(.0,.0,.071*bend));
            a*=.779+.306*grain.g+.182*grit.r+.064*bend;
            a+=vec3(.043,.031,.017)*scuff*(.22+cap+.581*welt);
            shine=.073-.049*scuff;
            shade=.637+.33*cap+.146*grit.g;
          }else{
            a*=.83+.309*grain.g;
            shine=material<10.5?.017:material<11.5?.056:.012;
            shade=material>11.5?.783:.739;
          }
          vec3 loc=P+.145*n;
          vec3 sky=diffuseAt(loc,vec3(.0,1.,.0)),ambient=diffuseAt(loc,n);
          vec3 lamp=ambient+.133*sky+.00226;
          if(P.x>36.5&&P.z< -30.39)lamp*=1.-.959*blackout;
          lamp+=standbyLux(P,n);
          vec3 sun=sunAt(P,n)*sunColor;
          lamp+=sun*max(0.,dot(n,toSun))*.46+torch(P,n)*.596;
          float heel=smoothstep(.0,.136,P.y-bodyDrop.y);
          vec3 light=a*lamp*shade*(.67+.323*heel);
          vec3 edge=reflect(-v,n);
          vec3 spec=diffuseAt(loc,edge);
          float fres=pow(1.-sat(dot(n,v)),4.);
          light+=min(1.5*lamp+.001,spec)*shine*(.236+.802*fres+.512*pow(sat(edge.y),16.));
          if(fade<1.){
             float caustic=surge(P.xz+P.y*.134);
             light=mix(light*absorb(P)*(.674+.304*caustic)+vec3(.001,.003,.003),light,fade);
          }
          gl_FragColor=vec4(light,1.);
       }`,
    })
    const shape = new T.Mesh(g, material)
    shape.frustumCulled = false
    shape.name = 'Field boots'
    shape.visible = false
    scene.add(shape)
    return shape
  }
  function show(view: T.PerspectiveCamera, p?: Operator) {
    if (!p?.feet || u.bodyDrop.value.w < 0.5 || view.rotation.x > -0.51) return
    mesh ??= mount()
    op.wardrobe().pose(view, p, true)
    mesh.visible = true
  }
  return {
    show,
    hide() {
      if (mesh) mesh.visible = false
    },
  }
}
