import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildFeedbackEmail, sendFeedbackEmail } from './feedbackEmail.ts'
import { deliverFeedback } from './feedbackDeliver.ts'
import type { FeedbackEmailBinding, FeedbackEnv } from './feedbackEnv.ts'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function notionFetch(options: { fail?: boolean } = {}): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = String(input)
    if (options.fail) return jsonResponse({ message: 'nope' }, 500)
    if (url.endsWith('/file_uploads')) return jsonResponse({ id: 'upload-1' })
    if (url.includes('/file_uploads/') && url.endsWith('/send')) return jsonResponse({ status: 'uploaded' })
    if (url.endsWith('/pages')) {
      return jsonResponse({ id: 'page-1', url: 'https://www.notion.so/page-1' })
    }
    return jsonResponse({}, 404)
  }) as typeof fetch
}

function emailBinding(options: { fail?: boolean, sent?: unknown[] } = {}): FeedbackEmailBinding {
  return {
    async send(message) {
      options.sent?.push(message)
      if (options.fail) {
        const error = new Error('send failed') as Error & { code: string }
        error.code = 'E_SENDER_DOMAIN_NOT_AVAILABLE'
        throw error
      }
      return { messageId: 'msg-1' }
    },
  }
}

const baseInput = {
  text: 'Please add more surname notes.',
  contact: 'visitor@example.com',
  sourceUrl: 'https://chinesenamegenerator.app/',
}

describe('deliverFeedback', () => {
  it('accepts a submission when Notion succeeds and email fails', async () => {
    const logs: Array<Record<string, string | number | boolean>> = []
    const env: FeedbackEnv = {
      NOTION_TOKEN: 'secret-token',
      NOTION_FEEDBACK_DATA_SOURCE_ID: 'data-source',
      FEEDBACK_EMAIL_TO: 'owner@example.com',
      FEEDBACK_EMAIL: emailBinding({ fail: true }),
    }
    const result = await deliverFeedback(baseInput, {
      env,
      fetch: notionFetch(),
      log: (event) => logs.push(event),
    })
    assert.equal(result.accepted, true)
    assert.equal(result.notion, 'ok')
    assert.equal(result.email, 'failed')
    assert.equal(logs[0]?.channel, 'email')
    assert.equal(JSON.stringify(logs).includes('Please add more surname notes.'), false)
    assert.equal(JSON.stringify(logs).includes('visitor@example.com'), false)
    assert.equal(JSON.stringify(logs).includes('secret-token'), false)
  })

  it('accepts a submission when email succeeds after Notion fails, and says so in the email', async () => {
    const sent: unknown[] = []
    const env: FeedbackEnv = {
      NOTION_TOKEN: 'secret-token',
      NOTION_FEEDBACK_DATA_SOURCE_ID: 'data-source',
      FEEDBACK_EMAIL_TO: 'owner@example.com',
      FEEDBACK_EMAIL: emailBinding({ sent }),
    }
    const result = await deliverFeedback(baseInput, {
      env,
      fetch: notionFetch({ fail: true }),
      log: () => {},
    })
    assert.equal(result.accepted, true)
    assert.equal(result.notion, 'failed')
    assert.equal(result.email, 'ok')
    const message = sent[0] as { text: string, html: string, replyTo?: string, subject: string }
    assert.match(message.text, /Notion 同步失败/)
    assert.match(message.html, /Notion 同步失败/)
    assert.equal(message.replyTo, 'visitor@example.com')
    assert.match(message.subject, /Chinese Name Generator/)
  })

  it('rejects when neither channel is configured or both fail', async () => {
    const none = await deliverFeedback(baseInput, { env: {}, log: () => {} })
    assert.equal(none.accepted, false)

    const bothFailed = await deliverFeedback(baseInput, {
      env: {
        NOTION_TOKEN: 'secret-token',
        NOTION_FEEDBACK_DATA_SOURCE_ID: 'data-source',
        FEEDBACK_EMAIL_TO: 'owner@example.com',
        FEEDBACK_EMAIL: emailBinding({ fail: true }),
      },
      fetch: notionFetch({ fail: true }),
      log: () => {},
    })
    assert.equal(bothFailed.accepted, false)
  })
})

describe('buildFeedbackEmail', () => {
  it('sets reply-to only for a valid email and escapes HTML', () => {
    const withEmail = buildFeedbackEmail({
      ...baseInput,
      text: '<script>alert(1)</script>',
      notionFailed: false,
      notionUrl: 'https://www.notion.so/page-1',
    })
    assert.equal(withEmail.replyTo, 'visitor@example.com')
    assert.equal(withEmail.html.includes('<script>'), false)
    assert.match(withEmail.html, /&lt;script&gt;/)

    const withHandle = buildFeedbackEmail({
      ...baseInput,
      contact: '@handle',
      notionFailed: false,
    })
    assert.equal(withHandle.replyTo, undefined)
    assert.match(withEmail.subject, /Chinese Name Generator/)
  })

  it('omits replyTo and attachments when they are not needed', async () => {
    const sent: unknown[] = []
    await sendFeedbackEmail(emailBinding({ sent }), {
      to: 'owner@example.com',
      text: 'Hello',
      contact: '@handle',
      sourceUrl: 'https://chinesenamegenerator.app/',
      notionFailed: false,
    })
    const message = sent[0] as Record<string, unknown>
    assert.equal('replyTo' in message, false)
    assert.equal('attachments' in message, false)
  })
})
