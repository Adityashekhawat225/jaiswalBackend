import { createMailer } from './mail.js'
import { createApp } from './app.js'

const mailer = createMailer()
try {
  await mailer.verify()
  console.log('Gmail SMTP connection verified.')
  const port = Number(process.env.PORT || 3009)
  createApp({ sendEnquiry: record => mailer.sendEnquiry(record) }).listen(port, process.env.HOST || '127.0.0.1', () => {
    console.log(`New Jaiswal Technology server ready on port ${port}`)
  })
} catch (error) {
  console.error('Gmail SMTP verification failed:', error.code || 'SMTP_ERROR')
  process.exitCode = 1
}
