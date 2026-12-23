import { motionTiming } from './motionTiming.js'
import HME from 'h264-mp4-encoder'
import jpeg from 'jpeg-js'
import omggif from 'omggif'

export async function encodeMotion(bytes) {
  const gif = new omggif.GifReader(bytes)
  const {width, height} = gif
  const count = gif.numFrames()
  if (!count || count>600 || !width || !height || width*height>4096000) throw Error('Unsupported GIF dimensions')
  const frames = Array.from({length:count},(_,k)=>gif.frameInfo(k))
  const delays = frames.map(f=>f.delay>1 ? f.delay : 10)
  if (width*height*count>240000000) throw Error('Animation too large')
  const encoder = await HME.createH264MP4Encoder()
  try {
    encoder.width = width+width%2
    encoder.height = height+height%2
    encoder.frameRate = 25
    encoder.quantizationParameter = 24
    encoder.speed = 4
    encoder.initialize()
    const canvas = new Uint8Array(width*height*4).fill(255)
    const padded = new Uint8Array(encoder.width*encoder.height*4).fill(255)
    let poster
    for (const [k,f] of frames.entries()) {
      if (f.x+f.width>width || f.y+f.height>height) throw Error('Invalid bounds')
      const previous = f.disposal===3 ? canvas.slice() : null
      gif.decodeAndBlitFrameRGBA(k,canvas)
      if (!k) poster = jpeg.encode({width,height,data:canvas},90).data
      const odd = width%2 || height%2
      if (odd) for(let y=0;y<height;y++) padded.set(canvas.subarray(y*4*width,(y+1)*4*width),y*4*encoder.width)
      encoder.addFrameRgba(odd ? padded : canvas)
      if (previous) canvas.set(previous)
      if (f.disposal===2) for(let y=f.y;y<f.y+f.height;y++) {
        const start=(y*width+f.x)*4
        canvas.fill(255,start,start+f.width*4)
      }
    }
    encoder.finalize()
    return { video:motionTiming(encoder.FS.readFile(encoder.outputFilename),delays), poster }
  } finally {
    encoder.delete()
  }
}
