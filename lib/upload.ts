"use client"

import { call, type Audience } from "./client"

export type Uploaded = { key: string; publicUrl: string }

const MULTIPART_FROM = 100 * 1024 * 1024

// Uploads straight to storage with Testkart's presigned URLs. `folder` must be
// one Testkart accepts for the file type (see its upload/presign validation).
export async function uploadFile(
  file: File,
  folder: string,
  opts: { audience?: Audience; onProgress?: (fraction: number) => void } = {}
): Promise<Uploaded> {
  const audience = opts.audience ?? "teacher"
  const contentType = file.type || "application/octet-stream"
  const meta = { fileName: file.name, contentType, folder, fileSize: file.size }

  if (file.size < MULTIPART_FROM) {
    const res = await call<{
      presignedUrl: string
      key: string
      publicUrl: string
    }>(audience, "upload/presign", meta)
    const put = await fetch(res.presignedUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    })
    if (!put.ok) throw new Error(`Upload failed (${put.status})`)
    opts.onProgress?.(1)
    return { key: res.key, publicUrl: res.publicUrl }
  }

  const init = await call<{
    uploadId: string
    key: string
    publicUrl: string
    partSize: number
    parts: { partNumber: number; presignedUrl: string }[]
  }>(audience, "upload/multipart/initiate", meta)

  let done = 0
  for (const part of init.parts) {
    const start = (part.partNumber - 1) * init.partSize
    const res = await fetch(part.presignedUrl, {
      method: "PUT",
      body: file.slice(start, start + init.partSize),
    })
    if (!res.ok) throw new Error(`Upload failed on part ${part.partNumber}`)
    done += 1
    opts.onProgress?.(done / init.parts.length)
  }
  await call(audience, "upload/multipart/complete", {
    uploadId: init.uploadId,
    key: init.key,
    partCount: init.parts.length,
  })
  return { key: init.key, publicUrl: init.publicUrl }
}
