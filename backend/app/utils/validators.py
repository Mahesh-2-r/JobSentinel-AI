"""Input sanitization, email/URL validation, and SSRF protection helpers."""

import ipaddress
import re
import socket
from typing import Any, Dict, Optional
from urllib.parse import urlparse

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_MULTI_SPACE_RE = re.compile(r"[ \t]+")
_EMAIL_RE = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)

_BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "ip6-localhost",
    "ip6-loopback",
    "metadata.google.internal",
    "metadata",
}

_BLOCKED_SUFFIXES = (".local", ".internal", ".localhost", ".arpa", ".home.arpa")


def sanitize_text(
    value: Optional[str],
    *,
    preserve_newlines: bool = False,
    max_length: Optional[int] = None,
) -> Optional[str]:
    """Strip unsafe control characters and normalize whitespace without altering meaning."""
    if value is None:
        return None
    cleaned = _CONTROL_CHARS_RE.sub("", value)
    if preserve_newlines:
        lines = [_MULTI_SPACE_RE.sub(" ", line).strip() for line in cleaned.splitlines()]
        cleaned = "\n".join(lines).strip()
    else:
        cleaned = _MULTI_SPACE_RE.sub(" ", cleaned).strip()

    if not cleaned:
        return None
    if max_length is not None and len(cleaned) > max_length:
        cleaned = cleaned[:max_length].rstrip()
    return cleaned


def validate_email_format(email: Optional[str]) -> Optional[str]:
    """Validate and normalize an email address, returning None for blank inputs."""
    cleaned = sanitize_text(email, preserve_newlines=False, max_length=254)
    if cleaned is None:
        return None
    if not _EMAIL_RE.match(cleaned):
        raise ValueError("Invalid email address format.")
    local_part, domain = cleaned.rsplit("@", 1)
    if len(local_part) > 64 or ".." in domain:
        raise ValueError("Invalid email address format.")
    return f"{local_part}@{domain.lower()}"


def is_public_ip(ip_str: str) -> bool:
    """Return True only if ip_str is a globally routable public IP address."""
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    return not (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_application_url(url: Optional[str]) -> Optional[str]:
    """Validate an application URL syntactically and enforce static SSRF guardrails.

    Note: This function NEVER performs network requests or fetches the URL.
    """
    cleaned = sanitize_text(url, preserve_newlines=False, max_length=2048)
    if cleaned is None:
        return None

    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in {"http", "https"}:
        raise ValueError("Application URL must use http or https scheme.")
    if not parsed.netloc or not parsed.hostname:
        raise ValueError("Application URL must include a valid hostname.")
    if parsed.username or parsed.password:
        raise ValueError("Application URL must not contain embedded credentials.")

    hostname = parsed.hostname.lower().rstrip(".")
    if hostname in _BLOCKED_HOSTNAMES or any(
        hostname.endswith(suffix) for suffix in _BLOCKED_SUFFIXES
    ):
        raise ValueError("Application URL hostname is not permitted.")

    # Reject private, loopback, link-local, and reserved IP literals
    try:
        ipaddress.ip_address(hostname)
    except ValueError:
        # Domain name: require at least one dot for a public FQDN
        if "." not in hostname:
            raise ValueError("Application URL must contain a valid public domain.")
    else:
        if not is_public_ip(hostname):
            raise ValueError("Application URL cannot target private or local IP addresses.")

    return cleaned


def verify_url_safety_for_future_fetch(url: str) -> Dict[str, Any]:
    """Perform pre-fetch SSRF validation including DNS resolution check.

    This helper is intended ONLY for an explicit, opt-in URL verification workflow
    and is never invoked automatically during job analysis.
    """
    validated = validate_application_url(url)
    if validated is None:
        return {"safe": False, "reason": "Empty URL."}

    parsed = urlparse(validated)
    hostname = parsed.hostname
    if not hostname:
        return {"safe": False, "reason": "Missing hostname."}

    try:
        addr_info = socket.getaddrinfo(hostname, parsed.port or 443, type=socket.SOCK_STREAM)
    except socket.gaierror:
        return {
            "safe": False,
            "url": validated,
            "reason": "Hostname could not be resolved.",
            "resolved_ips": [],
        }

    resolved_ips = sorted({info[4][0] for info in addr_info if info[4]})
    unsafe_ips = [ip for ip in resolved_ips if not is_public_ip(ip)]
    if unsafe_ips:
        return {
            "safe": False,
            "url": validated,
            "reason": "Resolved IP address falls within a restricted/private range.",
            "resolved_ips": resolved_ips,
        }

    return {
        "safe": True,
        "url": validated,
        "resolved_ips": resolved_ips,
    }


def extract_email_domain(email: Optional[str]) -> Optional[str]:
    """Return lowercase domain part of an email address if present."""
    if not email or "@" not in email:
        return None
    return email.rsplit("@", 1)[1].lower().strip()


def extract_url_domain(url: Optional[str]) -> Optional[str]:
    """Return lowercase hostname from a URL if present."""
    if not url:
        return None
    parsed = urlparse(url)
    return parsed.hostname.lower() if parsed.hostname else None

