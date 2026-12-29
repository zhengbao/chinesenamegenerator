import {
  FEEDBACK_HONEYPOT_FIELD,
  FEEDBACK_SCREENSHOT_MAX_BYTES,
  FEEDBACK_VISITOR_COOKIE,
} from '../../shared/feedback/limits.ts'
import {
  buildFeedbackSourceUrl,
  detectScreenshotType,
  normalizeFeedbackText,
  validateFeedbackFields,
  validateScreenshotMeta,
} from '../../shared/feedback/validate.ts'
import { SITE_URL } from '../../app/shared/seo/site.ts'
import { deliverFeedback } from '../utils/feedbackDeliver.ts'
import { getFeedbackEnv } from '../utils/feedbackEnv.ts'
import { consumeFeedbackRateLimit, hashRateLimitKey } from '../utils/feedbackRateLimit.ts'

function requestOrigin(event: Parameters<typeof getRequestURL>[0]): string {
  const url = getRequestURL(event)
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return url.origin
  }
  return SITE_URL
}

function fieldValue(parts: Array<{ name?: string, data: Uint8Array, filename?: string, type?: string }>, name: string): string {
  const part = parts.find((item) => item.name === name && !item.filename)
  if (!part) return ''
  return new TextDecoder().decode(part.data)
}

export default defineEventHandler(async (event) => {
  const contentType = getHeader(event, 'content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    throw createError({ statusCode: 415, statusMessage: 'Send feedback as multipart form data.' })
  }

  const parts = await readMultipartFormData(event)
  if (!parts) {
    throw createError({ statusCode: 400, statusMessage: 'Could not read the feedback form.' })
  }

  const honeypot = fieldValue(parts, FEEDBACK_HONEYPOT_FIELD).trim()
  if (honeypot) {
    return { ok: true }
  }

  const text = normalizeFeedbackText(fieldValue(parts, 'text'))
  const contact = normalizeFeedbackText(fieldValue(parts, 'contact'))
  const pagePath = fieldValue(parts, 'pagePath')
  const filePart = parts.find((item) => item.name === 'screenshot' && item.filename)

  let screenshot: { bytes: Uint8Array, type: 'image/png' | 'image/jpeg' | 'image/webp' } | undefined
  if (filePart) {
    const bytes = new Uint8Array(filePart.data)
    const metaIssue = validateScreenshotMeta(bytes.byteLength, filePart.type)
    if (metaIssue) {
      throw createError({ statusCode: 400, statusMessage: metaIssue.message })
    }
    if (bytes.byteLength > FEEDBACK_SCREENSHOT_MAX_BYTES) {
      throw createError({ statusCode: 400, statusMessage: 'Screenshots must be 5 MB or smaller.' })
    }
    const detected = detectScreenshotType(bytes)
    if (!detected) {
      throw createError({ statusCode: 400, statusMessage: 'Use a PNG, JPEG, or WebP screenshot.' })
    }
    screenshot = { bytes, type: detected }
  }

  const fieldIssue = validateFeedbackFields({ text, contact }, Boolean(screenshot))
  if (fieldIssue) {
    throw createError({ statusCode: 400, statusMessage: fieldIssue.message })
  }

  const env = getFeedbackEnv(event)
  let visitorId = getCookie(event, FEEDBACK_VISITOR_COOKIE)
  if (!visitorId || !/^[a-f0-9-]{36}$/i.test(visitorId)) {
    visitorId = crypto.randomUUID()
    setCookie(event, FEEDBACK_VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: !['localhost', '127.0.0.1'].includes(getRequestURL(event).hostname),
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
  }

  const ip = getHeader(event, 'cf-connecting-ip') || getHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim() || ''
  const day = new Date().toISOString().slice(0, 10)
  const visitorKey = await hashRateLimitKey(`${visitorId}|${ip}|${day}`)

  const rate = await consumeFeedbackRateLimit({
    db: env.STATS_DB,
    visitorKey,
  })
  if (!rate.allowed) {
    setHeader(event, 'Retry-After', String(rate.retryAfterSec))
    throw createError({ statusCode: 429, statusMessage: 'Please wait before sending more feedback.' })
  }

  const sourceUrl = buildFeedbackSourceUrl(requestOrigin(event), pagePath)
  const result = await deliverFeedback({
    text,
    contact,
    sourceUrl,
    screenshot,
  }, { env })

  if (!result.accepted) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Feedback could not be delivered. Please try again later.',
    })
  }

  return { ok: true }
})
