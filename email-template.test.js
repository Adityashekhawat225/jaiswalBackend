import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildEnquiryEmail } from './templates/enquiry-email.js'

test('customer input cannot inject HTML or action URLs into notification', () => {
  const email = buildEnquiryEmail(
    {
      name: '<img src=x onerror=alert(1)>',
      phone: '9876543210',
      area: '<script>alert(1)</script>',
      subject: 'Service & filter replacement',
      message: 'First line\n<a href="https://evil.example">Click</a>',
    },
    { reference: 'DL-TEST', receivedAt: new Date('2026-11-27T06:00:00Z') },
  )
  assert.doesNotMatch(email.html, /<script|<img|href="https:\/\/evil/)
  assert.match(email.html, /&lt;script&gt;/)
  assert.match(email.html, /Service &amp; filter replacement/)
  assert.match(email.html, /First line<br>&lt;a/)
  assert.match(email.html, /href="tel:\+919876543210"/)
  assert.match(email.html, /https:\/\/wa.me\/919876543210\?text=/)
  assert.match(email.text, /DL-TEST/)
  assert.match(email.text, /11:30 am IST/i)
  assert.match(email.text, /not a confirmed appointment/)
  assert.match(email.text, /<script>alert\(1\)<\/script>/)
})
