import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import { websiteRouter } from './website.js'

export function createApp({ sendEnquiry }) {
  const app = express()
  app.disable('x-powered-by')
  // Set only when the deployment has exactly this many trusted reverse proxies.
  if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS))
  app.use(helmet({ contentSecurityPolicy: false }))
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    res.set('X-Robots-Tag', 'noindex, nofollow')
    res.set('Access-Control-Allow-Origin', '*')
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.set('Access-Control-Allow-Headers', 'Content-Type')
    res.set('Access-Control-Max-Age', '86400')
    // JSON submissions from another origin require a successful preflight.
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    next()
  })
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.post('/api/enquiries', rateLimit({
    windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Too many enquiries. Please wait 15 minutes or call us.' },
  }), express.json({ limit: '8kb' }), async (req, res) => {
    if (!req.is('application/json')) return res.status(415).json({ error: 'Please send a JSON enquiry.' })
    const body = req.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) return res.status(400).json({ error: 'Invalid enquiry.' })
    const record = {}
    for (const [key, limit, required] of [['name', 80, true], ['phone', 15, true], ['area', 500, true], ['subject', 180, true], ['message', 1000, false]]) {
      const value = body[key] ?? ''
      if (typeof value !== 'string' || value.length > limit || (required && !value.trim()) || value.includes(String.fromCharCode(0)) || (!['message', 'area'].includes(key) && /[\r\n]/.test(value))) {
        return res.status(400).json({ error: `Please enter a valid ${key === 'area' ? 'complete address' : key} (maximum ${limit} characters).` })
      }
      record[key] = value.trim()
    }
    record.phone = record.phone.replace(/[\s-]/g, '')
    if (!/^[6-9]\d{9}$/.test(record.phone)) return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' })
    try {
      await sendEnquiry(record)
      res.status(200).json({ message: 'Your enquiry has been sent to New Jaiswal Technology.' })
    } catch (error) {
      console.error('Enquiry email failed:', error.code || 'SMTP_ERROR')
      res.status(502).json({ error: 'We could not send your enquiry. Please try again or call +91 77426 12442.' })
    }
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }))
  app.use(websiteRouter())
  app.use((error, _req, res, _next) => {
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500
    res.status(status).json({ error: status === 413 ? 'Enquiry is too large.' : status === 400 ? 'Invalid JSON enquiry.' : 'Something went wrong. Please try again.' })
  })
  return app
}
