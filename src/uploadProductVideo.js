import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { saveThumbnail } from './homepageThumbnail.js'
import { prepareVideo, productGallery } from './productVideo.js'
import { catalogueUploadMetadata } from './catalogueImagePolicy.js'

export async function uploadProductVideo(storage, folder, file) {
  if (!productGallery(folder) && !/^range_products\/[^/]+$/.test(folder)) throw Error('Unsupported video gallery')
  const { blob, orientation } = await prepareVideo(file)
  const stem = folder + '/' + crypto.randomUUID() + '.video'
  const path = stem + '.jpg'
  const video = ref(storage, stem + '.mp4')
  const poster = ref(storage, path)
  const uploaded = await uploadBytes(video, file, { contentType: 'video/mp4', cacheControl: 'private, max-age=600' })
  try {
    await uploadBytes(poster, blob, {
      ...catalogueUploadMetadata(path, 'image/jpeg'),
      customMetadata: { videoGeneration: uploaded.metadata.generation },
    })
  } catch (err) {
    await deleteObject(video).catch(() => {})
    throw err
  }
  void saveThumbnail(storage, path, blob)
  return { path, url: await getDownloadURL(poster), orientation }
}
