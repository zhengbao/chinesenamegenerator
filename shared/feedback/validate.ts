import {
  FEEDBACK_CONTACT_MAX,
  FEEDBACK_SCREENSHOT_MAX_BYTES,
  FEEDBACK_SCREENSHOT_TYPES,
  FEEDBACK_TEXT_MAX,
  type FeedbackScreenshotType,
} from './limits.ts'

export interface FeedbackTextFields {
  text: string
  contact: string
}

export interface FeedbackFieldIssue {
  field: 'text' | 'contact' | 'screenshot' | 'form'
  message: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function normalizeFeedbackText(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value) && value.length <= FEEDBACK_CONTACT_MAX
}

export function validateFeedbackFields(
  fields: FeedbackTextFields,
  hasScreenshot: boolean,
): FeedbackFieldIssue | null {
  if (fields.text.length > FEEDBACK_TEXT_MAX) {
    return { field: 'text', message: `Feedback must be ${FEEDBACK_TEXT_MAX} characters or fewer.` }
  }
  if (fields.contact.length > FEEDBACK_CONTACT_MAX) {
    return { field: 'contact', message: `Contact info must be ${FEEDBACK_CONTACT_MAX} characters or fewer.` }
  }
  if (!fields.text && !hasScreenshot) {
    return { field: 'form', message: 'Please add feedback text or a screenshot.' }
  }
  return null
}

export function declaredScreenshotType(value: string | undefined): FeedbackScreenshotType | null {
  if (!value) return null
  const normalized = value.toLowerCase() === 'image/jpg' ? 'image/jpeg' : value.toLowerCase()
  return (FEEDBACK_SCREENSHOT_TYPES as readonly string[]).includes(normalized)
    ? normalized as FeedbackScreenshotType
    : null
}

export function validateScreenshotMeta(size: number, declaredType?: string): FeedbackFieldIssue | null {
  if (size <= 0) {
    return { field: 'screenshot', message: 'The screenshot file is empty.' }
  }
  if (size > FEEDBACK_SCREENSHOT_MAX_BYTES) {
    return { field: 'screenshot', message: 'Screenshots must be 5 MB or smaller.' }
  }
  if (declaredType && !declaredScreenshotType(declaredType) && declaredType !== 'application/octet-stream') {
    return { field: 'screenshot', message: 'Use a PNG, JPEG, or WebP screenshot.' }
  }
  return null
}

export function detectScreenshotType(bytes: Uint8Array): FeedbackScreenshotType | null {
  if (bytes.length >= 8
    && bytes[0] === 0x89
    && bytes[1] === 0x50
    && bytes[2] === 0x4e
    && bytes[3] === 0x47
    && bytes[4] === 0x0d
    && bytes[5] === 0x0a
    && bytes[6] === 0x1a
    && bytes[7] === 0x0a) {
    return 'image/png'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (bytes.length >= 12
    && bytes[0] === 0x52
    && bytes[1] === 0x49
    && bytes[2] === 0x46
    && bytes[3] === 0x46
    && bytes[8] === 0x57
    && bytes[9] === 0x45
    && bytes[10] === 0x42
    && bytes[11] === 0x50) {
    return 'image/webp'
  }
  return null
}

export function screenshotExtension(type: FeedbackScreenshotType): string {
  if (type === 'image/png') return 'png'
  if (type === 'image/webp') return 'webp'
  return 'jpg'
}

const ALLOWED_PATH = /^\/(?:surnames(?:\/[a-z0-9-]+)?)?$/

export function sanitizeFeedbackPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/'
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return '/'
  const pathOnly = trimmed.split('?')[0]?.split('#')[0] || '/'
  if (pathOnly.length > 180) return '/'
  if (pathOnly !== '/' && pathOnly.endsWith('/')) {
    const withoutSlash = pathOnly.slice(0, -1)
    return ALLOWED_PATH.test(withoutSlash) ? withoutSlash : '/'
  }
  return ALLOWED_PATH.test(pathOnly) ? pathOnly : '/'
}

export function buildFeedbackSourceUrl(origin: string, path: unknown): string {
  const safeOrigin = origin.replace(/\/$/, '')
  return `${safeOrigin}${sanitizeFeedbackPath(path)}`
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
