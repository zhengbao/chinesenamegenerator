import { escapeHtml, isValidEmail } from '../../shared/feedback/validate.ts'
import type { FeedbackEmailBinding } from './feedbackEnv.ts'
import type { FeedbackScreenshotType } from '../../shared/feedback/limits.ts'

export const FEEDBACK_EMAIL_FROM = {
  email: 'feedback@chinesenamegenerator.app',
  name: 'Chinese Name Generator',
}

export interface FeedbackEmailInput {
  to: string
  text: string
  contact: string
  sourceUrl: string
  notionUrl?: string
  notionFailed: boolean
  screenshot?: {
    bytes: Uint8Array
    type: FeedbackScreenshotType
    filename: string
  }
}

function screenshotNote(input: FeedbackEmailInput): string {
  if (!input.screenshot) return '无截图'
  return '截图已附在本邮件中。若附件缺失，可在 Notion 中查看。'
}

export function buildFeedbackEmail(input: FeedbackEmailInput): {
  subject: string
  text: string
  html: string
  replyTo?: string
} {
  const textBody = input.text || '（仅截图，无文字反馈）'
  const contact = input.contact || '未填写'
  const notionLine = input.notionUrl
    ? input.notionUrl
    : (input.notionFailed ? 'Notion 同步失败，未能创建页面。' : '未写入 Notion。')

  const text = [
    'chinesenamegenerator.app 收到一条新的访客反馈。',
    '',
    `反馈内容：`,
    textBody,
    '',
    `联系方式：${contact}`,
    `来源页面：${input.sourceUrl}`,
    `Notion：${notionLine}`,
    `截图：${screenshotNote(input)}`,
    input.notionFailed ? '注意：Notion 同步失败，请以本邮件为准并稍后补记。' : '',
  ].filter((line, index, lines) => line !== '' || lines[index - 1] !== '').join('\n')

  const html = `
    <div style="font-family: Georgia, 'Times New Roman', serif; color: #1c1917; line-height: 1.5;">
      <p>chinesenamegenerator.app 收到一条新的访客反馈。</p>
      <p><strong>反馈内容</strong></p>
      <p>${escapeHtml(textBody).replace(/\n/g, '<br>')}</p>
      <p><strong>联系方式：</strong>${escapeHtml(contact)}</p>
      <p><strong>来源页面：</strong><a href="${escapeHtml(input.sourceUrl)}">${escapeHtml(input.sourceUrl)}</a></p>
      <p><strong>Notion：</strong>${
        input.notionUrl
          ? `<a href="${escapeHtml(input.notionUrl)}">${escapeHtml(input.notionUrl)}</a>`
          : escapeHtml(notionLine)
      }</p>
      <p><strong>截图：</strong>${escapeHtml(screenshotNote(input))}</p>
      ${input.notionFailed ? '<p>注意：Notion 同步失败，请以本邮件为准并稍后补记。</p>' : ''}
    </div>
  `.trim()

  return {
    subject: 'Chinese Name Generator 访客反馈',
    text,
    html,
    replyTo: isValidEmail(input.contact) ? input.contact : undefined,
  }
}

export async function sendFeedbackEmail(
  binding: FeedbackEmailBinding,
  input: FeedbackEmailInput,
): Promise<void> {
  const message = buildFeedbackEmail(input)
  const payload: Parameters<FeedbackEmailBinding['send']>[0] = {
    to: input.to,
    from: FEEDBACK_EMAIL_FROM,
    subject: message.subject,
    text: message.text,
    html: message.html,
  }
  if (message.replyTo) payload.replyTo = message.replyTo
  if (input.screenshot) {
    payload.attachments = [{
      content: input.screenshot.bytes,
      filename: input.screenshot.filename,
      type: input.screenshot.type,
      disposition: 'attachment',
    }]
  }
  await binding.send(payload)
}
