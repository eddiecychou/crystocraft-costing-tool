// h264-mp4-encoder emits a single, constant-rate track with the index at EOF.
// Replace just its sample timing with GIF centiseconds, then move the index
// before the video for progressive playback. Reject any unexpected container.
export function motionTiming(bytes, delays) {
  const movie=Buffer.from(bytes)
  function box(type,parent) {
    let pos=parent ? parent+8 : 0
    const end=parent ? parent+movie.readUInt32BE(parent) : movie.length
    while(pos+8<=end) {
      const size=movie.readUInt32BE(pos)
      if (size<8 || pos+size>end) break
      if (movie.toString('ascii',pos+4,pos+8)===type) return pos
      pos+=size
    }
    throw Error('Unexpected MP4 layout: '+type)
  }
  const moov=box('moov'), trak=box('trak',moov), mdia=box('mdia',trak)
  const minf=box('minf',mdia), stbl=box('stbl',minf)
  const stts=box('stts',stbl), stco=box('stco',stbl), mdat=box('mdat')
  const end=moov+movie.readUInt32BE(moov)
  if (end>movie.length || mdat>=moov ||
      movie.readUInt32BE(stts)!==24 || movie.readUInt32BE(stts+16)!==delays.length)
    throw Error('Unexpected MP4 samples')
  const duration=delays.reduce((a,b)=>a+b,0)*900
  for (const header of [box('mvhd',moov),box('mdhd',mdia)]) {
    if (movie[header+8] || movie.readUInt32BE(header+20)!==90000) throw Error('Unknown MP4 clock')
    movie.writeUInt32BE(duration,header+24)
  }
  movie.writeUInt32BE(duration,box('tkhd',trak)+28)
  const table=Buffer.alloc(delays.length*8)
  delays.forEach((delay,i)=>{
    table.writeUInt32BE(1,i*8)
    table.writeUInt32BE(delay*900,i*8+4)
  })
  movie.writeUInt32BE(delays.length,stts+12)
  for (const pos of [moov,trak,mdia,minf,stbl,stts])
    movie.writeUInt32BE(movie.readUInt32BE(pos)+table.length-8,pos)
  for(let i=0;i<movie.readUInt32BE(stco+12);i++) {
    const pos=stco+16+4*i
    movie.writeUInt32BE(movie.readUInt32BE(pos)+movie.readUInt32BE(moov),pos)
  }
  return Buffer.concat([movie.subarray(0,mdat),movie.subarray(moov,stts+16),table,
    movie.subarray(stts+24,end),movie.subarray(mdat,moov)])
}
