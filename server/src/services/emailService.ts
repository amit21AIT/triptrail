import nodemailer from 'nodemailer';

interface SendOtpEmailOptions {
  toEmail: string;
  otpCode: string;
  recipientName?: string;
}

interface MailTransporter {
  sendMail(mailOptions: any): Promise<any>;
}

function getSmtpTransporter(): MailTransporter | null {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || '').trim();
  const rawPass = process.env.SMTP_PASS || process.env.GMAIL_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  // Automatically strip all spaces from Gmail 16-char app passwords (e.g. 'lqiu cgss mmfj gspx' -> 'lqiucgssmmfjgspx')
  const pass = rawPass ? rawPass.trim().replace(/\s+/g, '') : '';
  const service = process.env.SMTP_SERVICE || process.env.EMAIL_SERVICE;

  if (!user || !pass) {
    return null;
  }

  // Direct Gmail Service or Gmail Host (Port 465 SSL or Port 587 TLS)
  if (service?.toLowerCase() === 'gmail' || host === 'smtp.gmail.com' || user.includes('@gmail.com')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass }
    });
  }

  if (service) {
    return nodemailer.createTransport({
      service,
      auth: { user, pass }
    });
  }

  if (host) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  }

  return null;
}

/**
 * Send email using Resend REST API (HTTPS)
 */
async function sendViaResend(to: string, subject: string, html: string, from: string, apiKey: string): Promise<boolean> {
  const cleanFrom = from.includes('@') ? (from.includes('<') ? from : `TripTrail <${from}>`) : 'TripTrail <onboarding@resend.dev>';
  
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: cleanFrom,
      to: [to],
      subject,
      html
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[RESEND ERROR] HTTP ${res.status}:`, errText);
    
    // Parse common Resend limitation when on default onboarding@resend.dev without verified domain
    if (res.status === 403 || errText.includes('only send testing emails to your own email address')) {
      throw new Error(`Resend Free Sandbox Limitation: When using 'onboarding@resend.dev', emails can only be sent to the email address registered on your Resend account. To send to any user, verify your domain in Resend or use a Gmail App Password.`);
    }
    
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }

  console.log(`[EMAIL] Verification OTP dispatched via Resend API to ${to}`);
  return true;
}

/**
 * Send email using Brevo (Sendinblue) REST API (HTTPS)
 */
async function sendViaBrevo(to: string, subject: string, html: string, fromEmail: string, fromName: string, apiKey: string): Promise<boolean> {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey.trim(),
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[BREVO ERROR] HTTP ${res.status}:`, errText);
    throw new Error(`Brevo API delivery failed (${res.status}): ${errText}`);
  }

  console.log(`[EMAIL] Verification OTP dispatched via Brevo API to ${to}`);
  return true;
}

/**
 * Send email using SendGrid REST API (HTTPS)
 */
async function sendViaSendGrid(to: string, subject: string, html: string, fromEmail: string, fromName: string, apiKey: string): Promise<boolean> {
  const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: fromEmail, name: fromName },
      subject,
      content: [{ type: 'text/html', value: html }]
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[SENDGRID ERROR] HTTP ${res.status}:`, errText);
    throw new Error(`SendGrid API delivery failed (${res.status}): ${errText}`);
  }

  console.log(`[EMAIL] Verification OTP dispatched via SendGrid API to ${to}`);
  return true;
}

export async function sendOtpVerificationEmail({
  toEmail,
  otpCode,
  recipientName
}: SendOtpEmailOptions): Promise<{ sent: boolean }> {
  const nameDisplay = recipientName ? recipientName.trim() : 'Explorer';
  const fromEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || process.env.GMAIL_USER || 'onboarding@resend.dev';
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

  let lastError: Error | null = null;

  // 1. Nodemailer SMTP / Gmail App Password (Prioritized for direct, unrestricted delivery)
  const transporter = getSmtpTransporter();
  if (transporter) {
    try {
      const senderEmail = (process.env.SMTP_USER || process.env.GMAIL_USER || fromEmail).trim();
      await transporter.sendMail({
        from: `"${fromName}" <${senderEmail}>`,
        to: toEmail,
        subject,
        text: `Hello ${nameDisplay},\n\nYour TripTrail verification code is: ${otpCode}\n\nThis code will expire in 10 minutes.\n\nHappy travels!`,
        html: htmlContent
      });
      console.log(`[EMAIL] Verification OTP email successfully dispatched via Gmail SMTP to ${toEmail}`);
      return { sent: true };
    } catch (err: any) {
      console.error(`[EMAIL ERROR] SMTP delivery failed to ${toEmail}:`, err?.message || err);
      lastError = new Error(`SMTP delivery failed: ${err?.message || 'Connection error'}`);
    }
  }

  // 2. Resend API
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      await sendViaResend(toEmail, subject, htmlContent, fromEmail, resendKey);
      return { sent: true };
    } catch (err: any) {
      console.error(`[EMAIL DISPATCH] Resend failed:`, err?.message);
      lastError = err;
    }
  }

  // 3. Brevo API
  const brevoKey = process.env.BREVO_API_KEY || process.env.SIB_API_KEY;
  if (brevoKey) {
    try {
      await sendViaBrevo(toEmail, subject, htmlContent, fromEmail, fromName, brevoKey);
      return { sent: true };
    } catch (err: any) {
      console.error(`[EMAIL DISPATCH] Brevo failed:`, err?.message);
      lastError = err;
    }
  }

  // 4. SendGrid API
  const sendgridKey = process.env.SENDGRID_API_KEY;
  if (sendgridKey) {
    try {
      await sendViaSendGrid(toEmail, subject, htmlContent, fromEmail, fromName, sendgridKey);
      return { sent: true };
    } catch (err: any) {
      console.error(`[EMAIL DISPATCH] SendGrid failed:`, err?.message);
      lastError = err;
    }
  }

  // If we have an explicit error from provider
  if (lastError) {
    console.error(`[EMAIL FAILURE] All email providers failed for ${toEmail}: ${lastError.message}`);
    throw lastError;
  }

  console.error(`\n[CRITICAL EMAIL CONFIGURATION NOTICE]`);
  console.error(`No email service is configured on this server instance.`);
  console.error(`[SERVER LOG OTP for ${toEmail}]: >>> ${otpCode} <<<\n`);

  throw new Error('Unable to send verification email. Please check your email configuration.');
}
