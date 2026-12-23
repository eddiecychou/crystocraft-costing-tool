import { realpath, open } from 'node:fs/promises'
import { constants } from 'node:fs'
import { homedir } from 'node:os'
import { basename, delimiter, isAbsolute, join, relative, sep } from 'node:path'
import { digest, originalType } from '../../netlify/edge-functions/lib/quoteOriginal.js'

export async function prepareOriginal({ file_path, expected_sha256, ...input },
  roots = process.env.OC_QUOTE_ROOTS?.split(delimiter) || ['Desktop', 'Downloads', 'Developer/Product Design'].map(dir => join(homedir(), dir))) {
  if (!isAbsolute(file_path)) throw new Error('Provide an absolute local original file path')
  const path = await realpath(file_path).catch(() => null)
  if (!path || !roots.some(root => isAbsolute(root) && relative(root, path).split(sep).every(part => part && !part.startsWith('.')))
      || basename(path).normalize() !== basename(file_path).normalize()) throw new Error('Original must be inside an approved quote folder')
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile()) throw new Error('Expected a regular file')
    const { size } = stat
    const file_name = basename(file_path)
    originalType(file_name, size)
    const bytes = Buffer.alloc(size + 1)
    let offset = 0
    while (offset <= size) {
      const { bytesRead } = await file.read(bytes, offset, bytes.length - offset, offset)
      if (!bytesRead) break
      offset += bytesRead
    }
    const data = bytes.subarray(0, offset)
    originalType(file_name, size, data)
    const sha256 = await digest(data)
    if ((input.dry_run === false || expected_sha256 !== undefined) && expected_sha256 !== sha256)
      throw new Error('Preview the original first and supply its matching expected_sha256')
    return { input: { ...input, file_name, file_size: size, sha256 }, bytes: input.dry_run === false ? data : undefined }
  } finally { await file.close() }
}
