import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from './app.js'
import { servicePlans, serviceEnquirySubject } from '../frontend/src/data/servicePlans.js'
import { buildEnquiryEmail } from './templates/enquiry-email.js'

const valid = { name: 'Test Customer', phone: '9876543210', area: 'Jaipur', subject: 'RO service', message: 'Filter replacement' }

async function withServer(sendEnquiry, run) {
  const server = createApp({ sendEnquiry }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  try {
    const url = `http://127.0.0.1:${server.address().port}/api/enquiries`
    await run((body, options = {}) => fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
      body: JSON.stringify(body), ...options,
    }))
  } finally { await new Promise(resolve => server.close(resolve)) }
}

test('valid enquiry goes to mailer with normalized mobile', async () => {
  const records = []
  await withServer(async record => records.push(record), async post => {
    const response = await post({ ...valid, phone: '98765 43210', to: 'untrusted@example.com' })
    assert.equal(response.status, 200)
    assert.deepEqual(records, [valid])
  })
})

test('all five service bookings carry selected service, price and customer details into email', async () => {
  const emails = []
  await withServer(async record => emails.push(buildEnquiryEmail(record)), async post => {
    for (const plan of servicePlans) {
      const subject = serviceEnquirySubject(plan)
      const response = await post({ ...valid, subject, area: '42 Test Street, Jaipur 302012' })
      assert.equal(response.status, 200)
      const email = emails.at(-1)
      assert.ok(email.subject.includes(subject))
      for (const detail of [plan.title, plan.price, valid.name, valid.phone, '42 Test Street, Jaipur 302012']) {
        assert.ok(email.text.includes(detail), detail)
        assert.ok(email.html.includes(detail), detail)
      }
    }
    assert.equal(emails.length, 5)
  })
})

test('invalid input does not send email', async () => {
  await withServer(async () => assert.fail('Must not send'), async post => {
    for (const invalid of [{ ...valid, phone: '123' }, { ...valid, name: ' ' }, { ...valid, subject: 'RO\r\nBcc: spam' }, { ...valid, message: 'x'.repeat(1001) }]) {
      assert.equal((await post(invalid)).status, 400)
    }
  })
})

test('all origins can submit enquiries and JSON preflights do not send email', async () => {
  let sent = 0
  await withServer(async () => { sent++ }, async post => {
    for (const origin of ['http://localhost:5173', 'https://dhanlaxmiro.services', 'https://another-site.example']) {
      const preflight = await post(null, { method: 'OPTIONS', body: undefined, headers: {
        Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type',
      } })
      assert.equal(preflight.status, 204)
      assert.equal(preflight.headers.get('access-control-allow-origin'), '*')
      assert.match(preflight.headers.get('access-control-allow-methods'), /POST/)
      assert.match(preflight.headers.get('access-control-allow-headers'), /Content-Type/i)
      const response = await post(valid, { headers: { 'Content-Type': 'application/json', Origin: origin } })
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('access-control-allow-origin'), '*')
    }
    assert.equal(sent, 3)
  })
})

test('SMTP failure returns an error without exposing credentials', async () => {
  await withServer(async () => { throw Object.assign(new Error('private credentials'), { code: 'EAUTH' }) }, async post => {
    const response = await post(valid)
    assert.equal(response.status, 502)
    assert.equal(response.headers.get('access-control-allow-origin'), '*')
    assert.doesNotMatch(await response.text(), /private credentials/)
  })
})

test('malformed and oversized JSON are handled', async () => {
  await withServer(async () => assert.fail('Must not send'), async post => {
    assert.equal((await post(null, { body: '{' })).status, 400)
    assert.equal((await post({ ...valid, message: 'x'.repeat(9000) })).status, 413)
  })
})

test('sixth request is rate limited', async () => {
  let sent = 0
  await withServer(async () => { sent++ }, async post => {
    for (let i = 0; i < 5; i++) assert.equal((await post(valid)).status, 200)
    assert.equal((await post(valid)).status, 429)
    assert.equal(sent, 5)
  })
})
