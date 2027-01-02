import assert from 'node:assert/strict'

// Edge MediaRecorder's fragmented MP4, not a general demuxer. Each track
// uses one run per fragment with explicit sample durations and sizes.
// Count encoded samples independently of the game's draw and route logs.
export function checkMovieTiming(bytes,duration){
  const u=i=>bytes.readUInt32BE(i),tag=i=>bytes.toString('ascii',i,i+4)
  function boxes({a,b},name){
    const found=[]
    for(let i=a;i<b;){
      const size=u(i)
      assert(size>=8 && i+size<=b,'Bad MP4 box at '+i)
      if(tag(i+4)===name)found.push({a:i+8,b:i+size})
      i+=size
    }
    return found
  }
  function one(parent,name){
    const hits=boxes(parent,name)
    assert.equal(hits.length,1,'Expected one MP4 '+name)
    return hits[0]
  }
  const file={a:0,b:bytes.length},tracks=new Map()
  const field=({a})=>u(a+(bytes[a]===1?20:12))
  for(const trak of boxes(one(file,'moov'),'trak')){
    const media=one(trak,'mdia'),scale=field(one(media,'mdhd'))
    const table=one(one(media,'minf'),'stbl')
    const codec=tag(one(table,'stsd').a+12)
    assert(scale>0 && ['mp4a','avc1'].includes(codec),'Unexpected MP4 stream '+codec)
    tracks.set(field(one(trak,'tkhd')),{codec,scale,count:0,last:0,end:0,max:0})
  }
  assert.equal(tracks.size,2)
  for(const moof of boxes(file,'moof')){
    assert.equal(tag(moof.b+4),'mdat')
    let data=moof.b+8
    for(const traf of boxes(moof,'traf')){
      const head=one(traf,'tfhd').a,base=one(traf,'tfdt').a
      const r=tracks.get(u(head+4)),{a,b}=one(traf,'trun')
      assert(r,'Unknown MP4 track')
      let t=bytes[base]===1?Number(bytes.readBigUInt64BE(base+4)):u(base+4)
      // tfdt and the preceding run round independently at fragment cuts.
      assert(Math.abs(t-r.end)<r.scale*.01,'Discontinuous '+r.codec+' at '+t/r.scale+' s')
      const flags=u(a)&0xffffff,count=u(a+4)
      // Offset from moof, optional first-sample flags, then duration/size
      // pairs only. No composition offsets, so decode and display order agree.
      assert((flags===0x301 || flags===0x305) && (u(head)&0x20000),'Unexpected MP4 run layout')
      assert.equal(moof.a-8+u(a+8),data,'MP4 sample offset')
      const start=a+12+(flags&4)
      assert.equal(start+count*8,b,'MP4 sample table size')
      for(let i=start;i<b;i+=8){
        assert(u(i)>0 && u(i+4)>0 && (!r.count || t>r.last),'Bad '+r.codec+' sample')
        r.max=Math.max(r.max,t-r.last)
        r.last=t
        t+=u(i)
        data+=u(i+4)
        r.count++
      }
      r.end=t
    }
    assert.equal(data,moof.b+u(moof.b),'MP4 fragment payload size')
  }
  function stats(codec){
    const r=[...tracks.values()].find(t=>t.codec===codec)
    assert(r?.count,'Missing '+codec+' samples')
    const seconds=r.end/r.scale
    const maxMs=1000*Math.max(r.max,r.end-r.last)/r.scale
    assert(Math.abs(seconds-duration)<.5,codec+' length '+seconds+' s')
    if(codec==='mp4a')assert(Math.abs(r.count*1024-r.end)<r.scale*.1,'AAC frame count mismatch')
    assert(maxMs<200,codec+' gap '+maxMs+' ms')
    console.log('MP4',codec,r.count,'samples',seconds.toFixed(3),'s, max interval',maxMs.toFixed(2),'ms')
    return {samples:r.count,seconds,maxMs}
  }
  const video=stats('avc1'),audio=stats('mp4a'),fps=video.samples/video.seconds
  assert(Math.abs(video.seconds-audio.seconds)<.2,'MP4 audio/video duration mismatch')
  assert(Math.abs(fps-30)<1,'MP4 cadence '+fps+' fps')
  console.log('MP4 encoded video',fps.toFixed(3),'fps')
  return {video,audio,fps}
}
