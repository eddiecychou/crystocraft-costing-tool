export const PART = 3 * 1024 * 1024
export const MAX_BYTES = 100 * 1024 * 1024
export const CATEGORIES = ['3D models','Technical drawings','Renderings','References','Supplier documents','Prototypes']
export const PREVIEWS = {jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',pdf:'application/pdf',stl:'model/stl'}
export const ORIGINALS = [...Object.keys(PREVIEWS),...'shapr step stp iges igs 3mf glb obj fbx blend dwg dxf ai eps svg psd tif tiff cdr zip doc docx xls xlsx pptx txt csv mp4 mov'.split(' ')]
export const extension = name => name.slice(name.lastIndexOf('.')+1).toLowerCase()
export function validateFile({name,size},preview=false){
  if(typeof name!=='string'||name.length>200||!/^.+\.[a-z0-9]+$/i.test(name)||/[\\/\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(name)||
    !(preview?Object.keys(PREVIEWS):ORIGINALS).includes(extension(name)))throw Error('Choose a supported '+(preview?'preview':'original')+' file.')
  if(!Number.isSafeInteger(size)||size<1||size>MAX_BYTES)throw Error('Each file must be between 1 byte and 100 MB.')
}
export function sizeText(size){
  return size<1048576 ? Math.ceil(size/1024)+' KB' : (size/1048576).toFixed(1)+' MB'
}
