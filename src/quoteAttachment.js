import { ref as storageRef, uploadBytes, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { storage } from './firebase'

// One path per selection, including same-name files. Retry reuses completed
// uploads and only retries the URL lookup if that was the failing step.
export function stageFile(id, file) {
  const path = `client_quotes/${id}/${crypto.randomUUID()}_${file.name}`
  let uploaded = false
  let url
  return {
    path, name: file.name, type: file.type,
    ready: () => !!url,
    async upload(onProgress) {
      const ref = storageRef(storage, path)
      if (!uploaded) {
        if (onProgress) {
          const task = uploadBytesResumable(ref, file)
          const unsubscribe = task.on('state_changed', ({ bytesTransferred, totalBytes }) => {
            onProgress(totalBytes ? Math.floor(100 * bytesTransferred / totalBytes) : 0)
          })
          try { await task } finally { unsubscribe() }
        } else {
          await uploadBytes(ref, file)
        }
        uploaded = true
      }
      if (!url) url = await getDownloadURL(ref)
      return { path, name: file.name, url }
    },
  }
}
