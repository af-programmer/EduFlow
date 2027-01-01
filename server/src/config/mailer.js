const dns = require('dns').promises;
const nodemailer = require('nodemailer');

// Shorter than the browser's timeout, so the manager sees the failure and not just a stuck screen.
// The mail library limits each step separately, so the whole operation gets a limit of its own.
const TIMEOUTS = { connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 8000 };
const SEND_LIMIT_MS = 15000;

function withinLimit(work) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('The mail server did not answer in time')), SEND_LIMIT_MS);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

// Outside production, mail goes to a test inbox unless EMAIL_REAL=true.
const sendsRealMail = () => process.env.NODE_ENV === 'production'
  || (process.env.NODE_ENV === 'development' && process.env.EMAIL_REAL === 'true');

// The mail library also asks for an IPv6 address and waits up to 30 seconds on networks that do not answer.
// Giving it the address avoids that. The certificate is still checked against the server's name.
async function connectTo(host, options) {
  const { address } = await dns.lookup(host, { family: 4 });
  return nodemailer.createTransport({ host: address, tls: { servername: host }, ...TIMEOUTS, ...options });
}

async function createTransporter() {
  if (!sendsRealMail()) {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = await connectTo('smtp.ethereal.email', {
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    return { transporter, from: testAccount.user, isTest: true };
  }
  return {
    transporter: await connectTo('smtp.gmail.com', {
      port: 465,
      secure: true,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    }),
    from: process.env.EMAIL_USER,
    isTest: false,
  };
}

async function deliverOtpEmail(toEmail, toName, otp) {
  const { transporter, from, isTest } = await createTransporter();
  const info = await transporter.sendMail({
    from: { name: 'EduFlow', address: from },
    to: toEmail,
    subject: 'קוד אימות להעלאת שנתון',
    html: `
      <div dir="rtl" style="font-family:Arial,sans-serif;max-width:400px;margin:auto">
        <h2>קוד אימות חד-פעמי</h2>
        <p>שלום ${toName},</p>
        <p>הקוד שלך להעלאת שנתון (תקף ל-5 דקות):</p>
        <div style="font-size:36px;font-weight:bold;letter-spacing:8px;text-align:center;
                    background:#f0f4ff;padding:20px;border-radius:8px;margin:20px 0">
          ${otp}
        </div>
        <p style="color:#888;font-size:12px">אם לא ביקשת קוד זה, התעלם מהודעה זו.</p>
      </div>
    `,
  });
  if (isTest) {
    console.log('📧 OTP email preview URL: ' + nodemailer.getTestMessageUrl(info));
  }
}

const sendOtpEmail = (toEmail, toName, otp) => withinLimit(deliverOtpEmail(toEmail, toName, otp));

module.exports = { sendOtpEmail };
