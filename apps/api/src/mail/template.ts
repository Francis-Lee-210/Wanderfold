import type { CapturedMail } from './capture.js'

export const mailSubjects = {
  verification: 'Verify your Wanderfold email',
  emailChange: 'Confirm your Wanderfold email change',
  passwordReset: 'Reset your Wanderfold password',
} as const

const copy = {
  verification: {
    eyebrow: 'A little step before your next chapter',
    heading: 'Your story starts here.',
    body: 'Verify your email to open your Wanderfold account and start creating a world of your own.',
    action: 'Verify email', fallback: 'Open verification link',
  },
  emailChange: {
    eyebrow: 'A new address. The same story.',
    heading: 'Confirm your new email.',
    body: 'Confirm this address to update the email on your Wanderfold account. Your stages will stay with you.',
    action: 'Confirm email change', fallback: 'Open confirmation link',
  },
  passwordReset: {
    eyebrow: 'Find your way back',
    heading: 'A fresh start awaits.',
    body: 'Choose a new password for your Wanderfold account, then return to the worlds you are creating.',
    action: 'Reset password', fallback: 'Open password reset link',
  },
}

export const escapeMailHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)

/** Shared by production delivery and the local inbox preview. No remote fetches. */
export function renderMail(message: Pick<CapturedMail, 'subject' | 'url'>, assetOrigin = new URL(message.url).origin) {
  const url = new URL(message.url)
  const assets = new URL(assetOrigin)
  if (![url, assets].every(value => ['http:', 'https:'].includes(value.protocol) && !value.username && !value.password)) throw new Error('Invalid email URL')
  const content = url.pathname === '/api/auth/verify-email' ? copy.verification
    : url.pathname === '/api/auth/confirm-email' ? copy.emailChange
      : url.pathname.startsWith('/api/auth/reset-password/') ? copy.passwordReset
        : { eyebrow: 'Unfold your world', heading: message.subject, body: 'Follow this link to continue with your Wanderfold account.', action: 'Continue', fallback: 'Open account link' }
  const link = escapeMailHtml(message.url)
  const image = (name: string) => escapeMailHtml(new URL(`/mail/${name}-v1.png`, assets.origin).href)
  // Keep the URL in the second paragraph: existing encrypted outbox jobs and
  // their pre-send validity checks use this plain-text layout. HTML is additive.
  const text = `${message.subject}\n\n${message.url}\n\nThis link expires within one hour. If you did not request it, ignore this email.`
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${escapeMailHtml(message.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f0e6d2;color:#223c42;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeMailHtml(content.body)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f0e6d2" style="background-color:#f0e6d2;">
    <tr><td align="center" style="padding:32px 16px;">
      <!--[if mso]><table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;">
        <tr><td align="center" style="padding:0 0 26px;">
          <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
            <td width="49" style="padding-right:11px;"><img src="${image('traveller-logo')}" width="49" height="49" alt="" style="display:block;border:0;"></td>
            <td><p style="margin:0;color:#223c42;font:29px/32px Georgia,'Times New Roman',serif;letter-spacing:-0.8px;">Wanderfold</p><p style="margin:3px 0 0;color:#526864;font:10px/16px Arial,Helvetica,sans-serif;letter-spacing:1.55px;">UNFOLD YOUR WORLD</p></td>
          </tr></table>
        </td></tr>
        <tr><td bgcolor="#fff9ed" style="background-color:#fff9ed;border:1px solid #d4ccb9;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr><td align="center" bgcolor="#dad6bd" style="padding:20px;background-color:#dad6bd;"><img src="${image('login-arch')}" width="252" height="216" alt="" style="display:block;width:100%;max-width:252px;height:auto;border:0;"></td></tr>
            <tr><td align="center" style="padding:32px 24px 30px;">
              <p style="margin:0 0 14px;color:#526864;font:11px/18px Arial,Helvetica,sans-serif;letter-spacing:1.5px;text-transform:uppercase;">${escapeMailHtml(content.eyebrow)}</p>
              <h1 style="margin:0 0 18px;color:#223c42;font:normal 34px/40px Georgia,'Times New Roman',serif;letter-spacing:-0.8px;">${escapeMailHtml(content.heading)}</h1>
              <p style="margin:0 0 26px;color:#223c42;font:16px/26px Arial,Helvetica,sans-serif;">${escapeMailHtml(content.body)}</p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;"><tr><td align="center" bgcolor="#223c42" style="background-color:#223c42;border:1px solid #223c42;border-radius:3px;mso-padding-alt:15px 32px;">
                <a href="${link}" style="display:inline-block;padding:15px 32px;border-radius:3px;color:#fff9ed;font:bold 16px/22px Arial,Helvetica,sans-serif;text-decoration:none;mso-padding-alt:0;">${escapeMailHtml(content.action)}</a>
              </td></tr></table>
              <p style="margin:22px 0 0;color:#526864;font:13px/21px Arial,Helvetica,sans-serif;">This link expires within one hour of your request.</p>
              <p style="margin:8px 0 0;color:#526864;font:13px/21px Arial,Helvetica,sans-serif;">Button not working? <a href="${link}" style="color:#223c42;text-decoration:underline;">${escapeMailHtml(content.fallback)}</a></p>
            </td></tr>
            <tr><td align="center" style="padding:20px 24px;border-top:1px solid #d4ccb9;"><p style="margin:0;color:#526864;font:13px/21px Arial,Helvetica,sans-serif;">If you did not request this email, you can safely ignore it.</p></td></tr>
          </table>
        </td></tr>
        <tr><td align="center" style="padding:24px 12px 0;"><p style="margin:0;color:#526864;font:italic 17px/25px Georgia,'Times New Roman',serif;">Wander further. Unfold your world.</p><p style="margin:8px 0 0;color:#526864;font:10px/18px Arial,Helvetica,sans-serif;letter-spacing:1.5px;">PLAY ON MOBILE &nbsp;&middot;&nbsp; CREATE ON THE WEB</p></td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`
  return { html, text }
}
