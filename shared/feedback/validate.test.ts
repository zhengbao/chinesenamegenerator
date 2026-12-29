import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildFeedbackSourceUrl,
  detectScreenshotType,
  sanitizeFeedbackPath,
  validateFeedbackFields,
  validateScreenshotMeta,
} from './validate.ts'

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')

describe('validateFeedbackFields', () => {
  it('rejects an empty form and contact-only submissions', () => {
    assert.equal(validateFeedbackFields({ text: '', contact: '' }, false)?.field, 'form')
    assert.equal(validateFeedbackFields({ text: '', contact: 'me@example.com' }, false)?.field, 'form')
  })

  it('accepts text or a screenshot', () => {
    assert.equal(validateFeedbackFields({ text: 'The generator is helpful.', contact: '' }, false), null)
    assert.equal(validateFeedbackFields({ text: '', contact: '' }, true), null)
  })

  it('caps text and contact length', () => {
    assert.equal(validateFeedbackFields({ text: 'a'.repeat(2001), contact: '' }, false)?.field, 'text')
    assert.equal(validateFeedbackFields({ text: 'ok', contact: 'b'.repeat(201) }, false)?.field, 'contact')
  })
})

describe('screenshot validation', () => {
  it('accepts PNG, JPEG, and WebP magic bytes and rejects SVG', () => {
    assert.equal(detectScreenshotType(PNG), 'image/png')
    assert.equal(detectScreenshotType(JPEG), 'image/jpeg')
    assert.equal(detectScreenshotType(WEBP), 'image/webp')
    assert.equal(detectScreenshotType(SVG), null)
  })

  it('rejects empty, oversized, and disallowed declared types', () => {
    assert.equal(validateScreenshotMeta(0, 'image/png')?.field, 'screenshot')
    assert.equal(validateScreenshotMeta(5 * 1024 * 1024 + 1, 'image/png')?.field, 'screenshot')
    assert.equal(validateScreenshotMeta(1200, 'image/svg+xml')?.field, 'screenshot')
    assert.equal(validateScreenshotMeta(1200, 'image/png'), null)
  })
})

describe('source page sanitizing', () => {
  it('keeps known paths and drops query strings', () => {
    assert.equal(sanitizeFeedbackPath('/surnames/wang?email=secret'), '/surnames/wang')
    assert.equal(buildFeedbackSourceUrl('https://chinesenamegenerator.app', '/?surname=王'), 'https://chinesenamegenerator.app/')
  })

  it('rejects unexpected paths', () => {
    assert.equal(sanitizeFeedbackPath('https://evil.example/'), '/')
    assert.equal(sanitizeFeedbackPath('/admin'), '/')
  })
})
