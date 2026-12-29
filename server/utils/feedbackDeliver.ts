import { screenshotExtension } from '../../shared/feedback/validate.ts'
import type { FeedbackScreenshotType } from '../../shared/feedback/limits.ts'
import { sendFeedbackEmail } from './feedbackEmail.ts'
import { emailConfigured, notionConfigured, type FeedbackEnv } from './feedbackEnv.ts'
import { createNotionFeedbackPage, type NotionFetch } from './feedbackNotion.ts'

export interface FeedbackDeliveryInput {
  text: string
  contact: string
  sourceUrl: string
  screenshot?: {
    bytes: Uint8Array
    type: FeedbackScreenshotType
  }
}

export interface FeedbackDeliveryResult {
  accepted: boolean
  notion: 'ok' | 'skipped' | 'failed'
  email: 'ok' | 'skipped' | 'failed'
  notionUrl?: string
}

export interface FeedbackDeliveryDeps {
  env: FeedbackEnv
  fetch?: NotionFetch
  log?: (event: Record<string, string | number | boolean>) => void
}

function logFailure(
  log: FeedbackDeliveryDeps['log'],
  channel: 'notion' | 'email',
  reason: string,
): void {
  log?.({ event: 'feedback_delivery_failed', channel, reason })
}

export async function deliverFeedback(
  input: FeedbackDeliveryInput,
  deps: FeedbackDeliveryDeps,
): Promise<FeedbackDeliveryResult> {
  const notionReady = notionConfigured(deps.env)
  const emailReady = emailConfigured(deps.env)
  const log = deps.log ?? ((event) => console.error(JSON.stringify(event)))

  if (!notionReady && !emailReady) {
    return { accepted: false, notion: 'skipped', email: 'skipped' }
  }

  let notion: FeedbackDeliveryResult['notion'] = notionReady ? 'failed' : 'skipped'
  let notionUrl: string | undefined

  if (notionReady) {
    try {
      const page = await createNotionFeedbackPage({
        token: deps.env.NOTION_TOKEN!.trim(),
        dataSourceId: deps.env.NOTION_FEEDBACK_DATA_SOURCE_ID!.trim(),
        text: input.text,
        contact: input.contact,
        sourceUrl: input.sourceUrl,
        screenshot: input.screenshot,
      }, deps.fetch ?? fetch)
      notion = 'ok'
      notionUrl = page.pageUrl
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'notion_failed'
      logFailure(log, 'notion', reason.startsWith('notion_') ? reason : 'notion_failed')
    }
  }

  let email: FeedbackDeliveryResult['email'] = emailReady ? 'failed' : 'skipped'
  if (emailReady) {
    try {
      await sendFeedbackEmail(deps.env.FEEDBACK_EMAIL!, {
        to: deps.env.FEEDBACK_EMAIL_TO!.trim(),
        text: input.text,
        contact: input.contact,
        sourceUrl: input.sourceUrl,
        notionUrl,
        notionFailed: notion === 'failed',
        screenshot: input.screenshot
          ? {
              bytes: input.screenshot.bytes,
              type: input.screenshot.type,
              filename: `screenshot.${screenshotExtension(input.screenshot.type)}`,
            }
          : undefined,
      })
      email = 'ok'
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error
        ? String((error as { code: unknown }).code)
        : 'email_failed'
      logFailure(log, 'email', code)
    }
  }

  return {
    accepted: notion === 'ok' || email === 'ok',
    notion,
    email,
    notionUrl,
  }
}
