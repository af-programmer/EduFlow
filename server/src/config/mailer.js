const nodemailer = require('nodemailer');

async function createTransporter() {
  if (process.env.NODE_ENV !== 'production') {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    return { transporter, isTest: true };
  }
  return {
    transporter: nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    }),
    isTest: false,
  };
}

async function sendOtpEmail(toEmail, toName, otp) {
  const { transporter, isTest } = await createTransporter();
  const info = await transporter.sendMail({
    from: '"EduFlow" <noreply@eduflow.local>',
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

module.exports = { sendOtpEmail };
