import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password, firstName, lastName, role, username } = body;

    if (!email || !password || !firstName || !lastName || !role || !username) {
      return NextResponse.json(
        { error: 'Missing required fields for email delivery' },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: process.env.SMTP_FROM || '"IAM Portal" <no-reply@example.com>',
      to: email,
      subject: 'Welcome to the LRT2 IAM Portal - Your Credentials',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #4B0082;">Welcome to the LRT2 Command Center</h2>
          <p>Dear ${firstName} ${lastName},</p>
          <p>Your account has been successfully provisioned on the Identity and Access Management (IAM) Portal.</p>
          <p>You have been assigned the role of <strong>${role}</strong>.</p>
          
          <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #1f2937;">Your Login Credentials</h3>
            <p style="margin: 5px 0;"><strong>System Username:</strong> ${username}</p>
            <p style="margin: 5px 0;"><strong>Email Address:</strong> ${email}</p>
            <p style="margin: 5px 0;"><strong>Password:</strong> <span style="font-family: monospace; font-size: 1.1em;">${password}</span></p>
          </div>

          <p><em>Please note: You should change your password upon your first login. Do not share your security credentials with anyone.</em></p>

          <p style="margin-top: 30px;">Best regards,<br><strong>LRT2 System Administrator</strong></p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Message sent: %s', info.messageId);

    return NextResponse.json({ success: true, messageId: info.messageId });
  } catch (error: any) {
    console.error('Error sending email:', error);
    return NextResponse.json(
      { error: 'Failed to send credentials email', details: error.message },
      { status: 500 }
    );
  }
}
