import nodemailer from 'nodemailer';

interface SendOtpEmailOptions {
  toEmail: string;
  otpCode: string;
  recipientName?: string;
}

/**
 * Dispatches verification OTP code to the recipient via configured email provider:
 * 1. Plunk REST API (PLUNK_API_KEY)
 * 2. Resend REST API (RESEND_API_KEY)
 * 3. Brevo REST API (BREVO_API_KEY)
 * 4. SMTP via Nodemailer (SMTP_HOST + SMTP_USER + SMTP_PASS)
 */
export async function sendOtpVerificationEmail({
  toEmail,
  otpCode,
  recipientName
}: SendOtpEmailOptions): Promise<{ sent: boolean }> {
  const nameDisplay = recipientName ? recipientName.trim() : 'Explorer';
  const plunkApiKey = (process.env.PLUNK_API_KEY || '').trim();
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);

  const rawFrom = (process.env.EMAIL_FROM || process.env.PLUNK_FROM_EMAIL || smtpUser || '').trim();
  const fromEmail = rawFrom.includes('<') ? rawFrom.replace(/.*<(.+)>.*/, '$1').trim() : (rawFrom || 'noreply@triptrail.app');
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
          <tr>
            <td style="padding: 32px 32px 20px 32px; text-align: center; background: linear-gradient(135deg, rgba(255,107,74,0.15) 0%, rgba(245,158,11,0.1) 100%); border-bottom: 1px solid rgba(255,255,255,0.08);">
              <div style="display: inline-block; font-size: 28px; margin-bottom: 6px;">🧭</div>
              <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: 0.04em;">TripTrail</h1>
              <p style="margin: 4px 0 0; font-size: 13px; color: #ff8c66; font-weight: 600;">The Joyful DIY Trip Studio</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 12px; font-size: 18px; color: #ffffff; font-weight: 700;">Verify Your Email Address</h2>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                Hello <strong>${nameDisplay}</strong>,<br>
                Thank you for creating an account with TripTrail. Please use the following 6-digit One-Time Password (OTP) to complete your email verification.
              </p>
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

  const errors: string[] = [];

  // 1. Plunk REST API
  if (plunkApiKey) {
    try {
      const res = await fetch('https://next-api.useplunk.com/v1/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${plunkApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          to: toEmail,
          from: fromEmail,
          name: fromName,
          subject,
          body: htmlContent
        }),
        signal: AbortSignal.timeout(10000)
      });

      if (res.ok) {
        console.log(`[EMAIL PLUNK SUCCESS] Verification OTP sent to ${toEmail}`);
        return { sent: true };
      }
      const errJson: any = await res.json().catch(() => null);
      const errMsg: string = errJson?.error?.message || errJson?.message || `Plunk HTTP ${res.status}`;
      console.error('[EMAIL PLUNK ERROR]', errJson || errMsg);
      errors.push(errMsg);
    } catch (err: any) {
      console.error('[EMAIL PLUNK FATAL]', err?.message || err);
      errors.push(err?.message || 'Plunk request failed');
    }
  }

  // 2. Resend REST API
  if (resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [toEmail],
          subject,
          html: htmlContent
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) {
        console.log(`[EMAIL RESEND SUCCESS] Verification OTP sent to ${toEmail}`);
        return { sent: true };
      }
      const errJson: any = await res.json().catch(() => null);
      errors.push(errJson?.message || `Resend HTTP ${res.status}`);
    } catch (err: any) {
      errors.push(err?.message || 'Resend request failed');
    }
  }

  // 3. Brevo REST API
  if (brevoApiKey) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email: toEmail, name: nameDisplay }],
          subject,
          htmlContent
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) {
        console.log(`[EMAIL BREVO SUCCESS] Verification OTP sent to ${toEmail}`);
        return { sent: true };
      }
      const errJson: any = await res.json().catch(() => null);
      errors.push(errJson?.message || `Brevo HTTP ${res.status}`);
    } catch (err: any) {
      errors.push(err?.message || 'Brevo request failed');
    }
  }

  // 4. SMTP via Nodemailer
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass }
      });
      await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: toEmail,
        subject,
        html: htmlContent
      });
      console.log(`[EMAIL SMTP SUCCESS] Verification OTP sent to ${toEmail}`);
      return { sent: true };
    } catch (err: any) {
      console.error('[EMAIL SMTP ERROR]', err?.message || err);
      errors.push(err?.message || 'SMTP delivery failed');
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    console.warn(`\n[DEV EMAIL FALLBACK] OTP for ${toEmail}: ${otpCode}\n`);
    return { sent: true };
  }

  throw new Error(errors[0] || 'Email verification service is temporarily unavailable. Please try signing in with Google or try again shortly.');
}
