// Install with page.evaluate(installMeter). These are the camera's actual
// rendered input and metering pass. No intermediate JPEG or re-lighting.
export function installMeter(){
  const gl=document.querySelector('#screen').getContext('webgl2')
  const lin=n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4
  const round=n=>+n.toFixed(5)
  window.inspectLight=(patches={},values=false,visit)=>{
    const {width:w,height:h,hdr,scale,scene,meter,projection}=poolQA.sensorInput()
    const fb=gl.createFramebuffer(),old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
    function capture(tex,width,height,srgb){
      if(!tex)throw Error('No sensor texture')
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
      if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cannot attach input')
      const n=width*height*4,array=hdr?new Float32Array(n):new Uint8Array(n)
      gl.readPixels(0,0,width,height,gl.RGBA,hdr?gl.FLOAT:gl.UNSIGNED_BYTE,array)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Failed to read input')
      if(hdr)return array
      return Float32Array.from(array,b=>srgb?lin(b/255):b/255)
    }
    let ev,field
    try{
      ev=capture(meter,4,2,false)
      if(!values)field=capture(scene,w,h,true)
    }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);gl.deleteFramebuffer(fb)}
    const data={hdr,w,h,projection,control:[...ev.slice(0,16)].map(round),ev:round(ev[0]*scale),patch:{}}
    if(values)return data
    visit?.(field,w,h)
    const Y=(i)=>field[i]*.244+field[i+1]*.672+field[i+2]*.084
    let peak=0,dark=0,hot=0,at=0
    for(let i=0;i<field.length;i+=4){
      const y=Y(i)
      if(!Number.isFinite(y))throw Error('Non-finite scene input at '+i/4)
      if(y<.00012)dark++
      if(y>peak){peak=y;at=i/4}
      if(y>8)hot++
    }
    data.peak=round(peak);data.dark=round(dark/(w*h));data.hot=hot
    data.at=[at%w,h-1-Math.floor(at/w)]
    for(const [name,d] of Object.entries(patches)){
      const [x0,y0,x1,y1]=d.map(a=>Math.round(a*w/1152))
      if(x0<0||y0<0||x1>w||y1>h||x1<=x0||y1<=y0)throw Error('Bad region '+name)
      const samples=[]
      let row=0,derivative=0,r=0,g=0,b=0
      for(let y=y0;y<y1;y++){
        for(let x=x0;x<x1;x++){
          const i=4*((h-y-1)*w+x),l=Y(i)
          samples.push(l);r+=field[i];g+=field[i+1];b+=field[i+2]
          if(x>x0)derivative+=Math.abs(l-row)
          row=l
        }
      }
      samples.sort((a,b)=>a-b)
      const total=samples.length,at=q=>round(samples[Math.floor((total-1)*q)])
      const mean=samples.reduce((a,b)=>a+b,0)/total
      data.patch[name]={mean:round(mean),q05:at(.05),lo:at(.1),mid:at(.5),hi:at(.9),q95:at(.95),peak:at(1),
        ripple:round(derivative/Math.max(.001,total*mean)),rgb:[r,g,b].map(n=>round(n/total))}
    }
    return data
  }
}
