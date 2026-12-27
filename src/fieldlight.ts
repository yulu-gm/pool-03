import * as T from 'three'

// The video light rides on a short shoe left of the lens. Paint, paper
// labels and printed screws are not rectangular occluders. The host mesh,
// moving switch, wheel, shutter and inhabitants provide the depth instead.
const castVert = /* glsl */ `
attribute float coating;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*p;
  float m=coating;
  if(abs(m-3.5)<.72||abs(m-24.5)<.72||abs(m-32.)<.2||abs(m-58.)<.2||abs(m-74.)<.2)
    gl_Position=vec4(2.,2.,2.,1.);
}`

export function videoLight(renderer: T.WebGLRenderer, scene: T.Scene, mobile: boolean) {
  const edge = mobile ? 448 : 768
  const shadow = new T.WebGLRenderTarget(edge, edge, { format: T.RedFormat, depthBuffer: true })
  const depth = (shadow.depthTexture = new T.DepthTexture(edge, edge))
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  // Probe capture runs before the first camera frame. WebGL checks
  // sampler types even on the unlit branch.
  renderer.initRenderTarget(shadow)
  const material = new T.ShaderMaterial({
    vertexShader: castVert,
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    colorWrite: false,
  })
  Object.assign(material.defaultAttributeValues, { coating: [0] })
  const lamp = new T.PerspectiveCamera(73, 1, 0.031, 13.8)
  lamp.layers.set(2)
  const beamMatrix = new T.Matrix4(),
    pivot = new T.Quaternion().setFromEuler(new T.Euler(-0.056, -0.041, 0))
  const uniforms = {
    tBeam: { value: depth },
    beamMatrix: { value: beamMatrix },
    beamTexel: { value: 1 / edge },
    beamOrigin: { value: lamp.position },
    beamDir: { value: new T.Vector3() },
    hasBeam: { value: 0 },
  }
  let assigned = false
  function draw(camera: T.PerspectiveCamera, intensity: number, quality: number) {
    // The depth texture must be allocated even in a take shot without
    // the lamp. It is never sampled while bound for writing.
    if (!assigned) {
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        const a = o.geometry.attributes
        if (a.coating || a.info || a.finish) o.layers.enable(2)
      })
      assigned = true
    }
    lamp.position.set(-0.094, 0.119, -0.027).applyMatrix4(camera.matrixWorld)
    lamp.quaternion.copy(camera.quaternion).multiply(pivot)
    lamp.updateMatrixWorld()
    lamp.getWorldDirection(uniforms.beamDir.value)
    const active = intensity > 0.001 && quality > 0.3
    uniforms.hasBeam.value = active ? 1 : 0
    if (!active) return
    beamMatrix.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
    const prev = renderer.getRenderTarget(),
      prior = scene.overrideMaterial
    try {
      scene.overrideMaterial = material
      renderer.setRenderTarget(shadow)
      renderer.render(scene, lamp)
    } finally {
      scene.overrideMaterial = prior
      renderer.setRenderTarget(prev)
    }
  }
  return { uniforms, draw }
}

export const lampVisibility = /* glsl */ `
uniform highp sampler2DShadow tBeam;
uniform mat4 beamMatrix;
uniform float hasBeam,beamTexel;
float lampShade(vec3 p,vec3 n,vec3 l,float d){
  if(hasBeam<.5||d>13.5)return 1.;
  float grazing=1.-max(0.,dot(n,l));
  float slope=d*beamTexel;
  vec3 biased=p+n*(.00084+slope*(.9+2.32*grazing))+l*(.00077+.64*slope);
  vec4 c=beamMatrix*vec4(biased,1.);
  if(c.w<.034)return 1.;
  vec3 q=.5+.5*c.xyz/c.w;
  float r=max(abs(q.x-.5),abs(q.y-.5));
  if(r>=.499)return 1.;
  float v=texture(tBeam,q);
  if(quality>1.5&&mirror<.5){
    vec3 s=vec3(1.06,.52,0.)*beamTexel;
    vec3 t=vec3(s.y,-s.x,0.);
    float z=v;
    v=(z+texture(tBeam,q+s)+texture(tBeam,q-s)+texture(tBeam,q+t)+texture(tBeam,q-t))/5.;
  }
  float limit=(1.-smoothstep(.41,.498,r))*(1.-smoothstep(10.8,13.5,d));
  return 1.-.913*limit*(1.-v);
}
`
