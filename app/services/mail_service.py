import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings


class MailService:
    """Master SMTP Mail Service (Google App Password / Enterprise SMTP Configuration)."""

    @staticmethod
    def send_email(to_email: str, subject: str, html_body: str) -> bool:
        """Send an HTML email via SMTP server with clean password handling."""
        clean_password = (
            settings.MAIL_PASSWORD.replace(" ", "")
            if settings.MAIL_PASSWORD
            else ""
        )

        if not clean_password or clean_password == "your_gmail_app_password_here":
            print(f"[MAIL MOCK] To: {to_email} | Subject: {subject}")
            print("[MAIL MOCK NOTE] Mail password not set in .env. Mock email logged.")
            return True

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{settings.MAIL_FROM_NAME} <{settings.MAIL_FROM_ADDRESS}>"
            msg["To"] = to_email

            part = MIMEText(html_body, "html", "utf-8")
            msg.attach(part)

            with smtplib.SMTP(settings.MAIL_HOST, settings.MAIL_PORT, timeout=15) as server:
                server.starttls()
                server.login(settings.MAIL_USERNAME, clean_password)
                server.sendmail(settings.MAIL_FROM_ADDRESS, to_email, msg.as_string())

            print(f"[MAIL SENT] Successfully sent email to {to_email} via {settings.MAIL_HOST}")
            return True
        except Exception as e:
            print(f"[MAIL ERROR] Failed to send email to {to_email}: {e}")
            return False

    @classmethod
    def send_activation_link(cls, to_email: str, activation_url: str, user_name: str) -> bool:
        """
        Send account activation email with a branded button, fallback URL,
        and explicit 24-hour expiration notice. (100% English specification).
        """
        subject = "Activate Your CustomCake_AI Account"
        body = f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>{subject}</title>
        </head>
        <body style="margin: 0; padding: 24px; background-color: #FFF8F4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #280006;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2D5; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(76, 8, 22, 0.06);">
                <tr>
                    <td style="background-color: #4C0816; padding: 28px 32px; text-align: center;">
                        <h1 style="margin: 0; color: #FFF8F4; font-size: 24px; font-weight: 700; letter-spacing: 1px;">CustomCake_AI</h1>
                        <p style="margin: 6px 0 0; color: #C9A45C; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Haute Confectionery Atelier</p>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 36px 32px;">
                        <h2 style="margin: 0 0 16px; color: #4C0816; font-size: 20px; font-weight: 600;">Dear {user_name},</h2>
                        <p style="margin: 0 0 24px; color: #544243; font-size: 15px; line-height: 1.6;">
                            Thank you for registering an account with <strong>CustomCake_AI</strong>. Please click the button below to activate your account.
                        </p>
                        
                        <div style="text-align: center; margin: 32px 0;">
                            <a href="{activation_url}" target="_blank" style="display: inline-block; background-color: #4C0816; color: #FFF8F4; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 36px; border-radius: 50px; box-shadow: 0 4px 12px rgba(76, 8, 22, 0.25);">
                                Activate Now
                            </a>
                        </div>

                        <div style="background-color: #FFF8F4; border-left: 3px solid #C9A45C; padding: 14px 16px; margin: 28px 0; border-radius: 4px;">
                            <p style="margin: 0; color: #71594D; font-size: 13px; line-height: 1.5;">
                                <strong>Note:</strong> This activation link is valid for <strong>24 hours</strong> from the time of delivery. If you did not register this account, please disregard this email.
                            </p>
                        </div>

                        <p style="margin: 24px 0 8px; color: #71594D; font-size: 13px;">
                            If the button does not work, copy and paste the following link into your web browser:
                        </p>
                        <p style="margin: 0; word-break: break-all;">
                            <a href="{activation_url}" style="color: #7A3E2D; font-size: 12px; text-decoration: underline;">{activation_url}</a>
                        </p>
                    </td>
                </tr>
                <tr>
                    <td style="background-color: #F9F2EE; padding: 20px 32px; text-align: center; border-top: 1px solid #EAE2D5;">
                        <p style="margin: 0; color: #71594D; font-size: 12px;">CustomCake_AI &bull; 439 Phan Chau Trinh, Hai Chau, Da Nang City</p>
                        <p style="margin: 4px 0 0; color: #8C6926; font-size: 11px;">Artisanal AI-Powered Custom Cake Experience</p>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """
        return cls.send_email(to_email, subject, body)

    @classmethod
    def send_password_reset_link(cls, to_email: str, reset_url: str, user_name: str) -> bool:
        """
        Send password recovery link with a branded button and 1-hour expiration notice.
        """
        subject = "Reset Your CustomCake_AI Password"
        body = f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>{subject}</title>
        </head>
        <body style="margin: 0; padding: 24px; background-color: #FFF8F4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #280006;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2D5; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(76, 8, 22, 0.06);">
                <tr>
                    <td style="background-color: #4C0816; padding: 28px 32px; text-align: center;">
                        <h1 style="margin: 0; color: #FFF8F4; font-size: 24px; font-weight: 700;">CustomCake_AI</h1>
                        <p style="margin: 6px 0 0; color: #C9A45C; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Password Recovery</p>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 36px 32px;">
                        <h2 style="margin: 0 0 16px; color: #4C0816; font-size: 20px; font-weight: 600;">Dear {user_name},</h2>
                        <p style="margin: 0 0 24px; color: #544243; font-size: 15px; line-height: 1.6;">
                            We received a request to reset your CustomCake_AI account password. Please click the button below to set a new password.
                        </p>
                        
                        <div style="text-align: center; margin: 32px 0;">
                            <a href="{reset_url}" target="_blank" style="display: inline-block; background-color: #4C0816; color: #FFF8F4; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 36px; border-radius: 50px;">
                                Reset Password
                            </a>
                        </div>

                        <div style="background-color: #FFF8F4; border-left: 3px solid #BA1A1A; padding: 14px 16px; margin: 28px 0; border-radius: 4px;">
                            <p style="margin: 0; color: #71594D; font-size: 13px; line-height: 1.5;">
                                <strong>Note:</strong> This password reset link is valid for <strong>1 hour</strong>. If you did not request a password reset, please ignore this email; your account remains secure.
                            </p>
                        </div>

                        <p style="margin: 24px 0 8px; color: #71594D; font-size: 13px;">
                            If the button does not work, copy and paste this link into your browser:
                        </p>
                        <p style="margin: 0; word-break: break-all;">
                            <a href="{reset_url}" style="color: #7A3E2D; font-size: 12px; text-decoration: underline;">{reset_url}</a>
                        </p>
                    </td>
                </tr>
                <tr>
                    <td style="background-color: #F9F2EE; padding: 20px 32px; text-align: center; border-top: 1px solid #EAE2D5;">
                        <p style="margin: 0; color: #71594D; font-size: 12px;">CustomCake_AI &bull; 439 Phan Chau Trinh, Hai Chau, Da Nang City</p>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """
        return cls.send_email(to_email, subject, body)

    @classmethod
    def send_password_reset_otp(cls, to_email: str, otp_code: str, user_name: str) -> bool:
        """
        Send a 6-digit verification code to the customer's Gmail for password recovery.
        (100% English specification, strictly email-based, no SMS).
        """
        subject = f"Your CustomCake_AI Verification Code: {otp_code}"
        body = f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>{subject}</title>
        </head>
        <body style="margin: 0; padding: 24px; background-color: #FFF8F4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #280006;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2D5; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(76, 8, 22, 0.06);">
                <tr>
                    <td style="background-color: #4C0816; padding: 28px 32px; text-align: center;">
                        <h1 style="margin: 0; color: #FFF8F4; font-size: 24px; font-weight: 700; letter-spacing: 1px;">CustomCake_AI</h1>
                        <p style="margin: 6px 0 0; color: #C9A45C; font-size: 13px; text-transform: uppercase; letter-spacing: 2px;">Account Security &amp; Recovery</p>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 36px 32px;">
                        <h2 style="margin: 0 0 16px; color: #4C0816; font-size: 20px; font-weight: 600;">Dear {user_name},</h2>
                        <p style="margin: 0 0 20px; color: #544243; font-size: 15px; line-height: 1.6;">
                            We received a request to reset your CustomCake_AI account password. Please enter the following 6-digit confirmation code on the password reset page:
                        </p>
                        
                        <!-- 6-Digit OTP Box -->
                        <div style="text-align: center; margin: 30px 0;">
                            <div style="display: inline-block; background-color: #FFF8F4; border: 2px dashed #C9A45C; border-radius: 12px; padding: 18px 36px; box-shadow: 0 2px 8px rgba(201, 164, 92, 0.15);">
                                <span style="font-family: 'Courier New', Courier, monospace; font-size: 36px; font-weight: 800; letter-spacing: 12px; color: #4C0816;">
                                    {otp_code}
                                </span>
                            </div>
                            <p style="margin: 12px 0 0; color: #71594D; font-size: 12px; font-weight: 600;">
                                Verification Code (Valid for 15 minutes)
                            </p>
                        </div>

                        <div style="background-color: #FFF8F4; border-left: 3px solid #BA1A1A; padding: 14px 16px; margin: 24px 0; border-radius: 4px;">
                            <p style="margin: 0; color: #71594D; font-size: 13px; line-height: 1.5;">
                                <strong>Security Notice:</strong> Never share this 6-digit code with anyone. CustomCake_AI staff will never ask for your verification code or password.
                            </p>
                        </div>

                        <p style="margin: 20px 0 0; color: #71594D; font-size: 13px; line-height: 1.5;">
                            If you did not initiate this request, you can safely ignore this email; your account password remains unchanged.
                        </p>
                    </td>
                </tr>
                <tr>
                    <td style="background-color: #F9F2EE; padding: 20px 32px; text-align: center; border-top: 1px solid #EAE2D5;">
                        <p style="margin: 0; color: #71594D; font-size: 12px;">CustomCake_AI &bull; 439 Phan Chau Trinh, Hai Chau, Da Nang City</p>
                        <p style="margin: 4px 0 0; color: #8C6926; font-size: 11px;">Artisanal AI-Powered Custom Cake Experience</p>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """
        return cls.send_email(to_email, subject, body)

    @classmethod
    def send_order_confirmation(cls, to_email: str, order_code: str, grand_total: float) -> bool:
        """Send order confirmation email upon payment."""
        subject = f"Order Confirmation #{order_code} — CustomCake_AI Atelier"
        body = f"""
        <div style="font-family: Arial, sans-serif; background-color: #FFFDF9; padding: 24px; border: 1px solid #EAE2D5; border-radius: 8px; max-width: 500px;">
            <h2 style="color: #4C0816; margin-bottom: 8px;">Your order has been recorded!</h2>
            <p style="color: #544243; font-size: 14px;">Order Code: <b>{order_code}</b></p>
            <p style="color: #544243; font-size: 14px;">Total Paid: <b>{grand_total:,.0f} VND</b></p>
            <p style="color: #2D6A4F; font-size: 13px;">Status: <b>Paid — Awaiting Sales Staff Feasibility Review before Kitchen dispatch</b>.</p>
            <hr style="border: none; border-top: 1px solid #EAE2D5; margin: 20px 0;">
            <p style="color: #7A3E2D; font-size: 12px; margin: 0;">Track your order at: http://localhost:3000/track/{order_code}</p>
        </div>
        """
        return cls.send_email(to_email, subject, body)
