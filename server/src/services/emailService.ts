import nodemailer from 'nodemailer';

interface SendOtpEmailOptions {
  toEmail: string;
  otpCode: string;
  recipientName?: string;
}

interface MailTransporter {
  sendMail(mailOptions: any): Promise<any>;
}

function getTransporter(): MailTransporter | null {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  const service = process.env.SMTP_SERVICE || process.env.EMAIL_SERVICE;

  if (service && user && pass) {
    return nodemailer.createTransport({
      service,
      auth: { user, pass }
    });
  }

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  }

  // Gmail shorthand fallback
  if (user && pass && user.includes('@gmail.com')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass }
    });
  }

  return null;
}

export async function sendOtpVerificationEmail({
  toEmail,
  otpCode,
  recipientName
}: SendOtpEmailOptions): Promise<{ sent: boolean }> {
  const transporter = getTransporter();
  const nameDisplay = recipientName ? recipientName.trim() : 'Explorer';
  const fromEmail = process.env.EMAIL_FROM || process.env.SMTP_USER || '"TripTrail Verification" <noreply@triptrail.com>';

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

  if (transporter) {
    try {
      await transporter.sendMail({
        from: fromEmail,
        to: toEmail,
        subject: `Your TripTrail Verification Code: ${otpCode}`,
        text: `Hello ${nameDisplay},\n\nYour TripTrail verification code is: ${otpCode}\n\nThis code will expire in 10 minutes.\n\nHappy travels!`,
        html: htmlContent
      });
      console.log(`[EMAIL] Verification OTP email successfully dispatched to ${toEmail}`);
      return { sent: true };
    } catch (err: any) {
      console.error(`[EMAIL ERROR] Failed to send email to ${toEmail}:`, err?.message || err);
      throw new Error(`Failed to send verification email. Please ensure your email address is valid.`);
    }
  }

  // If no SMTP transporter configured in production, notify the admin
  if (process.env.NODE_ENV === 'production') {
    console.error(`[CRITICAL] SMTP credentials missing in production environment. Configure SMTP_HOST, SMTP_USER, SMTP_PASS.`);
    throw new Error('Email delivery service is currently unavailable. Please contact support.');
  }

  // Local Development only: Log to server console (NEVER exposed to frontend API)
  console.log(`[DEV SERVER CONSOLE ONLY] Verification OTP for ${toEmail}: ${otpCode}`);
  return { sent: true };
}
