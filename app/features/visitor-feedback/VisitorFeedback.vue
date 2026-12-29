<script setup lang="ts">
import {
  FEEDBACK_CONTACT_MAX,
  FEEDBACK_HONEYPOT_FIELD,
  FEEDBACK_SCREENSHOT_ACCEPT,
  FEEDBACK_SCREENSHOT_MAX_BYTES,
  FEEDBACK_TEXT_MAX,
} from '../../../shared/feedback/limits'
import {
  declaredScreenshotType,
  validateFeedbackFields,
  validateScreenshotMeta,
} from '../../../shared/feedback/validate'

const route = useRoute()
const open = ref(false)
const text = ref('')
const contact = ref('')
const honeypot = ref('')
const file = ref<File | null>(null)
const fileName = ref('')
const error = ref('')
const success = ref(false)
const sending = ref(false)
const dialog = ref<HTMLDialogElement | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function resetForm(): void {
  text.value = ''
  contact.value = ''
  honeypot.value = ''
  file.value = null
  fileName.value = ''
  error.value = ''
  success.value = false
  sending.value = false
  if (fileInput.value) fileInput.value.value = ''
}

function openForm(): void {
  resetForm()
  open.value = true
  nextTick(() => dialog.value?.showModal())
}

function closeForm(): void {
  dialog.value?.close()
  open.value = false
}

function onFileChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const next = input.files?.[0] ?? null
  error.value = ''
  if (!next) {
    file.value = null
    fileName.value = ''
    return
  }
  const metaIssue = validateScreenshotMeta(next.size, next.type)
  if (metaIssue || !declaredScreenshotType(next.type)) {
    file.value = null
    fileName.value = ''
    input.value = ''
    error.value = metaIssue?.message || 'Use a PNG, JPEG, or WebP screenshot.'
    return
  }
  file.value = next
  fileName.value = next.name
}

async function submit(): Promise<void> {
  error.value = ''
  const issue = validateFeedbackFields(
    { text: text.value.trim(), contact: contact.value.trim() },
    Boolean(file.value),
  )
  if (issue) {
    error.value = issue.message
    return
  }
  if (text.value.trim().length > FEEDBACK_TEXT_MAX) {
    error.value = `Feedback must be ${FEEDBACK_TEXT_MAX} characters or fewer.`
    return
  }
  if (contact.value.trim().length > FEEDBACK_CONTACT_MAX) {
    error.value = `Contact info must be ${FEEDBACK_CONTACT_MAX} characters or fewer.`
    return
  }
  if (file.value && file.value.size > FEEDBACK_SCREENSHOT_MAX_BYTES) {
    error.value = 'Screenshots must be 5 MB or smaller.'
    return
  }

  sending.value = true
  try {
    const body = new FormData()
    body.set('text', text.value)
    body.set('contact', contact.value)
    body.set('pagePath', route.path)
    body.set(FEEDBACK_HONEYPOT_FIELD, honeypot.value)
    if (file.value) body.set('screenshot', file.value)

    const response = await fetch('/api/feedback', { method: 'POST', body })
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { statusMessage?: string, message?: string } | null
      error.value = payload?.statusMessage || payload?.message || 'Feedback could not be sent. Please try again.'
      return
    }
    success.value = true
  } catch {
    error.value = 'Feedback could not be sent. Please try again.'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="feedback-root">
    <button type="button" class="feedback-launch" @click="openForm">
      Send feedback
    </button>

    <dialog
      v-if="open"
      ref="dialog"
      class="feedback-dialog"
      aria-labelledby="feedback-title"
      @close="open = false"
    >
      <form class="feedback-form" @submit.prevent="submit">
        <header>
          <h2 id="feedback-title">Send feedback</h2>
          <button type="button" class="close" aria-label="Close feedback form" @click="closeForm">
            Close
          </button>
        </header>

        <p v-if="success" class="success" role="status">
          Thank you. Your feedback was sent.
        </p>

        <template v-else>
          <div class="layout">
            <div class="fields">
              <label>
                <span>Feedback <em>optional</em></span>
                <textarea
                  v-model="text"
                  name="text"
                  rows="5"
                  :maxlength="FEEDBACK_TEXT_MAX"
                  placeholder="What should we improve?"
                />
              </label>

              <label>
                <span>Screenshot <em>optional</em></span>
                <input
                  ref="fileInput"
                  type="file"
                  name="screenshot"
                  :accept="FEEDBACK_SCREENSHOT_ACCEPT"
                  @change="onFileChange"
                >
                <small>PNG, JPEG, or WebP. One image, up to 5 MB.</small>
                <small v-if="fileName">Selected: {{ fileName }}</small>
              </label>

              <label>
                <span>Contact <em>optional</em></span>
                <input
                  v-model="contact"
                  type="text"
                  name="contact"
                  :maxlength="FEEDBACK_CONTACT_MAX"
                  autocomplete="email"
                  placeholder="Email or another handle"
                >
              </label>

              <div class="honeypot" aria-hidden="true">
                <input
                  v-model="honeypot"
                  type="text"
                  :name="FEEDBACK_HONEYPOT_FIELD"
                  tabindex="-1"
                  autocomplete="off"
                >
              </div>

              <p class="hint">Add feedback text or a screenshot. Contact info alone is not enough.</p>
              <p v-if="error" class="error" role="alert">{{ error }}</p>
            </div>

            <aside class="notice">
              <h3>How this is used</h3>
              <p>
                Feedback, an optional screenshot, and the current page are used to improve this site.
                Contact info is used only to reply to this feedback.
              </p>
              <p>
                Submissions are stored in Notion, a third-party tool, and emailed to the site owner.
              </p>
            </aside>

            <button type="submit" class="submit" :disabled="sending">
              {{ sending ? 'Sending…' : 'Send' }}
            </button>
          </div>
        </template>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
.feedback-launch {
  border: 0;
  background: none;
  padding: 0;
  color: #1c1917;
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.feedback-dialog {
  width: min(100% - 1.5rem, 40rem);
  border: 1px solid #e7e5e4;
  border-radius: 1rem;
  padding: 0;
  background: #fff;
  color: #1c1917;
  box-shadow: 0 18px 40px rgba(28, 25, 23, 0.16);
}

.feedback-dialog::backdrop {
  background: rgba(28, 25, 23, 0.38);
}

.feedback-form {
  padding: 1.1rem 1.1rem 1.2rem;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
}

h2, h3 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-weight: 600;
}

h2 { font-size: 1.35rem; }
h3 { font-size: 1.02rem; }

.close, .submit {
  font: inherit;
  cursor: pointer;
}

.close {
  border: 1px solid #d6d3d1;
  background: #fff;
  border-radius: 999px;
  padding: 0.3rem 0.7rem;
}

.layout {
  display: grid;
  gap: 1rem;
  margin-top: 0.95rem;
}

.fields {
  display: grid;
  gap: 0.8rem;
}

label {
  display: grid;
  gap: 0.3rem;
  font-size: 0.92rem;
  font-weight: 600;
}

em {
  font-style: normal;
  font-weight: 500;
  color: #78716c;
}

textarea, input[type="text"], input[type="file"], .honeypot input {
  font: inherit;
  font-weight: 400;
  width: 100%;
  border: 1px solid #d6d3d1;
  border-radius: 0.65rem;
  padding: 0.65rem 0.75rem;
  background: #fff;
}

small, .hint, .notice p, .success {
  color: #57534e;
  font-weight: 400;
}

.notice {
  background: #f6f3ee;
  border-radius: 0.8rem;
  padding: 0.85rem 0.9rem;
}

.notice p { margin: 0.45rem 0 0; font-size: 0.9rem; }

.submit {
  justify-self: start;
  min-height: 2.7rem;
  padding: 0.55rem 1rem;
  border: 0;
  border-radius: 0.7rem;
  background: #1c1917;
  color: #fafaf9;
  font-weight: 650;
  grid-column: 1;
}

.submit:disabled { opacity: 0.65; cursor: wait; }

.error { margin: 0; color: #9f1239; }

.honeypot {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

@media (min-width: 42rem) {
  .layout {
    grid-template-columns: 1.3fr 0.9fr;
    align-items: start;
  }

  .fields { grid-column: 1; grid-row: 1; }
  .notice { grid-column: 2; grid-row: 1 / span 2; }
  .submit { grid-column: 1; grid-row: 2; }
}
</style>
