const nodemailer = require('nodemailer');

// Configure the transporter
const transporter = nodemailer.createTransport({
  service: 'gmail', // Use your preferred service, e.g., 'gmail', 'SendGrid', 'SMTP'
  auth: {
    user: process.env.EMAIL_USER || 'no-reply@powerlink.com',
    pass: process.env.EMAIL_PASS || 'password' // Use app password if using Gmail
  }
});

// Since this is for demonstration and we might not have real credentials, 
// we will just log the email being sent if no credentials are provided
// but still provide the actual structure to send an email.
async function sendEmailNotification(to, subject, text) {
  try {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`[EMAIL MOCK] Sending email to: ${to} | Subject: ${subject}`);
      console.log(`[EMAIL MOCK] Body: ${text}`);
      return;
    }

    const mailOptions = {
      from: `"PowerLink Ethiopia" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ' + info.response);
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

module.exports = {
  sendEmailNotification
};
