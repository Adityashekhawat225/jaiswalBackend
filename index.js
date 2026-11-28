import { createMailer } from './mail.js'
import { createApp } from './app.js'

const mailer = createMailer()
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,https://dhanlaxmiro.services').split(',').map(value => value.trim()).filter(Boolean)
try {
  await mailer.verify()
  console.log('Gmail SMTP connection verified.')
  const port = Number(process.env.PORT || 3001)
  createApp({ sendEnquiry: record => mailer.sendEnquiry(record), allowedOrigins }).listen(port, process.env.HOST || '127.0.0.1', () => {
    console.log(`Dhanlaxmi RO server ready on port ${port}`)
  })
} catch (error) {
  console.error('Gmail SMTP verification failed:', error.code || 'SMTP_ERROR')
  process.exitCode = 1
}
