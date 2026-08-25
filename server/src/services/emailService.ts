interface SendOtpEmailOptions {
  toEmail: string;
  otpCode: string;
  recipientName?: string;
}

/**
 * Dispatches verification OTP code to the recipient via Plunk API (HTTPS).
 * Plunk Endpoint: https://next-api.useplunk.com/v1/send
 */
export async function sendOtpVerificationEmail({
  toEmail,
  otpCode,
  recipientName
}: SendOtpEmailOptions): Promise<{ sent: boolean }> {
  const nameDisplay = recipientName ? recipientName.trim() : 'Explorer';
  const plunkApiKey = (process.env.PLUNK_API_KEY || '').trim();
  const rawFrom = (process.env.EMAIL_FROM || process.env.PLUNK_FROM_EMAIL || process.env.SMTP_USER || '').trim();
  // Extract clean email address if formatted as 'Name <email@domain.com>'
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

  if (!plunkApiKey) {
    console.warn(`\n[EMAIL NOTICE] No PLUNK_API_KEY configured.\n[OTP CODE] For ${toEmail}: ${otpCode}\n`);
    if (process.env.NODE_ENV !== 'production') {
      return { sent: true };
    }
    throw new Error('PLUNK_API_KEY is not configured in your deployment environment variables.');
  }

  // Dispatch via Plunk REST API (Port 443 HTTPS)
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
      })
    });

    if (res.ok) {
      console.log(`[EMAIL PLUNK SUCCESS] Verification OTP successfully sent via Plunk to ${toEmail}`);
      return { sent: true };
    }

    const errJson: any = await res.json().catch(() => null);
    const errMsg: string = errJson?.error?.message || errJson?.message || `Plunk API HTTP status ${res.status}`;
    console.error(`[EMAIL PLUNK ERROR]`, errJson || errMsg);

    if (errMsg.includes('belongs to a different project') || errMsg.includes('domain') || errMsg.includes('Sender email')) {
      throw new Error(`Plunk Domain Error: ${errMsg}. In Plunk (useplunk.com), please verify your sending domain and set EMAIL_FROM to an email using that domain (e.g. noreply@yourdomain.com).`);
    }

    throw new Error(`Failed to send verification email via Plunk: ${errMsg}`);
  } catch (fetchErr: any) {
    console.error(`[EMAIL PLUNK FATAL]`, fetchErr?.message || fetchErr);
    throw fetchErr;
  }
}
