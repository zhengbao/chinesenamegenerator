/** Shared visitor-feedback limits. Keep in sync with the form copy. */

export const FEEDBACK_TEXT_MAX = 2000
export const FEEDBACK_CONTACT_MAX = 200
export const FEEDBACK_SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024
export const FEEDBACK_SCREENSHOT_ACCEPT = 'image/png,image/jpeg,image/webp'
export const FEEDBACK_SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const

export const FEEDBACK_VISITOR_LIMIT = 5
export const FEEDBACK_GLOBAL_LIMIT = 40
export const FEEDBACK_RATE_WINDOW_MS = 60 * 60 * 1000

export const FEEDBACK_HONEYPOT_FIELD = 'website'
export const FEEDBACK_VISITOR_COOKIE = 'cng_fb'

export const FEEDBACK_SCREENSHOT_ONLY_TITLE = '(仅截图)'

export type FeedbackScreenshotType = (typeof FEEDBACK_SCREENSHOT_TYPES)[number]
