import { detectOrientation } from './imageResize.js'

export const videoPoster = url => typeof url === 'string' && /\.video\.jpg$/i.test(url.split(/[?#]/, 1)[0])
export const mp4File = file => file.type === 'video/mp4' || /\.mp4$/i.test(file.name)
export const productGallery = path => /^products\/[^/]+\/images$/.test(path)

// Keep the image contract for exports, search, and reduced motion. Only the
// product player resolves the companion MP4. Never store a signed playback URL.
export async function prepareVideo(file) {
  if (!mp4File(file) || !file.size || file.size > 25 * 1024 * 1024) throw Error('Choose an MP4 up to 25 MB.')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (String.fromCharCode(...header.slice(4, 8)) !== 'ftyp') throw Error('Invalid MP4 file.')
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const url = URL.createObjectURL(file)
  let timer
  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('Video preview timed out.')), 20000)
      video.onloadeddata = resolve
      video.onerror = () => reject(Error('Cannot decode this video. Try H.264 MP4.'))
      video.src = url
      video.load()
    })
    const { videoWidth: w, videoHeight: h } = video
    if (!w || !h || !Number.isFinite(video.duration)) throw Error('Invalid video.')
    const scale = Math.min(1, 1600 / Math.max(w,h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .92))
    if (!blob) throw Error('Could not create the video preview.')
    return { blob, orientation: detectOrientation(w,h) }
  } finally {
    clearTimeout(timer)
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
