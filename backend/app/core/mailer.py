import smtplib
from email.message import EmailMessage

from flask import current_app

from app.core.exceptions import ApiError


def send_email_smtp(to_email: str, subject: str, body: str) -> None:
    host = (current_app.config.get("SMTP_HOST") or "").strip()
    port = int(current_app.config.get("SMTP_PORT") or 587)
    user = (current_app.config.get("SMTP_USER") or "").strip()
    password = (current_app.config.get("SMTP_PASSWORD") or "").strip()
    sender = (current_app.config.get("SMTP_FROM") or user).strip()
    use_tls = bool(current_app.config.get("SMTP_USE_TLS", True))

    if not host or not user or not password or not sender:
        raise ApiError(
            "Chưa cấu hình máy chủ SMTP (SMTP_HOST, SMTP_USER, SMTP_PASSWORD) trong .env.",
            status_code=503,
            code="SMTP_NOT_CONFIGURED",
        )

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = to_email
    msg.set_content(body, subtype="plain", charset="utf-8")

    try:
        with smtplib.SMTP(host, port, timeout=15) as server:
            if use_tls:
                server.starttls()
            server.login(user, password)
            server.send_message(msg)
    except (smtplib.SMTPException, OSError) as exc:
        raise ApiError(
            f"Gửi email qua SMTP thất bại: {exc}",
            status_code=502,
            code="SMTP_SEND_FAILED",
        ) from exc
