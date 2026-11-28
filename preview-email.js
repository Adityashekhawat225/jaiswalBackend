import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { buildEnquiryEmail } from './templates/enquiry-email.js'

const directory = new URL('./.qa/', import.meta.url)
const preview = new URL('email-preview.html', directory)
const email = buildEnquiryEmail(
  {
    name: 'Sample Customer',
    phone: '9876543210',
    area: 'House 12, Gautam Nagar-8, Near Govind College, Khora Bisal, Jaipur',
    subject: 'RO service enquiry',
    message:
      'My water purifier has reduced water flow.\nPlease contact me to discuss a service visit and filter replacement.',
  },
  { reference: 'DL-PREVIEW' },
)
await mkdir(directory, { recursive: true })
await writeFile(preview, email.html)
console.log(
  `Email preview saved: ${fileURLToPath(preview)}\nNo email was sent.`,
)
