import {
  FEEDBACK_HONEYPOT_FIELD,
  FEEDBACK_MAX_BODY_BYTES,
  FEEDBACK_SCREENSHOT_MAX_BYTES,
} from '../../shared/feedback/limits.ts'
import {
  buildFeedbackSourceUrl,
  detectScreenshotType,
  normalizeFeedbackText,
  validateFeedbackFields,
  validateScreenshotMeta,
} from '../../shared/feedback/validate.ts'
import { SITE_URL } from '../../app/shared/seo/site.ts'
import {
  contentLengthExceedsLimit,
  parseMultipartForm,
  readRequestBodyWithCap,
} from '../utils/feedbackBody.ts'
import { deliverFeedback } from '../utils/feedbackDeliver.ts'
import { getFeedbackEnv } from '../utils/feedbackEnv.ts'
import {
  clientIpFromHeaders,
  consumeFeedbackRateLimit,
  hmacRateLimitKey,
  rateLimitHmacMaterial,
} from '../utils/feedbackRateLimit.ts'

function requestOrigin(event: Parameters<typeof getRequestURL>[0]): string {
  const url = getRequestURL(event)
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    return url.origin
  }
  return SITE_URL
}

function formText(form: FormData, name: string): string {
  const value = form.get(name)
  return typeof value === 'string' ? value : ''
}

export default defineEventHandler(async (event) => {
  const contentType = getHeader(event, 'content-type') || ''
  if (!contentType.includes('multipart/form-data')) {
    throw createError({ statusCode: 415, statusMessage: 'Send feedback as multipart form data.' })
  }

  if (contentLengthExceedsLimit(getHeader(event, 'content-length'))) {
    throw createError({ statusCode: 413, statusMessage: 'The feedback request is too large.' })
  }

  const request = toWebRequest(event)
  let body: Uint8Array
  try {
    body = await readRequestBodyWithCap(request, FEEDBACK_MAX_BODY_BYTES)
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 413) {
      throw createError({ statusCode: 413, statusMessage: 'The feedback request is too large.' })
    }
    throw error
  }

  let form: FormData
  try {
    form = await parseMultipartForm(body, contentType)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Could not read the feedback form.' })
  }

  const honeypot = formText(form, FEEDBACK_HONEYPOT_FIELD).trim()
  if (honeypot) {
    return { ok: true }
  }

  const text = normalizeFeedbackText(formText(form, 'text'))
  const contact = normalizeFeedbackText(formText(form, 'contact'))
  const pagePath = formText(form, 'pagePath')
  const fileValue = form.get('screenshot')

  let screenshot: { bytes: Uint8Array, type: 'image/png' | 'image/jpeg' | 'image/webp' } | undefined
  if (fileValue instanceof File && fileValue.size > 0) {
    const bytes = new Uint8Array(await fileValue.arrayBuffer())
    const metaIssue = validateScreenshotMeta(bytes.byteLength, fileValue.type)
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
  const ip = clientIpFromHeaders({
    cfConnectingIp: getHeader(event, 'cf-connecting-ip'),
    hostname: getRequestURL(event).hostname,
  })
  const visitorKey = await hmacRateLimitKey(ip, rateLimitHmacMaterial(env))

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
