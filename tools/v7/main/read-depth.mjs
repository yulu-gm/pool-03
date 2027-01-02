// WebGL2 cannot read depth with readPixels. Sample the unaltered depth
// texture in a 7x7 integer framebuffer and return the actual float bits.
// Restore renderer state before the next ordinary production frame.
export function sampleDepth(full=false){
  const gl=document.querySelector('#screen').getContext('webgl2')
  const {width:w,height:h,projection,opaqueZ}=poolQA.sensorInput()
  const get=name=>gl.getParameter(gl[name])
  const old={program:get('CURRENT_PROGRAM'),vao:get('VERTEX_ARRAY_BINDING'),viewport:get('VIEWPORT'),
    draw:get('DRAW_FRAMEBUFFER_BINDING'),read:get('READ_FRAMEBUFFER_BINDING'),active:get('ACTIVE_TEXTURE')}
  const features=[gl.CULL_FACE,gl.BLEND,gl.DEPTH_TEST,gl.SCISSOR_TEST].filter(s=>gl.isEnabled(s))
  const pg=gl.createProgram(),out=gl.createTexture(),fbo=gl.createFramebuffer(),vao=gl.createVertexArray()
  gl.activeTexture(gl.TEXTURE0)
  const prev=get('TEXTURE_BINDING_2D')
  const width=full?w:7,height=full?h:7
  const pixels=new Uint32Array(width*height)
  try{
    const build=(kind,body)=>{
      const s=gl.createShader(kind)
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+body)
      gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(pg,s);gl.deleteShader(s)
    }
    build(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')
    build(gl.FRAGMENT_SHADER,`uniform highp sampler2D depth;
      layout(location=0) out highp uint value;
      void main(){ivec2 pos=ivec2(gl_FragCoord.xy)${full?'':'+textureSize(depth,0)/2-3'};
        value=floatBitsToUint(texelFetch(depth,pos,0).r);}`)
    gl.linkProgram(pg)
    if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg))
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
    gl.bindTexture(gl.TEXTURE_2D,out)
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.R32UI,width,height)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,out,0)
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth readback')
    for(const cap of features)gl.disable(cap)
    gl.bindVertexArray(vao);gl.useProgram(pg);gl.bindTexture(gl.TEXTURE_2D,opaqueZ)
    gl.uniform1i(gl.getUniformLocation(pg,'depth'),0);gl.viewport(0,0,width,height)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.readPixels(0,0,width,height,gl.RED_INTEGER,gl.UNSIGNED_INT,pixels)
    if(gl.getError())throw Error('Reading the bed failed')
  }finally{
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,old.draw);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old.read)
    gl.viewport(...old.viewport);gl.bindTexture(gl.TEXTURE_2D,prev);gl.activeTexture(old.active)
    gl.useProgram(old.program);gl.bindVertexArray(old.vao)
    for(const cap of features)gl.enable(cap)
    gl.deleteFramebuffer(fbo);gl.deleteTexture(out);gl.deleteVertexArray(vao);gl.deleteProgram(pg)
  }
  if(full)return new Float32Array(pixels.buffer)
  return {w,h,projection,values:[...new Float32Array(pixels.buffer)]}
}
