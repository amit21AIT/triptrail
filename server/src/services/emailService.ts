import dns from 'dns';
import nodemailer from 'nodemailer';

// Ensure Node globally prefers IPv4 DNS lookups to avoid ENETUNREACH on IPv6-disabled networks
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
 * Robust IPv4 DNS lookup supporting both 2-argument and 3-argument call signatures.
 * Guarantees that nodemailer never queries IPv6 AAAA records on networks without IPv6 routes.
 */
const ipv4Lookup = (hostname: string, options: any, callback?: any) => {
  let cb = callback;
  let opts: any = { family: 4 };

  if (typeof options === 'function') {
    cb = options;
  } else if (typeof options === 'object' && options !== null) {
    opts = { ...options, family: 4 };
  } else if (typeof options === 'number') {
    opts = { family: 4 };
  }

  if (typeof cb !== 'function') {
    return dns.lookup(hostname, { family: 4 }, () => {});
  }

  return dns.lookup(hostname, opts, cb);
};

/**
 * Creates and returns a configured Nodemailer transporter for Gmail / custom SMTP.
 * Configured with strict timeouts, direct IPv4 resolution, and resilient TLS.
 */
function createSmtpTransporter(overridePort?: number) {
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const defaultPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
  const port = overridePort || defaultPort;
  const user = (process.env.SMTP_USER || process.env.GMAIL_USER || process.env.EMAIL_USER || '').trim();
  const rawPass = process.env.SMTP_PASS || process.env.GMAIL_PASS || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  // Automatically strip all spaces from 16-char Gmail App Passwords (e.g., 'lqiu cgss mmfj gspx' -> 'lqiucgssmmfjgspx')
  const pass = rawPass ? rawPass.trim().replace(/\s+/g, '') : '';
  const service = process.env.SMTP_SERVICE || process.env.EMAIL_SERVICE;

  if (!user || !pass) {
    return null;
  }

  const isGmail = service?.toLowerCase() === 'gmail' || host === 'smtp.gmail.com' || user.includes('@gmail.com');

  if (isGmail) {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port,
      secure: port === 465, // SSL on 465, STARTTLS on 587
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      dnsTimeout: 5000,
      lookup: ipv4Lookup,
      tls: {
        rejectUnauthorized: false,
        servername: 'smtp.gmail.com'
      }
    });
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    dnsTimeout: 5000,
    lookup: ipv4Lookup,
    tls: {
      rejectUnauthorized: false
    }
  });
}

/**
 * Dispatches verification OTP code to the recipient via SMTP / Gmail.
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

  const sendMailWithTransporter = async (port: number) => {
    const transporter = createSmtpTransporter(port);
    if (!transporter) {
      throw new Error('SMTP credentials are not configured on the server. Please set SMTP_USER and SMTP_PASS.');
    }

    const sendPromise = transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: toEmail,
      subject,
      text: `Hello ${nameDisplay},\n\nYour TripTrail verification code is: ${otpCode}\n\nThis code will expire in 10 minutes.\n\nHappy travels!`,
      html: htmlContent
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`SMTP connection timed out on port ${port}`));
      }, 12000);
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
      console.error(`[EMAIL ERROR] All SMTP attempts failed for ${toEmail}:`, fallbackErr?.message || fallbackErr);
      throw new Error(`SMTP delivery failed: ${fallbackErr?.message || firstErr?.message || 'Connection error'}`);
    }
  }
}

