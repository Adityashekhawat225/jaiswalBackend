import { createMailer } from './mail.js'

try {
  await createMailer().verify()
  console.log('Gmail SMTP authentication verified. No email was sent.')
} catch (error) {
  console.error('Gmail SMTP verification failed:', error.code || 'SMTP_ERROR')
  process.exitCode = 1
}
