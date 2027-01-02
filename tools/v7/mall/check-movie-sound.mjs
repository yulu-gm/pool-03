import assert from 'node:assert/strict'

// Read the delivered MP4, independently of the live mixer's counters.
// The File is a local Blob. No playback, audio device or network request.
export async function checkMovieSound(page,path,film) {
  assert.equal(film.bells.length,3)
  const stamps=[
    ['box office',film.rooms.find(r=>r[1]==='boxOffice')[0]],
    ...film.bells.map((t,i)=>['bell '+(i+1),t]),
    ['west phone',film.bells[2]+1.34],
    ['pursuit',film.transitions.find(r=>r[1]==='hunt')[0]+1.5]
  ]
  // Chapter events use simulation time. Find their position on the
  // recording clock; early test takes have no separate clock log.
  const windows=stamps.map(([name,t])=>[name,film.trackLog?.find(r=>r[1]>=t)?.[0]??t])
  const input=await page.evaluateHandle(()=>{
    const el=document.createElement('input')
    el.type='file'
    el.hidden=true
    return document.body.appendChild(el)
  })
  try {
    await input.setInputFiles(path)
    const {duration,levels}=await input.evaluate(async(el,windows)=>{
      const ctx=new OfflineAudioContext(2,1,48000)
      const pcm=await ctx.decodeAudioData(await el.files[0].arrayBuffer())
      const levels=windows.map(([name,t])=>{
        // Each 890 ms window is shorter than the spacing of two bells.
        const a=Math.floor((t-.08)*pcm.sampleRate),b=Math.ceil((t+.81)*pcm.sampleRate)
        if(!(a>=0 && b<=pcm.length))throw Error('Missing MP4 audio at '+name+' '+t+' s')
        const rms=[],attack=[]
        for(let c=0;c<pcm.numberOfChannels;c++){
          const samples=pcm.getChannelData(c)
          let sum=0,difference=0
          for(let i=a;i<b;i++){
            sum+=samples[i]*samples[i]
            difference+=(samples[i]-samples[i-1])**2
          }
          rms.push(Math.sqrt(sum/(b-a)))
          attack.push(difference)
        }
        // First differences suppress the low-frequency theatre bed.
        const pan=(attack[1]-attack[0])/(attack[0]+attack[1])
        return {name,t,rms,pan}
      })
      return {duration:pcm.duration,levels}
    },windows)
    assert(Math.abs(duration-film.duration)<.5,'Truncated MP4 sound track '+duration)
    for(const {name,t,rms} of levels){
      assert.equal(rms.length,2,'Expected a stereo MP4 sound track')
      assert(rms.every(x=>x>.002),'Quiet MP4 at '+name+' '+t+' s, channel RMS '+rms)
    }
    console.log('MP4 stereo RMS',levels.map(({name,rms})=>name+' '+rms.map(x=>x.toFixed(4)).join('/')).join(', '))
    const calls=levels.slice(1,5)
    console.log('MP4 bell channel balance',calls.map(v=>v.pan.toFixed(3)))
    for(const [i,limit] of [.4,-.4,.18,-.04].entries()){
      const {name,pan}=calls[i]
      assert(pan/limit>1,'Wrong direction or missing '+name+' in recorded audio: '+pan)
    }
  } finally {
    await input.evaluate(el=>el.remove())
    await input.dispose()
  }
}
