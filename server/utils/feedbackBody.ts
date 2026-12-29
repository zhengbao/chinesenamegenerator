import { FEEDBACK_MAX_BODY_BYTES } from '../../shared/feedback/limits.ts'

export function contentLengthExceedsLimit(
  contentLengthHeader: string | undefined,
  maxBytes = FEEDBACK_MAX_BODY_BYTES,
): boolean {
  if (!contentLengthHeader) return false
  const length = Number(contentLengthHeader)
  return Number.isFinite(length) && length > maxBytes
}

export async function readRequestBodyWithCap(
  request: Request,
  maxBytes = FEEDBACK_MAX_BODY_BYTES,
): Promise<Uint8Array> {
  if (!request.body) return new Uint8Array()

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (!value) continue
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      throw Object.assign(new Error('payload_too_large'), { statusCode: 413 })
    }
    chunks.push(value)
  }

  const body = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}

export async function parseMultipartForm(
  body: Uint8Array,
  contentType: string,
): Promise<FormData> {
  return await new Response(body, {
    headers: { 'Content-Type': contentType },
  }).formData()
}
