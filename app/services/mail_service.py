import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings


class MailService:
    """Master SMTP Mail Service (Gmail App Password Configuration)."""

    @staticmethod
    def send_email(to_email: str, subject: str, html_body: str) -> bool:
        """Send an HTML email via SMTP server."""
        if not settings.MAIL_PASSWORD or settings.MAIL_PASSWORD == "your_gmail_app_password_here":
            print(f"[MAIL MOCK] To: {to_email} | Subject: {subject}")
            print(f"[MAIL MOCK NOTE] App Password not set in .env. Mock email logged.")
            return True

        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = f"{settings.MAIL_FROM_NAME} <{settings.MAIL_FROM_ADDRESS}>"
            msg["To"] = to_email

            part = MIMEText(html_body, "html", "utf-8")
            msg.attach(part)

            with smtplib.SMTP(settings.MAIL_HOST, settings.MAIL_PORT) as server:
                server.starttls()
                server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
                server.sendmail(settings.MAIL_FROM_ADDRESS, to_email, msg.as_string())

            print(f"[MAIL SENT] Successfully sent email to {to_email}")
            return True
        except Exception as e:
            print(f"[MAIL ERROR] Failed to send email to {to_email}: {e}")
            return False

    @classmethod
    def send_activation_code(cls, to_email: str, code: str, user_name: str) -> bool:
        """Send 6-digit verification code to activate account."""
        subject = "Xác nhận kích hoạt tài khoản — CustomCakeAI Atelier"
        body = f"""
        <div style="font-family: Arial, sans-serif; background-color: #FFFDF9; padding: 24px; border: 1px solid #EAE2D5; border-radius: 8px; max-width: 500px;">
            <h2 style="color: #4C0816; margin-bottom: 8px;">Kính chào {user_name},</h2>
            <p style="color: #544243; font-size: 14px;">Cảm ơn bạn đã đăng ký tài khoản tại <b>CustomCakeAI Atelier</b>.</p>
            <p style="color: #544243; font-size: 14px;">Mã xác minh tài khoản của bạn là:</p>
            <div style="background-color: #F7F2EB; border: 2px dashed #C9A45C; padding: 16px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #4C0816; margin: 20px 0;">
                {code}
            </div>
            <p style="color: #8C6926; font-size: 12px;">Mã này có hiệu lực trong vòng 15 phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
            <hr style="border: none; border-top: 1px solid #EAE2D5; margin: 20px 0;">
            <p style="color: #7A3E2D; font-size: 12px; margin: 0;">CustomCakeAI Atelier — 439 Phan Châu Trinh, Đà Nẵng</p>
        </div>
        """
        return cls.send_email(to_email, subject, body)

    @classmethod
    def send_order_confirmation(cls, to_email: str, order_code: str, grand_total: float) -> bool:
        """Send order confirmation email upon payment."""
        subject = f"Xác nhận đơn hàng #{order_code} — CustomCakeAI Atelier"
        body = f"""
        <div style="font-family: Arial, sans-serif; background-color: #FFFDF9; padding: 24px; border: 1px solid #EAE2D5; border-radius: 8px; max-width: 500px;">
            <h2 style="color: #4C0816; margin-bottom: 8px;">Đơn hàng đã được ghi nhận!</h2>
            <p style="color: #544243; font-size: 14px;">Mã đơn hàng: <b>{order_code}</b></p>
            <p style="color: #544243; font-size: 14px;">Tổng thanh toán: <b>{grand_total:,.0f} VNĐ</b></p>
            <p style="color: #2D6A4F; font-size: 13px;">Trạng thái: <b>Đã thanh toán — Đang chờ nhân viên bán hàng thẩm định duyệt vào bếp</b>.</p>
            <hr style="border: none; border-top: 1px solid #EAE2D5; margin: 20px 0;">
            <p style="color: #7A3E2D; font-size: 12px; margin: 0;">Theo dõi đơn hàng tại: http://localhost:3000/track/{order_code}</p>
        </div>
        """
        return cls.send_email(to_email, subject, body)
