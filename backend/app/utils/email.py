# app/utils/email.py

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SENDER_EMAIL = "your-email@gmail.com"
SENDER_PASSWORD = "your-app-password"  # Use an App Password for Gmail


def send_welcome_email(recipient_email: str, username: str):
    """
    Sends a welcome email to the newly registered user.
    """
    subject = "Welcome to RiseUp AI!"
    body = f"""
    Hello {username},

    Welcome to RiseUp AI! We’re excited to have you on board.

    Regards,
    RiseUp AI Team
    """

    msg = MIMEMultipart()
    msg["From"] = SENDER_EMAIL
    msg["To"] = recipient_email
    msg["Subject"] = subject
    msg.attach(MIMEText(body, "plain"))

    try:
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.starttls()
            server.login(SENDER_EMAIL, SENDER_PASSWORD)
            server.sendmail(SENDER_EMAIL, recipient_email, msg.as_string())
        print(f"✅ Welcome email sent to {recipient_email}")
    except Exception as e:
        print(f"❌ Failed to send email: {e}")
