import { FEEDBACK_SCREENSHOT_ONLY_TITLE } from '../../shared/feedback/limits.ts'
import { screenshotExtension } from '../../shared/feedback/validate.ts'
import type { FeedbackScreenshotType } from '../../shared/feedback/limits.ts'

const NOTION_VERSION = '2026-12-01'
const NOTION_API = 'https://api.notion.com/v1'

export interface NotionFeedbackInput {
  token: string
  dataSourceId: string
  text: string
  contact: string
  sourceUrl: string
  screenshot?: {
    bytes: Uint8Array
    type: FeedbackScreenshotType
  }
}

export interface NotionFeedbackResult {
  pageId: string
  pageUrl: string
}

export type NotionFetch = typeof fetch

function notionHeaders(token: string, json = true): HeadersInit {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    'Notion-Version': NOTION_VERSION,
  }
  if (json) headers['Content-Type'] = 'application/json'
  return headers
}

async function notionJson<T>(
  fetcher: NotionFetch,
  token: string,
  url: string,
  init: RequestInit,
): Promise<T> {
  const response = await fetcher(url, init)
  if (!response.ok) {
    throw new Error(`notion_http_${response.status}`)
  }
  return await response.json() as T
}

async function uploadScreenshot(
  fetcher: NotionFetch,
  token: string,
  screenshot: NonNullable<NotionFeedbackInput['screenshot']>,
): Promise<string> {
  const filename = `screenshot.${screenshotExtension(screenshot.type)}`
  const created = await notionJson<{ id?: string }>(fetcher, token, `${NOTION_API}/file_uploads`, {
    method: 'POST',
    headers: notionHeaders(token),
    body: JSON.stringify({
      mode: 'single_part',
      filename,
      content_type: screenshot.type,
    }),
  })
  if (!created.id) throw new Error('notion_upload_missing_id')

  const form = new FormData()
  form.append('file', new Blob([screenshot.bytes], { type: screenshot.type }), filename)

  const sent = await fetcher(`${NOTION_API}/file_uploads/${created.id}/send`, {
    method: 'POST',
    headers: notionHeaders(token, false),
    body: form,
  })
  if (!sent.ok) throw new Error(`notion_http_${sent.status}`)
  return created.id
}

function titleFromText(text: string): string {
  return text || FEEDBACK_SCREENSHOT_ONLY_TITLE
}

export async function createNotionFeedbackPage(
  input: NotionFeedbackInput,
  fetcher: NotionFetch = fetch,
): Promise<NotionFeedbackResult> {
  let fileUploadId: string | undefined
  if (input.screenshot) {
    fileUploadId = await uploadScreenshot(fetcher, input.token, input.screenshot)
  }

  const properties: Record<string, unknown> = {
    反馈内容: {
      title: [{ type: 'text', text: { content: titleFromText(input.text) } }],
    },
    处理状态: {
      select: { name: '待处理' },
    },
    来源页面: {
      url: input.sourceUrl,
    },
  }

  if (input.contact) {
    properties['联系方式'] = {
      rich_text: [{ type: 'text', text: { content: input.contact } }],
    }
  }

  if (fileUploadId) {
    properties['截图'] = {
      files: [{
        type: 'file_upload',
        file_upload: { id: fileUploadId },
        name: `screenshot.${screenshotExtension(input.screenshot!.type)}`,
      }],
    }
  }

  const page = await notionJson<{ id?: string, url?: string }>(fetcher, input.token, `${NOTION_API}/pages`, {
    method: 'POST',
    headers: notionHeaders(input.token),
    body: JSON.stringify({
      parent: { type: 'data_source_id', data_source_id: input.dataSourceId },
      properties,
    }),
  })

  if (!page.id) throw new Error('notion_page_missing_id')
  return {
    pageId: page.id,
    pageUrl: page.url || `https://www.notion.so/${page.id.replace(/-/g, '')}`,
  }
}
