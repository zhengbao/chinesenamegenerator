import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FEEDBACK_MAX_BODY_BYTES } from '../../shared/feedback/limits.ts'
import {
  contentLengthExceedsLimit,
  parseMultipartForm,
  readRequestBodyWithCap,
} from './feedbackBody.ts'

describe('feedback body limits', () => {
  it('rejects an oversized Content-Length before reading the body', () => {
    assert.equal(contentLengthExceedsLimit(String(FEEDBACK_MAX_BODY_BYTES + 1)), true)
    assert.equal(contentLengthExceedsLimit(String(FEEDBACK_MAX_BODY_BYTES)), false)
    assert.equal(contentLengthExceedsLimit(undefined), false)
  })

  it('stops reading once the hard body cap is exceeded', async () => {
    const oversized = new Uint8Array(FEEDBACK_MAX_BODY_BYTES + 8)
    const request = new Request('https://chinesenamegenerator.app/api/feedback', {
      method: 'POST',
      body: oversized,
    })
    await assert.rejects(
      () => readRequestBodyWithCap(request, FEEDBACK_MAX_BODY_BYTES),
      (error: unknown) => Boolean(error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 413),
    )
  })

  it('parses a binary screenshot from native multipart form data', async () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01])
    const form = new FormData()
    form.set('text', 'Looks good')
    form.set('screenshot', new File([png], 'shot.png', { type: 'image/png' }))
    const encoded = new Response(form)
    const contentType = encoded.headers.get('content-type') || ''
    const body = new Uint8Array(await encoded.arrayBuffer())
    const parsed = await parseMultipartForm(body, contentType)
    const file = parsed.get('screenshot')
    assert.equal(parsed.get('text'), 'Looks good')
    assert.ok(file instanceof File)
    const bytes = new Uint8Array(await file.arrayBuffer())
    assert.equal(bytes[0], 0x89)
    assert.equal(bytes[1], 0x50)
  })
})
