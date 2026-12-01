import dotenv from 'dotenv'
import nodemailer from 'nodemailer'
import { fileURLToPath } from 'node:url'
import { buildEnquiryEmail } from './templates/enquiry-email.js'

dotenv.config({
  path: fileURLToPath(new URL('./.env', import.meta.url)),
  quiet: true,
})

export function createMailer() {
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS?.replace(/\s/g, '')
  if (!user || !pass)
    throw new Error('Set SMTP_USER and SMTP_PASS in the backend .env file.')
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  return {
    verify: () => transporter.verify(),
    async sendEnquiry(record) {
      const result = await transporter.sendMail({
        from: { name: 'New Jaiswal Technology Website', address: user },
        to: process.env.ENQUIRY_TO || user,
        ...buildEnquiryEmail(record),
      })
      if (!result.accepted?.length)
        throw new Error('SMTP recipient was not accepted.')
    },
  }
}
