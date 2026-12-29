import * as T from 'three'
import type { Plan } from './plan'
import type { Operator, createOperator } from './operator'
import type { historian } from './rewind'
import type { Uniforms } from './workshop'
import { pane } from './timeoffice'
import { obscured } from './visibility'
import { behindWall } from './batches'

/** A second view exists only while the operator can actually see the
 * glass. The edges of the aperture, not the taking lens, determine its
 * asymmetric frustum. Unlike the horizontal pool reflection this sees
 * around behind the operator and includes their hands and camcorder. */
export function silver(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  plan: Plan,
  u: Uniforms,
  review: ReturnType<typeof historian>,
  operator: ReturnType<typeof createOperator>,
  mobile: boolean,
  type: T.TextureDataType,
  drawRoom: (lens: T.Camera, volume: T.Frustum) => void
) {
  const { x, y, z, width: w, height: h } = pane
  const z0 = z - w / 2,
    z1 = z + w / 2,
    y0 = y - h / 2,
    y1 = y + h / 2
  const box = new T.Box3(new T.Vector3(x - 0.003, y0, z0), new T.Vector3(x + 0.003, y1, z1))
  const film = new T.PerspectiveCamera()
  const volumeGlass = new T.Frustum(),
    vp = new T.Matrix4()
  film.rotation.y = Math.PI / 2
  const image = new T.WebGLRenderTarget(1, 1, {
    type,
    depthBuffer: true,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const strength = { value: 1 }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { image: { value: image.texture }, strength },
    vertexShader: /* glsl */ `
      varying vec2 st;
      varying vec3 viewRay;
      void main(){
        st=uv;
        vec4 p=modelMatrix*vec4(position,1.);
        viewRay=cameraPosition-p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 st;
      varying vec3 viewRay;
      uniform sampler2D image;
      uniform float strength;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1021,.1132,.1273));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float dust(vec2 p){
        vec2 i=floor(p),a=fract(p);
        a=a*a*(3.-2.*a);
        return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
      }
      void main(){
        vec2 p=st*vec2(1.72,1.058);
        vec2 edge=min(st,1.-st)*vec2(1.72,1.058);
        float track=abs(p.x-.463);
        float lip=1.-smoothstep(.002,.045,min(min(edge.x,edge.y),track));
        float stain=dust(p*7.5+.5)*.58+dust(p*29.)*.42;
        float wipe=length((p-vec2(.74,-.285))*vec2(.92,1.12));
        float smear=(dust(vec2(wipe*198.,p.x*2.))-.5)*smoothstep(.39,.61,stain);
        float grit=hash(floor(p*830.));
        float grime=clamp(.024+stain*.031+lip*(.075+.25*stain)+.092*smear,.0,.47);
        vec2 q=vec2(1.-st.x,st.y);
        q+=vec2(.00037*sin(p.y*15.+p.x*6.),.00066*cos(p.x*8.+p.y*4.));
        float cosTheta=abs(normalize(viewRay).x);
        float fresnel=pow(1.-cosTheta,5.);
        vec3 reflected=texture2D(image,q,grime*4.5).rgb;
        // The return from the rear surface of the 4 mm sheet separates
        // slightly from the front at grazing angles. Dust softens both.
        vec2 slip=vec2(viewRay.z,-viewRay.y)*inversesqrt(dot(viewRay,viewRay)+.04)*vec2(.003,.0049);
        reflected=mix(reflected,texture2D(image,q+slip,1.+grime*4.).rgb,.125+grime);
        reflected=reflected/(1.+.32*reflected);
        reflected*=vec3(.925,1.02,.987);
        reflected+=vec3(.12,.104,.08)*grime*(.66+grit);
        reflected+=.031*smoothstep(.986,1.,grit)*(.32+lip);
        float alpha=.129+fresnel*.54+grime*.143+.023*smear;
        gl_FragColor=vec4(reflected,alpha*strength);
      }`,
  })
  const window = new T.Mesh(new T.PlaneGeometry(w, h), mat)
  window.position.set(x, y, z)
  window.rotation.y = -Math.PI / 2
  window.visible = false
  scene.add(window)
  let age = -1,
    frames = 0,
    caught = false
  const mark = new T.Vector3()
  function update(view: T.PerspectiveCamera, volume: T.Frustum, body?: Operator) {
    window.visible = false
    caught = false
    const e = view.position,
      d = x - e.x
    if (
      d < 0.02 ||
      d > 11.06 ||
      e.y > 3.04 ||
      e.z < 2.2 ||
      e.z > 11.45 ||
      !volume.intersectsBox(box) ||
      behindWall(plan, box, e)
    )
      return
    const distance = box.distanceToPoint(e)
    strength.value = 1 - T.MathUtils.smoothstep(distance, 7.61, 11.05)
    if (strength.value <= 0) return
    const compact = mobile || u.quality.value < 0.5
    const width = compact ? 288 : 544
    image.setSize(width, compact ? 176 : 336)
    film.position.set(x + d, e.y, e.z)
    film.updateMatrixWorld()
    // A guard of 3 mm keeps the back of the glass out of the image.
    const n = d + 0.003,
      ratio = n / d
    film.near = n
    film.far = d + 38
    film.projectionMatrix.makePerspective(
      (e.z - z1) * ratio,
      (e.z - z0) * ratio,
      (y1 - e.y) * ratio,
      (y0 - e.y) * ratio,
      n,
      film.far
    )
    film.projectionMatrixInverse.copy(film.projectionMatrix).invert()
    const last = renderer.getRenderTarget(),
      m = u.mirror.value
    const visit = age >= 0 && age <= 5.03
    try {
      u.mirror.value = 1
      // The mirror can be on screen while the visitor is outside it,
      // behind the cameraperson or cut off by the edge of a zoomed lens.
      // Intersect the eye-to-visitor ray with the physical silvering.
      const figure = visit ? review.passing(age) : undefined
      if (figure) {
        const f = d / (film.position.x - figure.x)
        const hitZ = e.z + (figure.z - e.z) * f
        const hitY = e.y + (1.497 - e.y) * f
        mark.set(x, hitY, hitZ).project(view)
        caught =
          hitZ > z0 + 0.024 &&
          hitZ < z1 - 0.024 &&
          hitY > y0 &&
          hitY < y1 &&
          Math.abs(mark.x) < 0.942 &&
          Math.abs(mark.y) < 0.935 &&
          mark.z < 1 &&
          mark.z > 0 &&
          (!body || Math.abs(hitZ - e.z) > 0.121) &&
          // Start clear of the cabinet’s own collision hull.
          !obscured(plan.walls, x - 0.052, hitZ, figure.x, figure.z, -0.024)
      }
      renderer.setRenderTarget(image)
      volumeGlass.setFromProjectionMatrix(vp.multiplyMatrices(film.projectionMatrix, film.matrixWorldInverse))
      drawRoom(film, volumeGlass)
      if (body && Math.hypot(body.x - e.x, body.z - e.z) < 0.42)
        operator.monitor(renderer, view, film, body, true)
    } finally {
      if (visit) review.passing(-1)
      u.mirror.value = m
      renderer.setRenderTarget(last)
    }
    window.visible = true
    frames++
  }
  return {
    update,
    hide() {
      window.visible = caught = false
    },
    at(t: number) {
      age = t
    },
    state: () => ({ age, frames, visible: window.visible, caught }),
  }
}
