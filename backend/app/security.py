"""
PixelClean Security and Session Isolation
Ensures assets, jobs, and exports cannot be accessed across different sessions.
"""
import hashlib
import re
import secrets
from fastapi import Header, Query, HTTPException, status
from app.config import SESSION_TOKEN_SALT


def generate_session_token() -> str:
    """Generate an unguessable high-entropy session token for anonymous visitors."""
    return secrets.token_urlsafe(32)


def hash_session_token(token: str) -> str:
    """Hash the session token using SHA-256 with a salt before storing."""
    if not token:
        return ""
    hasher = hashlib.sha256()
    hasher.update((SESSION_TOKEN_SALT + token).encode("utf-8"))
    return hasher.hexdigest()


def verify_session(session_token: str, stored_hash: str) -> bool:
    """Safely verify session token against stored hash using constant-time comparison."""
    if not session_token or not stored_hash:
        return False
    computed_hash = hash_session_token(session_token)
    return secrets.compare_digest(computed_hash, stored_hash)


def sanitize_filename(filename: str) -> str:
    """
    Sanitize filename for display and metadata while preventing directory traversal.
    Never use user-provided filenames as filesystem storage paths.
    """
    if not filename:
        return "unnamed_image"
    # Remove path components
    clean = re.sub(r"[/\\]", "", filename)
    # Allow alphanumeric, underscore, dash, and dot
    clean = re.sub(r"[^\w\.-]", "_", clean).strip("._")
    return clean[:120] or "unnamed_image"


def get_current_session_token(
    x_session_token: str | None = Header(None),
    token: str | None = Query(None),
) -> str:
    """Dependency to extract and require a valid session token from header or query param."""
    tok = x_session_token or token
    if not tok or len(tok.strip()) < 16:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Valid X-Session-Token header or ?token= query parameter is required.",
        )
    return tok.strip()

