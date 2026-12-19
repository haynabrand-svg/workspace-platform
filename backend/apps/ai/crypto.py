from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured


def _fernet():
    key = getattr(settings, "AI_CREDENTIAL_ENCRYPTION_KEY", "").strip()
    if not key:
        raise ImproperlyConfigured("AI_CREDENTIAL_ENCRYPTION_KEY is required before provider credentials can be stored.")
    try:
        return Fernet(key.encode("ascii"))
    except (ValueError, UnicodeEncodeError) as exc:
        raise ImproperlyConfigured("AI_CREDENTIAL_ENCRYPTION_KEY must be a valid Fernet key.") from exc


def encrypt_api_key(value: str) -> str:
    return _fernet().encrypt(value.encode("utf-8")).decode("ascii")


def decrypt_api_key(value: str) -> str:
    try:
        return _fernet().decrypt(value.encode("ascii")).decode("utf-8")
    except (InvalidToken, ValueError, UnicodeEncodeError) as exc:
        raise ImproperlyConfigured("Stored provider credential could not be decrypted. Check the encryption key.") from exc
