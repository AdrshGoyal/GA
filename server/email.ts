import nodemailer from 'nodemailer';

// Optional email notification module for wholesale enquiries
// If SMTP is not configured in .env, enquiries are securely preserved in the database and accessible via the Admin Panel.

export interface EnquiryNotificationData {
  customerName: string;
  businessName: string;
  mobileNumber: string;
  cityArea: string;
  productInterest: string;
  requiredQuantity: string;
  message: string;
  createdAt: string;
}

export async function sendEnquiryEmailNotification(_enquiry: EnquiryNotificationData): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const toEmail = process.env.ENQUIRY_NOTIFICATION_EMAIL;

  if (!host || !user || !pass || !toEmail) {
    console.info('[ENQUIRY_RECEIVED] Enquiry stored; email notification is not configured.');
    return false;
  }

  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error('[ENQUIRY_EMAIL] SMTP_PORT must be a valid TCP port; enquiry is stored in the Admin Panel.');
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || user,
      to: toEmail,
      subject: 'New wholesale enquiry received',
      text: [
        `Customer: ${_enquiry.customerName}`,
        `Business: ${_enquiry.businessName || 'Not provided'}`,
        `Mobile: ${_enquiry.mobileNumber}`,
        `City / Area: ${_enquiry.cityArea || 'Not provided'}`,
        `Product: ${_enquiry.productInterest}`,
        `Required quantity: ${_enquiry.requiredQuantity || 'Not provided'}`,
        `Message: ${_enquiry.message || 'Not provided'}`,
        `Received at: ${_enquiry.createdAt}`
      ].join('\n')
    });

    return true;
  } catch (err) {
    console.error('[ENQUIRY_EMAIL] Failed to send enquiry notification; enquiry is stored in the Admin Panel.', err);
    return false;
  }
}
