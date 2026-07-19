import smtplib
from email.message import EmailMessage
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import List, Optional, Union
import os
import logging

logger = logging.getLogger(__name__)

class EmailSender:
    def __init__(self):
        # Configure these with environment variables preferably
        self.smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
        self.smtp_port = int(os.getenv("SMTP_PORT", 587))
        self.smtp_user = os.getenv("SMTP_USER", "your_email@gmail.com")
        self.smtp_password = os.getenv("SMTP_PASSWORD", "your_app_password")
        self.sender_email = os.getenv("SENDER_EMAIL", self.smtp_user)

    def send_email(
        self,
        to_email: Union[str, List[str]],
        subject: str,
        body: str,
        is_html: bool = False,
        cc: Optional[Union[str, List[str]]] = None,
        bcc: Optional[Union[str, List[str]]] = None,
    ) -> bool:
        """
        Sends an email using the configured SMTP server.
        
        :param to_email: A single email string or a list of emails to send to.
        :param subject: The subject of the email.
        :param body: The content of the email.
        :param is_html: Whether the body should be parsed as HTML.
        :param cc: A single email string or a list of emails to CC.
        :param bcc: A single email string or a list of emails to BCC (useful for sending to multiple users without them seeing each other).
        """
        msg = MIMEMultipart("alternative") if is_html else EmailMessage()
        
        msg["Subject"] = subject
        msg["From"] = self.sender_email

        if isinstance(to_email, list):
            msg["To"] = ", ".join(to_email)
        else:
            msg["To"] = to_email

        if cc:
            msg["Cc"] = ", ".join(cc) if isinstance(cc, list) else cc
            
        if bcc:
            # BCC is not added to the message headers usually (so recipients don't see it),
            # but we need it for the sendmail envelope.
            pass

        if is_html:
            msg.attach(MIMEText(body, "html"))
        else:
            if isinstance(msg, EmailMessage):
                msg.set_content(body)
            else:
                msg.attach(MIMEText(body, "plain"))

        # Gather all recipient addresses for the envelope
        recipients = to_email if isinstance(to_email, list) else [to_email]
        if cc:
            recipients += cc if isinstance(cc, list) else [cc]
        if bcc:
            recipients += bcc if isinstance(bcc, list) else [bcc]

        try:
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_user, self.smtp_password)
                server.send_message(msg, from_addr=self.sender_email, to_addrs=recipients)
                logger.info(f"Email sent successfully to {recipients}")
                return True
        except Exception as e:
            logger.error(f"Failed to send email: {e}")
            return False

# Export an instance to be easily imported and used throughout the app
email_service = EmailSender()
