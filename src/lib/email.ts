import nodemailer from "nodemailer";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

function getTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user, pass },
  });
}

export async function sendTransactionalEmail({ to, subject, html }: EmailOptions): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("SMTP credentials not configured; skipping transactional email to:", to);
    return false;
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Smart Temple Prasadam Portal" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error("Failed to send transactional email:", error);
    return false;
  }
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #faf7f2; padding: 24px; color: #1f1a17;">
      <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e8dfd3; border-radius: 12px; overflow: hidden;">
        <div style="background: #6b1d2f; color: #ffffff; padding: 20px 24px;">
          <h1 style="margin: 0; font-size: 18px; font-weight: 600;">Smart Multi-Temple Prasadam Portal</h1>
          <p style="margin: 4px 0 0; font-size: 13px; color: #f3ede3;">${title}</p>
        </div>
        <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
          ${bodyHtml}
        </div>
        <div style="background: #f3ede3; padding: 14px 24px; font-size: 12px; color: #6e6259;">
          Please present your Booking QR Receipt at the temple prasadam counter during your assigned collection slot.
        </div>
      </div>
    </div>
  `;
}

export async function sendBookingConfirmationEmail(params: {
  to: string;
  customerName: string;
  bookingReference: string;
  templeName: string;
  collectionDate: string;
  collectionTime: string;
  totalAmount: string;
  paymentMethod: string;
  paymentStatus: string;
}) {
  const html = wrapEmailLayout(
    "Booking Confirmation",
    `
      <p>Namaste <strong>${params.customerName}</strong>,</p>
      <p>Your prasadam booking at <strong>${params.templeName}</strong> is confirmed.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr><td style="padding: 6px 0; color: #6e6259;">Booking Reference</td><td style="padding: 6px 0; font-weight: 600;">${params.bookingReference}</td></tr>
        <tr><td style="padding: 6px 0; color: #6e6259;">Collection Date</td><td style="padding: 6px 0; font-weight: 600;">${params.collectionDate}</td></tr>
        <tr><td style="padding: 6px 0; color: #6e6259;">Collection Slot</td><td style="padding: 6px 0; font-weight: 600;">${params.collectionTime}</td></tr>
        <tr><td style="padding: 6px 0; color: #6e6259;">Total Amount</td><td style="padding: 6px 0; font-weight: 600;">${params.totalAmount}</td></tr>
        <tr><td style="padding: 6px 0; color: #6e6259;">Payment</td><td style="padding: 6px 0;">${params.paymentMethod} (${params.paymentStatus})</td></tr>
      </table>
      <p>You can view and download your QR receipt anytime from your Customer Dashboard.</p>
    `
  );
  return sendTransactionalEmail({
    to: params.to,
    subject: `Prasadam Booking Confirmed - ${params.bookingReference}`,
    html,
  });
}

export async function sendBookingRescheduledEmail(params: {
  to: string;
  customerName: string;
  bookingReference: string;
  templeName: string;
  previousSlot: string;
  newDate: string;
  newSlot: string;
}) {
  const html = wrapEmailLayout(
    "Collection Slot Automatically Rescheduled",
    `
      <p>Namaste <strong>${params.customerName}</strong>,</p>
      <p>Your collection window (<strong>${params.previousSlot}</strong>) for booking <strong>${params.bookingReference}</strong> at <strong>${params.templeName}</strong> expired after the grace period.</p>
      <p>To avoid counter crowding, your order has been automatically rescheduled to the next available slot:</p>
      <div style="background: #faf7f2; border: 1px solid #e8dfd3; border-radius: 8px; padding: 12px 16px; margin: 16px 0;">
        <div><strong>New Collection Date:</strong> ${params.newDate}</div>
        <div><strong>New Collection Time:</strong> ${params.newSlot}</div>
      </div>
      <p>Your existing QR receipt remains valid for the new slot.</p>
    `
  );
  return sendTransactionalEmail({
    to: params.to,
    subject: `Collection Slot Rescheduled - ${params.bookingReference}`,
    html,
  });
}

export async function sendPaymentConfirmationEmail(params: {
  to: string;
  customerName: string;
  bookingReference: string;
  templeName: string;
  amount: string;
  transactionRef: string;
}) {
  const html = wrapEmailLayout(
    "Payment Confirmed",
    `
      <p>Namaste <strong>${params.customerName}</strong>,</p>
      <p>Your payment of <strong>${params.amount}</strong> for booking <strong>${params.bookingReference}</strong> at <strong>${params.templeName}</strong> has been confirmed.</p>
      <p><strong>Transaction Reference:</strong> ${params.transactionRef}</p>
      <p>Your collection QR receipt is ready in your dashboard.</p>
    `
  );
  return sendTransactionalEmail({
    to: params.to,
    subject: `Payment Confirmed - ${params.bookingReference}`,
    html,
  });
}
