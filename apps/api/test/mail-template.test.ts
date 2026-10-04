import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { escapeMailHtml, mailSubjects, renderMail } from '../src/mail/template.js'

it.each([
  ['/api/auth/verify-email?token=synthetic&callbackURL=%2Fworkshop', mailSubjects.verification, 'Verify email'],
  ['/api/auth/confirm-email?token=synthetic', mailSubjects.emailChange, 'Confirm email change'],
  ['/api/auth/reset-password/synthetic?callbackURL=%2Freset-password', mailSubjects.passwordReset, 'Reset password'],
])('keeps the original link in both actions and plain text for %s', (path, subject, action) => {
  const url = `https://workshop.example.test${path}`
  const { html, text } = renderMail({ subject, url })
  expect(html).toContain(`>${action}</a>`)
  expect([...html.matchAll(/href="([^"]+)"/g)].map(match => match[1])).toEqual([escapeMailHtml(url), escapeMailHtml(url)])
  expect(text.split('\n\n')[1]).toBe(url)
  expect(text).toBe(`${subject}\n\n${url}\n\nThis link expires within one hour. If you did not request it, ignore this email.`)
  expect(html).toContain('https://workshop.example.test/mail/login-arch-v1.png')
  expect(html).not.toContain('Swaybound')
  // The primary action and all instructions remain actual text with images removed.
  const withoutImages = html.replace(/<img\b[^>]*>/g, '')
  expect(withoutImages).toContain(`>${action}</a>`)
  expect(withoutImages).toContain('Wanderfold')
  expect(withoutImages).toContain('expires within one hour of your request')
})

it('escapes HTML without changing token or callback bytes in plain text', () => {
  const subject = '<img src=x onerror="bad()"> & account'
  const url = 'https://example.test/account?token=a&callbackURL="\'><script>bad()</script>'
  const { html, text } = renderMail({ subject, url })
  expect(html).not.toContain('<script>')
  expect(html).not.toContain('<img src=x')
  expect(html).toContain(escapeMailHtml(subject))
  expect(html).toContain(`href="${escapeMailHtml(url)}"`)
  expect(text.split('\n\n')[1]).toBe(url)
  expect(() => renderMail({ subject: 'Bad', url: 'javascript:alert(1)' })).toThrow()
})

it('uses the Web origin only for preview images, keeping the API action intact', () => {
  const url = 'http://127.0.0.1:3000/api/auth/verify-email?token=synthetic'
  const { html } = renderMail({ subject: mailSubjects.verification, url }, 'http://127.0.0.1:5173')
  expect(html).toContain('src="http://127.0.0.1:5173/mail/login-arch-v1.png"')
  expect(html).toContain(`href="${url}"`)
})

it('ships the unchanged PNG artwork from PR #136 with the Web public assets', () => {
  for (const [name, hash] of [
    ['login-arch', 'de12adc7297aa401ff06122039ac972c8a279b7480dba82d945ba37f42a43e0a'],
    ['traveller-logo', '30c756938cb1a187af5a2f487f3ae371aea640604b1cf232a48c92c9e0b934d4'],
  ]) {
    const bytes = readFileSync(new URL(`../../web/public/mail/${name}-v1.png`, import.meta.url))
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(hash)
  }
})
