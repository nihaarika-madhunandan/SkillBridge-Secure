import dotenv from 'dotenv';

dotenv.config();

const getTransporter = async () => {
    try {
        const { default: nodemailer } = await import('nodemailer');
        return nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT) || 587,
            secure: parseInt(process.env.SMTP_PORT) === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            },
            tls: {
                rejectUnauthorized: process.env.NODE_ENV === 'production'
            }
        });
    } catch (err) {
        if (err.code === 'ERR_MODULE_NOT_FOUND') {
            throw new Error('Email helpers require the optional "nodemailer" dependency. Install it before sending email.');
        }
        throw err;
    }
};

const sendEmail = async ({ to, subject, html, text }) => {
    try {
        const mailOptions = {
            from: process.env.SMTP_FROM || `SkillBridge Secure <${process.env.SMTP_USER}>`,
            to,
            subject,
            html,
            text: text || html.replace(/<[^>]*>/g, '')
        };

        const info = await (await getTransporter()).sendMail(mailOptions);
        console.log('Email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (err) {
        console.error('Email send error:', err.message);
        return { success: false, error: err.message };
    }
};

export const sendVerificationEmail = async (email, token, fullName) => {
    const verifyUrl = `${process.env.CORS_ORIGIN || 'http://localhost:5173'}/verify-email?token=${token}`;

    return sendEmail({
        to: email,
        subject: 'Verify Your SkillBridge Secure Account',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Welcome to SkillBridge Secure!</h2>
                <p>Hello ${fullName},</p>
                <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${verifyUrl}"
                       style="background-color: #2563eb; color: white; padding: 12px 30px;
                              text-decoration: none; border-radius: 5px; font-weight: bold;">
                        Verify Email
                    </a>
                </div>
                <p style="color: #666; font-size: 14px;">
                    This link will expire in 24 hours. If you did not create an account, please ignore this email.
                </p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="color: #999; font-size: 12px;">
                    SkillBridge Secure - Career Portfolio & Cybersecurity Management
                </p>
            </div>
        `
    });
};

export const sendPasswordResetEmail = async (email, token, fullName) => {
    const resetUrl = `${process.env.CORS_ORIGIN || 'http://localhost:5173'}/reset-password?token=${token}`;

    return sendEmail({
        to: email,
        subject: 'Reset Your SkillBridge Secure Password',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #dc2626;">Password Reset Request</h2>
                <p>Hello ${fullName},</p>
                <p>We received a request to reset your password. Click the button below to set a new password:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}"
                       style="background-color: #dc2626; color: white; padding: 12px 30px;
                              text-decoration: none; border-radius: 5px; font-weight: bold;">
                        Reset Password
                    </a>
                </div>
                <p style="color: #666; font-size: 14px;">
                    This link will expire in 1 hour. If you did not request a password reset, please ignore this email and your password will remain unchanged.
                </p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="color: #999; font-size: 12px;">
                    SkillBridge Secure - Career Portfolio & Cybersecurity Management
                </p>
            </div>
        `
    });
};

export const sendNotificationEmail = async (email, title, message, fullName) => {
    return sendEmail({
        to: email,
        subject: `SkillBridge Secure: ${title}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">${title}</h2>
                <p>Hello ${fullName},</p>
                <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
                    <p style="margin: 0;">${message}</p>
                </div>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="color: #999; font-size: 12px;">
                    SkillBridge Secure - Career Portfolio & Cybersecurity Management
                </p>
            </div>
        `
    });
};

export const verifyTransporter = async () => {
    try {
        await (await getTransporter()).verify();
        console.log('SMTP server connection verified');
        return true;
    } catch (err) {
        console.error('SMTP verification failed:', err.message);
        return false;
    }
};

export default { sendEmail, sendVerificationEmail, sendPasswordResetEmail, sendNotificationEmail, verifyTransporter };
