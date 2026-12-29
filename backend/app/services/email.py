import httpx
from app.config import get_settings

BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email'


async def send_transactional_email(
    to_email: str,
    to_name: str,
    subject: str,
    html_content: str,
) -> dict:
    """Send a transactional email via Brevo v3 REST API."""
    settings = get_settings()
    if not settings.brevo_api_key:
        return {'status': 'skipped', 'reason': 'BREVO_API_KEY not configured'}

    payload = {
        'sender': {'name': settings.brevo_sender_name, 'email': settings.brevo_sender_email},
        'to': [{'email': to_email, 'name': to_name}],
        'subject': subject,
        'htmlContent': html_content,
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            BREVO_API_URL,
            json=payload,
            headers={
                'api-key': settings.brevo_api_key,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
        )
        response.raise_for_status()
        return response.json()
