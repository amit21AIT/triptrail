import dns from 'dns';
import nodemailer from 'nodemailer';

// Ensure Node globally prefers IPv4 DNS lookups
try {
  if (typeof (dns as any).setDefaultResultOrder === 'function') {
    (dns as any).setDefaultResultOrder('ipv4first');
  }
} catch {
  // Safe on older engines
}

interface SendOtpEmailOptions {
  toEmail: string;
  otpCode: string;
  recipientName?: string;
}

/**
 * Resolves a hostname to its IPv4 address via DNS A-records only.
 * Bypasses IPv6 AAAA records entirely, preventing ENETUNREACH socket errors on dual-stack cloud servers.
 */
async function resolveHostToIpv4(hostname: string): Promise<string> {
  if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return hostname;
  }
  try {
    const addresses = await dns.promises.resolve4(hostname);
    if (addresses && addresses.length > 0) {
      return addresses[0];
    }
  } catch (err: any) {
    console.warn(`[EMAIL DNS] resolve4 for ${hostname} failed (${err.message}). Falling back to hostname.`);
  }
  return hostname;
}

/**
 * Sends email via HTTP REST APIs (Port 443 HTTPS).
 * Cloud hosts (Render, Vercel, Railway, AWS, DigitalOcean) NEVER block HTTPS port 443.
 */
async function sendViaHttpApi(options: {
  toEmail: string;
  fromEmail: string;
  fromName: string;
  subject: string;
  htmlContent: string;
  textContent: string;
  recipientName: string;
}): Promise<{ sent: boolean } | null> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const plunkApiKey = process.env.PLUNK_API_KEY?.trim();
  const mailersendApiKey = process.env.MAILERSEND_API_KEY?.trim();
  const brevoApiKey = (process.env.BREVO_API_KEY || process.env.SENDINBLUE_API_KEY)?.trim();
  const sendgridApiKey = process.env.SENDGRID_API_KEY?.trim();
  const postmarkApiKey = process.env.POSTMARK_API_KEY?.trim();

  // 1. Plunk HTTP API (https://useplunk.com - 3,000 Free emails/month, instant setup)
  if (plunkApiKey) {
    try {
      const res = await fetch('https://api.useplunk.com/v1/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${plunkApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          to: options.toEmail,
          subject: options.subject,
          body: options.htmlContent,
          name: options.fromName
        })
      });

      if (res.ok) {
        console.log(`[EMAIL HTTP] Verification OTP email dispatched via Plunk API (HTTPS) to ${options.toEmail}`);
        return { sent: true };
      }
      const errBody = await res.text();
      console.warn(`[EMAIL HTTP WARNING] Plunk API responded with ${res.status}:`, errBody);
    } catch (e: any) {
      console.warn(`[EMAIL HTTP ERROR] Plunk API request failed:`, e?.message || e);
    }
  }

  // 2. MailerSend HTTP API (https://mailersend.com - 3,000 Free emails/month)
  if (mailersendApiKey) {
    try {
      const senderEmail = (process.env.MAILERSEND_FROM_EMAIL || options.fromEmail.replace(/.*<(.+)>.*/, '$1') || 'info@trial-796z8432v0kg014n.mlsender.net').trim();
      const res = await fetch('https://api.mailersend.com/v1/email', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${mailersendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: { email: senderEmail, name: options.fromName },
          to: [{ email: options.toEmail, name: options.recipientName }],
          subject: options.subject,
          html: options.htmlContent,
          text: options.textContent
        })
      });

      if (res.status >= 200 && res.status < 300) {
        console.log(`[EMAIL HTTP] Verification OTP email dispatched via MailerSend API (HTTPS) to ${options.toEmail}`);
        return { sent: true };
      }
      const errBody = await res.text();
      console.warn(`[EMAIL HTTP WARNING] MailerSend API responded with ${res.status}:`, errBody);
    } catch (e: any) {
      console.warn(`[EMAIL HTTP ERROR] MailerSend API request failed:`, e?.message || e);
    }
  }

  // 3. Resend HTTP API (https://resend.com)
  if (resendApiKey) {
    try {
      const fromFormatted = options.fromEmail.includes('@resend.dev') || options.fromEmail.includes('<')
        ? options.fromEmail
        : `${options.fromName} <onboarding@resend.dev>`;

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: fromFormatted,
          to: [options.toEmail],
          subject: options.subject,
          html: options.htmlContent,
          text: options.textContent
        })
      });

      if (res.ok) {
        console.log(`[EMAIL HTTP] Verification OTP email dispatched via Resend API (HTTPS) to ${options.toEmail}`);
        return { sent: true };
      }

      const errBody = await res.text();
      console.warn(`[EMAIL HTTP WARNING] Resend API error (${res.status}):`, errBody);

      // Handle Resend Sandbox limitation (without custom domain, Resend only allows sending to the account owner's email)
      if (res.status === 403 && errBody.includes('only send testing emails to your own email address')) {
        throw new Error(`Resend Sandbox restriction: Without a custom domain verified at resend.com/domains, Resend only sends emails to your Resend account email. To send to any recipient, add a verified domain to Resend or use Plunk (useplunk.com with PLUNK_API_KEY) or Brevo.`);
      }
    } catch (e: any) {
      if (e?.message?.includes('Resend Sandbox restriction')) {
        throw e;
      }
      console.warn(`[EMAIL HTTP ERROR] Resend API request failed:`, e?.message || e);
    }
  }

  // 4. Brevo (Sendinblue) HTTP API (https://brevo.com - Free 300 emails/day to ANY email with no domain required)
  if (brevoApiKey) {
    try {
      const senderEmail = (process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || options.fromEmail.replace(/.*<(.+)>.*/, '$1') || 'amitc3348@gmail.com').trim();
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: options.fromName, email: senderEmail },
          to: [{ email: options.toEmail, name: options.recipientName }],
          subject: options.subject,
          htmlContent: options.htmlContent,
          textContent: options.textContent
        })
      });

      if (res.ok) {
        console.log(`[EMAIL HTTP] Verification OTP email dispatched via Brevo API (HTTPS) to ${options.toEmail}`);
        return { sent: true };
      }
      const errBody = await res.text();
      console.warn(`[EMAIL HTTP WARNING] Brevo API responded with ${res.status}:`, errBody);
    } catch (e: any) {
      console.warn(`[EMAIL HTTP ERROR] Brevo API request failed:`, e?.message || e);
    }
  }

  // 5. SendGrid HTTP API (https://sendgrid.com)
  if (sendgridApiKey) {
    try {
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sendgridApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: options.toEmail }] }],
          from: { email: options.fromEmail.replace(/.*<(.+)>.*/, '$1') || 'noreply@triptrail.app', name: options.fromName },
          subject: options.subject,
          content: [{ type: 'text/html', value: options.htmlContent }]
        })
      });

      if (res.status >= 200 && res.status < 300) {
        console.log(`[EMAIL HTTP] Verification OTP email dispatched via SendGrid API (HTTPS) to ${options.toEmail}`);
        return { sent: true };
      }
      const errBody = await res.text();
      console.warn(`[EMAIL HTTP WARNING] SendGrid API responded with ${res.status}:`, errBody);
    } catch (e: any) {
      console.warn(`[EMAIL HTTP ERROR] SendGrid API request failed:`, e?.message || e);
    }
  }

  // 4. Postmark HTTP API (https://postmarkapp.com)
  if (postmarkApiKey) {
    try {
      const res = await fetch('https://api.postmarkapp.com/email', {
        method: 'POST',
        headers: {
          'X-Postmark-Server-Token': postmarkApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          From: options.fromEmail,
          To: options.toEmail,
          Subject: options.subject,
          HtmlBody: options.htmlContent,
          TextBody: options.textContent
        })
      });

      if (res.ok) {
        console.log(`[EMAIL HTTP] Verification OTP email dispatched via Postmark API (HTTPS) to ${options.toEmail}`);
        return { sent: true };
      }
      const errBody = await res.text();
      console.warn(`[EMAIL HTTP WARNING] Postmark API responded with ${res.status}:`, errBody);
    } catch (e: any) {
      console.warn(`[EMAIL HTTP ERROR] Postmark API request failed:`, e?.message || e);
    }
  }

  return null;
}

/**
 * Creates and returns a configured Nodemailer transporter for Gmail / custom SMTP.
 * Connects directly to IPv4 address with TLS SNI matching the domain.
 */
async function createSmtpTransporter(overridePort?: number) {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const defaultPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
  const port = overridePort || defaultPort;
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || '').trim();
  const rawPass = process.env.SMTP_PASS || process.env.GMAIL_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  const pass = rawPass ? rawPass.trim().replace(/\s+/g, '') : '';

  if (!user || !pass) {
    return null;
  }

  // Pre-resolve host to IPv4 to prevent IPv6 ENETUNREACH errors
  const ipv4Host = await resolveHostToIpv4(host);

  return nodemailer.createTransport({
    host: ipv4Host,
    port,
    secure: port === 465, // Direct SSL on 465, STARTTLS on 587
    auth: { user, pass },
    connectionTimeout: 3500, // Short timeout to fail fast if cloud host blocks outbound ports
    greetingTimeout: 3500,
    socketTimeout: 5000,
    tls: {
      servername: host, // Essential for TLS certificate verification to match the domain
      rejectUnauthorized: false
    }
  });
}

/**
 * Dispatches verification OTP code to the recipient via HTTP API or SMTP / Gmail.
 */
export async function sendOtpVerificationEmail({
  toEmail,
  otpCode,
  recipientName
}: SendOtpEmailOptions): Promise<{ sent: boolean }> {
  const nameDisplay = recipientName ? recipientName.trim() : 'Explorer';
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || process.env.EMAIL_FROM || '').trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || user || 'noreply@triptrail.app';
  const fromName = 'TripTrail Verification';
  const subject = `Your TripTrail Verification Code: ${otpCode}`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TripTrail Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f8fafc;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #0f172a; padding: 40px 15px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="520" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; overflow: hidden; box-shadow: 0 20px 40px rgba(0,0,0,0.5);">
          <!-- Header Banner -->
          <tr>
            <td style="padding: 32px 32px 20px 32px; text-align: center; background: linear-gradient(135deg, rgba(255,107,74,0.15) 0%, rgba(245,158,11,0.1) 100%); border-bottom: 1px solid rgba(255,255,255,0.08);">
              <div style="display: inline-block; font-size: 28px; margin-bottom: 6px;">🧭</div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: 0.04em;">TripTrail</h1>
              <p style="margin: 4px 0 0; font-size: 13px; color: #ff8c66; font-weight: 600;">The Joyful DIY Trip Studio</p>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 12px; font-size: 18px; color: #ffffff; font-weight: 700;">Verify Your Email Address</h2>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                Hello <strong>${nameDisplay}</strong>,<br>
                Thank you for creating an account with TripTrail. Please use the following 6-digit One-Time Password (OTP) to complete your email verification.
              </p>

              <!-- OTP Code Display Card -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center" style="background: #0f172a; border-radius: 12px; border: 2px dashed #f59e0b; padding: 22px 16px;">
                    <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: #94a3b8; margin-bottom: 8px; font-weight: 700;">YOUR 6-DIGIT VERIFICATION CODE</div>
                    <div style="font-family: 'Courier New', Courier, monospace; font-size: 38px; font-weight: 900; letter-spacing: 10px; color: #f59e0b;">${otpCode}</div>
                  </td>
                </tr>
              </table>

              <p style="margin: 0 0 16px; font-size: 13px; line-height: 1.5; color: #94a3b8;">
                ⏱️ This code will expire in <strong>10 minutes</strong>. If you did not request this verification, please safely ignore this email.
              </p>

              <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid #334155; font-size: 12px; color: #64748b; text-align: center;">
                Never share this code with anyone. TripTrail staff will never ask for your verification code.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  const textContent = `Hello ${nameDisplay},\n\nYour TripTrail verification code is: ${otpCode}\n\nThis code will expire in 10 minutes.\n\nHappy travels!`;

  // --- Step 1: Try HTTP REST API delivery (Resend, Brevo, SendGrid, Postmark) ---
  // Port 443 is NEVER blocked by cloud provider firewalls.
  const httpResult = await sendViaHttpApi({
    toEmail,
    fromEmail,
    fromName,
    subject,
    htmlContent,
    textContent,
    recipientName: nameDisplay
  });

  if (httpResult?.sent) {
    return { sent: true };
  }

  // --- Step 2: Try SMTP Delivery (Gmail / Custom SMTP) ---
  const rawPass = process.env.SMTP_PASS || process.env.GMAIL_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  const pass = rawPass ? rawPass.trim().replace(/\s+/g, '') : '';

  if (user && pass) {
    const sendMailWithTransporter = async (port: number) => {
      const transporter = await createSmtpTransporter(port);
      if (!transporter) {
        throw new Error('SMTP credentials are not configured on the server.');
      }

      const sendPromise = transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: toEmail,
        subject,
        text: textContent,
        html: htmlContent
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`SMTP socket connection timed out on port ${port} (cloud host blocked outbound SMTP port)`));
        }, 4000);
      });

      return Promise.race([sendPromise, timeoutPromise]);
    };

    const initialPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;

    try {
      await sendMailWithTransporter(initialPort);
      console.log(`[EMAIL] Verification OTP email successfully dispatched via SMTP (port ${initialPort}) to ${toEmail}`);
      return { sent: true };
    } catch (firstErr: any) {
      console.warn(`[EMAIL WARNING] SMTP delivery on port ${initialPort} failed (${firstErr?.message}). Retrying on alternate port...`);

      const fallbackPort = initialPort === 465 ? 587 : 465;
      try {
        await sendMailWithTransporter(fallbackPort);
        console.log(`[EMAIL] Verification OTP email successfully dispatched via SMTP (fallback port ${fallbackPort}) to ${toEmail}`);
        return { sent: true };
      } catch (fallbackErr: any) {
        const errMsg = fallbackErr?.message || firstErr?.message || '';
        console.error(`[EMAIL ERROR] All SMTP attempts failed for ${toEmail}:`, errMsg);

        if (fallbackErr?.code === 'EAUTH' || errMsg.includes('535') || errMsg.includes('BadCredentials') || errMsg.includes('Username and Password not accepted')) {
          throw new Error('Gmail SMTP authentication failed: Invalid username or password. Please verify that SMTP_PASS is a 16-character Google App Password (from myaccount.google.com/apppasswords), not your personal account password.');
        }

        if (errMsg.includes('timed out') || errMsg.includes('ETIMEDOUT') || errMsg.includes('ENETUNREACH')) {
          throw new Error('Outbound SMTP ports (465/587) are blocked by Render cloud firewall. Please add a BREVO_API_KEY (free at brevo.com - 300 emails/day to any recipient) or verify a domain on Resend.');
        }

        throw new Error(`SMTP delivery failed: ${errMsg || 'Connection error'}`);
      }
    }
  }

  // --- Step 3: No Email Provider Configured ---
  console.warn(`\n[EMAIL NOTICE] No email provider (HTTP API or SMTP) configured on server.\n[OTP CODE] For ${toEmail}: ${otpCode}\n`);
  
  if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP_FALLBACK === 'true') {
    return { sent: true };
  }

  throw new Error('No email provider configured. Please set BREVO_API_KEY (recommended) or verify a custom domain on Resend in your deployment dashboard.');
}
