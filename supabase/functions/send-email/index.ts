import "@supabase/functions-js/edge-runtime.d.ts";
import nodemailer from "npm:nodemailer";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { type, email, password, firstName, lastName, role, username, client, app } = body;
    const clientApp = (client || app || '').toLowerCase().trim();

    if (!email || !type) {
      throw new Error('Missing required fields: email and type');
    }

    // Configure nodemailer with SMTP credentials from Supabase secrets
    const transporter = nodemailer.createTransport({
      host: Deno.env.get('SMTP_HOST'),
      port: Number(Deno.env.get('SMTP_PORT')) || 587,
      secure: Number(Deno.env.get('SMTP_PORT')) === 465,
      auth: {
        user: Deno.env.get('SMTP_USER'),
        pass: Deno.env.get('SMTP_PASS'),
      },
    });

    let mailOptions = {};

    if (type === 'send-credentials') {
      if (!password || !firstName || !lastName || !role || !username) {
        throw new Error('Missing required fields for send-credentials');
      }
      mailOptions = {
        from: Deno.env.get('SMTP_FROM') || '"IAM Portal" <no-reply@example.com>',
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
    } else if (type === 'forgot-password') {
      const { createClient } = await import("npm:@supabase/supabase-js");
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );

      // Validate application-specific RBAC permissions
      const { data: permCheck, error: permError } = await supabaseAdmin
        .schema('iam')
        .rpc('validate_forgot_password_permission', {
          p_identifier: email,
          p_app: clientApp || 'unknown'
        });

      if (permError) throw new Error('Permission validation failed: ' + permError.message);
      if (permCheck && !permCheck.allowed) {
        throw new Error(permCheck.error || 'Access Denied: You do not have permission to reset your password from this application.');
      }

      const targetEmail = (permCheck.email || email).trim().toLowerCase();

      // Find user by email to retrieve auth ID
      const { data: users, error: userError } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
      if (userError) throw new Error('Error listing users: ' + userError.message);
      
      const user = users.users.find(u => (u.email || '').trim().toLowerCase() === targetEmail);
      if (!user) throw new Error(`User account not found for '${email}'.`);

      // 1. Generate a secure temporary password guaranteed to satisfy Supabase Auth policy
      // Policy requires: at least 1 lowercase, 1 uppercase, 1 digit, and 1 special symbol
      const lowers = 'abcdefghijklmnopqrstuvwxyz';
      const uppers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const digits = '0123456789';
      const symbols = '!@#$%^&*()_+-=';

      const tempChars = [
        lowers.charAt(Math.floor(Math.random() * lowers.length)),
        lowers.charAt(Math.floor(Math.random() * lowers.length)),
        uppers.charAt(Math.floor(Math.random() * uppers.length)),
        uppers.charAt(Math.floor(Math.random() * uppers.length)),
        digits.charAt(Math.floor(Math.random() * digits.length)),
        digits.charAt(Math.floor(Math.random() * digits.length)),
        symbols.charAt(Math.floor(Math.random() * symbols.length)),
        symbols.charAt(Math.floor(Math.random() * symbols.length)),
      ];

      const allChars = lowers + uppers + digits + symbols;
      while (tempChars.length < 14) {
        tempChars.push(allChars.charAt(Math.floor(Math.random() * allChars.length)));
      }

      // Fisher-Yates shuffle to randomize character order
      for (let i = tempChars.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tempChars[i], tempChars[j]] = [tempChars[j], tempChars[i]];
      }
      const tempPassword = tempChars.join('');

      // 2. Update user password in Supabase Auth
      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
        password: tempPassword
      });

      if (updateError) throw new Error('Failed to reset password: ' + updateError.message);

      const passwordToEmail = tempPassword;

      mailOptions = {
        from: Deno.env.get('SMTP_FROM') || '"IAM Portal" <no-reply@example.com>',
        to: targetEmail,
        subject: 'LRT2 System - Temporary Password',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
            <h2 style="color: #4B0082;">Password Reset Request</h2>
            <p>Hello,</p>
            <p>A request was made to reset the password for your LRT2 System account associated with this email (${targetEmail}).</p>
            
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #1f2937;">Your Temporary Password</h3>
              <p style="margin: 5px 0; font-family: monospace; font-size: 1.2em; font-weight: bold; letter-spacing: 2px;">${passwordToEmail}</p>
            </div>

            <p><em>Please log in immediately and change this temporary password.</em></p>
            <p style="margin-top: 30px;">Best regards,<br><strong>LRT2 System Administrator</strong></p>
          </div>
        `,
      };
    } else {
      throw new Error(`Unsupported email type: ${type}`);
    }

    const info = await transporter.sendMail(mailOptions);
    console.log('Message sent: %s', info.messageId);

    return new Response(JSON.stringify({ success: true, messageId: info.messageId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error sending email:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
