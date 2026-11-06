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
    def send_order_confirmation(cls, to_email: str, order_code: str, grand_total: float = 0.0) -> bool:
        """
        Send an opulent Haute Patisserie Order Invoice & Thank-You email
        pulling complete live order and item data from PostgreSQL 16.
        100% Full English specification.
        """
        customer_name = "Valued Patron"
        customer_phone = ""
        fulfillment_type = "DELIVERY"
        delivery_address = "Da Nang Central"
        due_time_str = "Scheduled Dispatch"
        order_date_str = ""
        cake_revenue = float(grand_total)
        shipping_fee = 0.0
        discount_amount = 0.0
        final_total = float(grand_total)
        items_list = []
        blueprint_info = None

        try:
            from app.core.database import get_db
            with get_db() as conn:
                with conn.cursor() as cur:
                    cur.execute("""
                        SELECT 
                            o.order_id,
                            o.order_code,
                            o.fulfillment_type,
                            o.delivery_address_snapshot,
                            o.cake_revenue,
                            o.shipping_fee,
                            o.discount_amount,
                            o.grand_total,
                            o.due_time,
                            o.created_at,
                            o.blueprint_id,
                            u.full_name as customer_name,
                            u.email as customer_email,
                            u.phone as customer_phone
                        FROM orders o
                        JOIN users u ON o.user_id = u.user_id
                        WHERE o.order_code = %s
                        LIMIT 1;
                    """, (order_code,))
                    order_row = cur.fetchone()

                    if order_row:
                        if not to_email:
                            to_email = order_row["customer_email"]
                        customer_name = order_row["customer_name"] or "Valued Patron"
                        customer_phone = order_row["customer_phone"] or ""
                        fulfillment_type = order_row["fulfillment_type"] or "DELIVERY"
                        delivery_address = order_row["delivery_address_snapshot"] or ""
                        final_total = float(order_row["grand_total"])
                        cake_revenue = float(order_row["cake_revenue"])
                        shipping_fee = float(order_row["shipping_fee"])
                        discount_amount = float(order_row["discount_amount"])

                        if order_row["created_at"]:
                            order_date_str = order_row["created_at"].strftime("%A, %b %d, %Y • %I:%M %p")
                        if order_row["due_time"]:
                            due_time_str = order_row["due_time"].strftime("%A, %b %d, %Y • %I:%M %p")

                        # Query items from order_items & cakes
                        cur.execute("""
                            SELECT 
                                oi.quantity,
                                oi.price_at_purchase,
                                oi.selected_size_cm,
                                oi.frosting_color,
                                oi.lettering_text,
                                c.cake_name,
                                c.image_url
                            FROM order_items oi
                            LEFT JOIN cakes c ON oi.cake_id = c.cake_id
                            WHERE oi.order_id = %s;
                        """, (order_row["order_id"],))
                        items_list = cur.fetchall()

                        # If blueprint_id is present, query custom design
                        if order_row["blueprint_id"]:
                            cur.execute("""
                                SELECT b.diameter_cm, b.tiers, b.sponge_flavor, b.frosting_color,
                                       s.concept_img_url, s.prompt_text
                                FROM design_blueprints b
                                LEFT JOIN ai_design_sessions s ON b.session_id = s.session_id
                                WHERE b.blueprint_id = %s;
                            """, (order_row["blueprint_id"],))
                            blueprint_info = cur.fetchone()

        except Exception as exc:
            print(f"[MAIL WARN] Could not fetch rich order snapshot for {order_code}: {exc}")

        if not to_email:
            to_email = settings.MAIL_USERNAME

        frontend_url = settings.FRONTEND_URL or "http://localhost:3000"
        tracking_url = f"{frontend_url}/track?code={order_code}&phone={customer_phone}"

        # Build items HTML rows
        items_html = ""
        if items_list:
            for it in items_list:
                name = it.get("cake_name") or "Artisanal Signature Cake"
                qty = it.get("quantity") or 1
                price = float(it.get("price_at_purchase") or 0)
                sub = price * qty
                size = f'{it.get("selected_size_cm")}cm' if it.get("selected_size_cm") else ""
                frosting = it.get("frosting_color") or ""
                lettering = f'Piped Inscription: "{it.get("lettering_text")}"' if it.get("lettering_text") else ""

                details = " • ".join(filter(None, [size, frosting, lettering]))
                details_markup = f'<p style="margin: 4px 0 0; color: #71594D; font-size: 12px; font-style: italic;">{details}</p>' if details else ""

                items_html += f"""
                <tr style="border-bottom: 1px solid #F2ECE4;">
                    <td style="padding: 14px 12px; vertical-align: top;">
                        <p style="margin: 0; font-weight: 600; color: #4C0816; font-size: 14px;">{name}</p>
                        {details_markup}
                    </td>
                    <td style="padding: 14px 12px; text-align: center; vertical-align: top; color: #544243; font-size: 13px;">
                        &times;{qty}
                    </td>
                    <td style="padding: 14px 12px; text-align: right; vertical-align: top; font-weight: 600; color: #4C0816; font-size: 14px; white-space: nowrap;">
                        {sub:,.0f} VND
                    </td>
                </tr>
                """
        elif blueprint_info:
            bp_prompt = blueprint_info.get("prompt_text") or "Bespoke Custom AI Cake"
            bp_name = (bp_prompt[:50] + "...") if len(bp_prompt) > 50 else bp_prompt
            bp_tier = f"{blueprint_info.get('tiers')} Tiers" if blueprint_info.get('tiers') else "1 Tier"
            bp_dia = f"{float(blueprint_info.get('diameter_cm', 20)):.0f}cm" if blueprint_info.get('diameter_cm') else ""
            bp_flavor = blueprint_info.get("sponge_flavor") or ""
            bp_decor = blueprint_info.get("frosting_color") or ""

            spec = " • ".join(filter(None, [bp_tier, bp_dia, bp_flavor]))
            decor_markup = f'<p style="margin: 4px 0 0; color: #71594D; font-size: 12px;">Frosting: {bp_decor}</p>' if bp_decor else ""

            items_html = f"""
            <tr style="border-bottom: 1px solid #F2ECE4;">
                <td style="padding: 14px 12px; vertical-align: top;">
                    <p style="margin: 0; font-weight: 600; color: #4C0816; font-size: 14px;">{bp_name}</p>
                    <p style="margin: 4px 0 0; color: #71594D; font-size: 12px;">{spec}</p>
                    {decor_markup}
                </td>
                <td style="padding: 14px 12px; text-align: center; vertical-align: top; color: #544243; font-size: 13px;">
                    &times;1
                </td>
                <td style="padding: 14px 12px; text-align: right; vertical-align: top; font-weight: 600; color: #4C0816; font-size: 14px; white-space: nowrap;">
                    {cake_revenue:,.0f} VND
                </td>
            </tr>
            """
        else:
            items_html = f"""
            <tr style="border-bottom: 1px solid #F2ECE4;">
                <td style="padding: 14px 12px; vertical-align: top;">
                    <p style="margin: 0; font-weight: 600; color: #4C0816; font-size: 14px;">{order_code}</p>
                    <p style="margin: 4px 0 0; color: #71594D; font-size: 12px;">Bespoke handcrafted atelier commission</p>
                </td>
                <td style="padding: 14px 12px; text-align: center; vertical-align: top; color: #544243; font-size: 13px;">
                    &times;1
                </td>
                <td style="padding: 14px 12px; text-align: right; vertical-align: top; font-weight: 600; color: #4C0816; font-size: 14px; white-space: nowrap;">
                    {final_total:,.0f} VND
                </td>
            </tr>
            """

        discount_row = f"""
        <tr>
            <td style="padding: 6px 12px; color: #2D6A4F; font-size: 13px;">Voucher Privilege:</td>
            <td style="padding: 6px 12px; text-align: right; color: #2D6A4F; font-size: 13px; font-weight: 600;">-{discount_amount:,.0f} VND</td>
        </tr>
        """ if discount_amount > 0 else ""

        shipping_display = f"{shipping_fee:,.0f} VND" if shipping_fee > 0 else "Complimentary (0 VND)"
        fulfillment_badge = "Home Delivery" if "DELIVERY" in fulfillment_type.upper() else "Atelier Counter Pickup"

        subject = f"Order Receipt & Confirmation #{order_code} — CustomCakeAI Atelier"

        html_body = f"""
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>{subject}</title>
        </head>
        <body style="margin: 0; padding: 24px 12px; background-color: #FFF8F4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #280006;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 620px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #EAE2D5; border-radius: 18px; overflow: hidden; box-shadow: 0 6px 24px rgba(76, 8, 22, 0.08);">
                <!-- BRAND ATELIER HEADER -->
                <tr>
                    <td style="background-color: #4C0816; padding: 32px 32px 28px; text-align: center;">
                        <h1 style="margin: 0; color: #FFF8F4; font-size: 26px; font-weight: 700; letter-spacing: 1.5px;">CustomCakeAI</h1>
                        <p style="margin: 6px 0 0; color: #C9A45C; font-size: 12px; text-transform: uppercase; letter-spacing: 2.5px; font-weight: 600;">Haute Confectionery Atelier &bull; Da Nang</p>
                    </td>
                </tr>

                <!-- THANK YOU & INTRO BANNER -->
                <tr>
                    <td style="padding: 32px 32px 20px;">
                        <div style="display: inline-block; background-color: #E8F5E9; color: #2E7D32; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; padding: 4px 12px; border-radius: 50px; margin-bottom: 14px; border: 1px solid #A5D6A7;">
                            ✓ Payment Settled &bull; Queued for Production
                        </div>
                        <h2 style="margin: 0 0 12px; color: #4C0816; font-size: 22px; font-weight: 700;">
                            Thank you for your order, {customer_name}!
                        </h2>
                        <p style="margin: 0 0 20px; color: #544243; font-size: 14px; line-height: 1.6;">
                            We have received your payment via VietQR instant banking transfer. Your bespoke cake commission has been entered into our atelier register and is now in line for master artisan review.
                        </p>

                        <!-- ORDER DETAILS CARD -->
                        <div style="background-color: #FFFDF9; border: 1px solid #EAE2D5; border-radius: 12px; padding: 18px 20px; margin-bottom: 24px;">
                            <table width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="padding: 4px 0; color: #71594D; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">Order Reference Code</td>
                                    <td style="padding: 4px 0; text-align: right; font-family: 'Courier New', Courier, monospace; font-size: 16px; font-weight: 800; color: #4C0816;">
                                        {order_code}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 4px 0; color: #71594D; font-size: 13px;">Placed On:</td>
                                    <td style="padding: 4px 0; text-align: right; color: #544243; font-size: 13px; font-weight: 500;">
                                        {order_date_str or "Just now"}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 4px 0; color: #71594D; font-size: 13px;">Target Due Time:</td>
                                    <td style="padding: 4px 0; text-align: right; color: #4C0816; font-size: 13px; font-weight: 700;">
                                        {due_time_str}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 4px 0; color: #71594D; font-size: 13px;">Contact Phone:</td>
                                    <td style="padding: 4px 0; text-align: right; color: #544243; font-size: 13px; font-weight: 600;">
                                        {customer_phone or "On File"}
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 4px 0; color: #71594D; font-size: 13px;">Fulfillment Type:</td>
                                    <td style="padding: 4px 0; text-align: right; color: #544243; font-size: 13px; font-weight: 600;">
                                        {fulfillment_badge}
                                    </td>
                                </tr>
                                {f'<tr><td style="padding: 4px 0; color: #71594D; font-size: 13px; vertical-align: top;">Destination:</td><td style="padding: 4px 0; text-align: right; color: #544243; font-size: 12px; line-height: 1.4;">{delivery_address}</td></tr>' if delivery_address else ''}
                            </table>
                        </div>

                        <!-- ITEMIZED ITEMS TABLE -->
                        <h3 style="margin: 0 0 12px; color: #4C0816; font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">
                            Commissioned Confectionery
                        </h3>
                        <table width="100%" cellspacing="0" cellpadding="0" style="border-collapse: collapse; margin-bottom: 20px;">
                            <thead>
                                <tr style="background-color: #F9F2EE; border-bottom: 2px solid #EAE2D5;">
                                    <th style="padding: 10px 12px; text-align: left; color: #4C0816; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Item &amp; Specifications</th>
                                    <th style="padding: 10px 12px; text-align: center; color: #4C0816; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; width: 50px;">Qty</th>
                                    <th style="padding: 10px 12px; text-align: right; color: #4C0816; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; width: 110px;">Subtotal</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items_html}
                            </tbody>
                        </table>

                        <!-- FINANCIAL SUMMARY LEDGER -->
                        <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 28px;">
                            <tr>
                                <td style="padding: 6px 12px; color: #71594D; font-size: 13px;">Cake Subtotal:</td>
                                <td style="padding: 6px 12px; text-align: right; color: #544243; font-size: 13px; font-weight: 600;">{cake_revenue:,.0f} VND</td>
                            </tr>
                            <tr>
                                <td style="padding: 6px 12px; color: #71594D; font-size: 13px;">Delivery Dispatch:</td>
                                <td style="padding: 6px 12px; text-align: right; color: #544243; font-size: 13px; font-weight: 600;">{shipping_display}</td>
                            </tr>
                            {discount_row}
                            <tr style="border-top: 2px solid #EAE2D5;">
                                <td style="padding: 12px 12px 4px; color: #4C0816; font-size: 16px; font-weight: 800;">Grand Total Paid:</td>
                                <td style="padding: 12px 12px 4px; text-align: right; color: #4C0816; font-size: 18px; font-weight: 800; color: #BA1A1A;">
                                    {final_total:,.0f} VND
                                </td>
                            </tr>
                        </table>

                        <!-- NEXT MILESTONE & TRACKING BUTTON -->
                        <div style="background-color: #FFF8F4; border-left: 4px solid #C9A45C; border-radius: 4px; padding: 16px 18px; margin-bottom: 28px;">
                            <p style="margin: 0 0 6px; color: #4C0816; font-size: 13px; font-weight: 700;">
                                Human-in-the-Loop Production Guarantee:
                            </p>
                            <p style="margin: 0; color: #71594D; font-size: 12px; line-height: 1.5;">
                                Our Sales &amp; Quality Staff (NV-BH) is actively reviewing the structural physics and ingredient balance before authorizing the hearth deck oven schedule.
                            </p>
                        </div>

                        <!-- CTA BUTTON -->
                        <div style="text-align: center; margin: 32px 0 16px;">
                            <a href="{tracking_url}" target="_blank" style="display: inline-block; background-color: #4C0816; color: #FFF8F4; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 40px; border-radius: 50px; box-shadow: 0 4px 14px rgba(76, 8, 22, 0.25);">
                                Track Your Order Live &rarr;
                            </a>
                            <p style="margin: 10px 0 0; color: #71594D; font-size: 11px;">
                                Live status, oven baking milestones, and dual QA photography
                            </p>
                        </div>
                    </td>
                </tr>

                <!-- ATELIER FOOTER -->
                <tr>
                    <td style="background-color: #F9F2EE; padding: 22px 32px; text-align: center; border-top: 1px solid #EAE2D5;">
                        <p style="margin: 0; color: #71594D; font-size: 12px; font-weight: 500;">
                            CustomCakeAI Atelier &bull; 439 Phan Chau Trinh, Hai Chau, Da Nang City
                        </p>
                        <p style="margin: 4px 0 0; color: #8C6926; font-size: 11px;">
                            Artisanal Haute Pâtisserie &bull; Concierge Hotline: 0774568612
                        </p>
                    </td>
                </tr>
            </table>
        </body>
        </html>
        """

        return cls.send_email(to_email, subject, html_body)
