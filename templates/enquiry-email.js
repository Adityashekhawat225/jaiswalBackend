import { randomUUID } from 'node:crypto'

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  )

export function buildEnquiryEmail(
  record,
  {
    reference = `DL-${randomUUID().slice(0, 8).toUpperCase()}`,
    receivedAt = new Date(),
  } = {},
) {
  const received =
    new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(receivedAt) + ' IST'
  const name = escapeHtml(record.name)
  const subject = escapeHtml(record.subject)
  const area = escapeHtml(record.area).replace(/\r\n|\r|\n/g, '<br>')
  const phone = escapeHtml(record.phone)
  const message = escapeHtml(
    record.message || 'No additional details provided.',
  ).replace(/\r\n|\r|\n/g, '<br>')
  const safeReference = escapeHtml(reference)
  const mobile = record.phone.replace(/\D/g, '')
  const phoneLink = /^[6-9]\d{9}$/.test(mobile) ? `+91${mobile}` : ''
  const whatsappLink = `https://wa.me/${phoneLink.replace('+', '')}?text=${encodeURIComponent(`Hello ${record.name}, this is New Jaiswal Technology. We received your enquiry about ${record.subject}.`)}`

  return {
    subject: `New enquiry | ${record.subject} | ${reference}`,
    text: [
      'DHANLAXMI RO | NEW WEBSITE ENQUIRY',
      '',
      `Reference: ${reference}`,
      `Received: ${received}`,
      '',
      `Requirement: ${record.subject}`,
      `Name: ${record.name}`,
      `Mobile: ${record.phone}`,
      `Complete address: ${record.area}`,
      '',
      'CUSTOMER NOTES',
      record.message || 'No additional details provided.',
      '',
      `Call customer: tel:${phoneLink}`,
      '',
      'Next step: Contact the customer to confirm their requirement, service availability and charges.',
      'This is a service request, not a confirmed appointment.',
      'Sent from the New Jaiswal Technology website. Please contact the customer directly; replying to this notification goes to the business inbox.',
    ].join('\n'),
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>New enquiry · New Jaiswal Technology</title>
  <style>
    body, table, td, a { -webkit-text-size-adjust:100%; }
    table { border-collapse:collapse; }
    a { text-decoration:none; }
    @media only screen and (max-width:600px) {
      .outer-pad { padding:16px 8px !important; }
      .panel-pad { padding-left:24px !important; padding-right:24px !important; }
      .hero-title { font-size:34px !important; line-height:39px !important; }
      .detail-label { width:100px !important; }
      .action { display:block !important; text-align:center !important; margin:0 0 12px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#edf3f4;color:#122b3a;font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">New enquiry from ${name} · ${subject} · ${safeReference}</div>
  <table role="presentation" width="100%" bgcolor="#edf3f4"><tr><td class="outer-pad" align="center" style="padding:40px 16px;">
    <!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
    <table role="presentation" width="100%" style="max-width:600px;background-color:#ffffff;border:1px solid #dce6e8;border-radius:20px;overflow:hidden;">
      <tr><td style="height:5px;background-color:#38c6ba;font-size:1px;line-height:5px;">&nbsp;</td></tr>
      <tr><td class="panel-pad" bgcolor="#102d3b" style="padding:32px 40px 28px;">
        <table role="presentation" width="100%"><tr>
          <td style="font-size:19px;letter-spacing:2px;font-weight:bold;color:#ffffff;">DHANLAXMI <span style="color:#77dfd1;">RO</span></td>
          <td align="right" style="font-size:10px;letter-spacing:1.5px;color:#a8c5cd;">JAIPUR, INDIA</td>
        </tr></table>
        <p style="margin:32px 0 14px;font-size:10px;line-height:16px;font-weight:bold;letter-spacing:2.5px;color:#77dfd1;">NEW WEBSITE ENQUIRY</p>
        <h1 class="hero-title" style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:43px;line-height:48px;font-weight:normal;letter-spacing:-1px;color:#ffffff;">A new request.<br><span style="color:#94e4d9;">A fresh start.</span></h1>
        <p style="margin:18px 0 0;font-size:14px;line-height:23px;color:#c0d1d6;">Someone is ready for better water.<br>Here are the details to take the next step.</p>
      </td></tr>
      <tr><td class="panel-pad" bgcolor="#eaf6f3" style="padding:15px 40px;border-bottom:1px solid #d8ebe6;">
        <table role="presentation" width="100%"><tr>
          <td style="font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:19px;color:#276154;font-weight:bold;letter-spacing:1px;">${safeReference}</td>
          <td align="right" style="font-size:11px;line-height:19px;color:#426a62;">${escapeHtml(received)}</td>
        </tr></table>
      </td></tr>
      <tr><td class="panel-pad" style="padding:30px 40px 0;">
        <p style="margin:0 0 9px;font-size:10px;font-weight:bold;letter-spacing:2px;color:#71858e;">REQUESTED SERVICE / REQUIREMENT</p>
        <h2 style="margin:0 0 25px;font-size:23px;line-height:31px;letter-spacing:-0.5px;color:#102d3b;overflow-wrap:anywhere;">${subject}</h2>
        <table role="presentation" width="100%" style="font-size:14px;line-height:22px;table-layout:fixed;">
          <tr><td class="detail-label" width="125" valign="top" style="padding:14px 12px 14px 0;border-top:1px solid #e6ecee;color:#71858e;">Customer</td><td valign="top" style="padding:14px 0;border-top:1px solid #e6ecee;font-weight:bold;overflow-wrap:anywhere;">${name}</td></tr>
          <tr><td class="detail-label" width="125" valign="top" style="padding:14px 12px 14px 0;border-top:1px solid #e6ecee;color:#71858e;">Mobile number</td><td style="padding:14px 0;border-top:1px solid #e6ecee;"><a href="tel:${phoneLink}" style="color:#126f66;font-weight:bold;">${phone}</a></td></tr>
          <tr><td class="detail-label" width="125" valign="top" style="padding:14px 12px 14px 0;border-top:1px solid #e6ecee;border-bottom:1px solid #e6ecee;color:#71858e;">Complete address</td><td valign="top" style="padding:14px 0;border-top:1px solid #e6ecee;border-bottom:1px solid #e6ecee;overflow-wrap:anywhere;">${area}</td></tr>
        </table>
      </td></tr>
      <tr><td class="panel-pad" style="padding:24px 40px;">
        <table role="presentation" width="100%" bgcolor="#f5f7f8" style="border-radius:10px;table-layout:fixed;"><tr><td style="padding:21px 24px;border-left:3px solid #77cabe;">
          <p style="margin:0 0 10px;font-size:10px;letter-spacing:2px;font-weight:bold;color:#71858e;">IN THE CUSTOMER’S WORDS</p>
          <p style="margin:0;font-size:14px;line-height:24px;color:#334f5d;overflow-wrap:anywhere;">${message}</p>
        </td></tr></table>
      </td></tr>
      <tr><td class="panel-pad" style="padding:0 40px 30px;">
        <p style="margin:0 0 17px;font-size:14px;font-weight:bold;line-height:22px;">Make the next conversation count.</p>
        <table role="presentation" width="100%"><tr><td>
          <a class="action" href="tel:${phoneLink}" style="display:inline-block;background-color:#102d3b;border:1px solid #102d3b;border-radius:7px;color:#ffffff;font-size:13px;font-weight:bold;line-height:20px;padding:14px 23px;margin-right:8px;mso-padding-alt:14px 23px;">Call customer &#8599;</a>
          <a class="action" href="${escapeHtml(whatsappLink)}" style="display:inline-block;background-color:#ffffff;border:1px solid #c9ded9;border-radius:7px;color:#126f66;font-size:13px;font-weight:bold;line-height:20px;padding:14px 23px;mso-padding-alt:14px 23px;">WhatsApp customer &#8599;</a>
        </td></tr></table>
        <p style="margin:17px 0 0;font-size:12px;line-height:20px;color:#71858e;">Confirm the requirement, availability and charges with the customer before arranging a visit. This request is not a confirmed appointment.</p>
      </td></tr>
      <tr><td class="panel-pad" bgcolor="#f8faf9" style="padding:23px 40px;border-top:1px solid #e6ecee;">
        <p style="margin:0 0 5px;font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#102d3b;">Every drop, a fresh start.</p>
        <p style="margin:0;font-size:11px;line-height:19px;color:#71858e;">New Jaiswal Technology · Sales, service &amp; repair · Jaipur</p>
      </td></tr>
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
    <table role="presentation" width="100%" style="max-width:600px;"><tr><td align="center" style="padding:20px 22px 0;font-size:10px;line-height:18px;color:#7a8d96;">Sent from your New Jaiswal Technology website.<br>Contact the customer directly. Replies to this notification go to the business inbox.</td></tr></table>
  </td></tr></table>
</body>
</html>`,
  }
}
