"""Unit tests for input sanitization, email normalization, and SSRF guardrails."""

import pytest

from app.utils.validators import (
    extract_email_domain,
    extract_url_domain,
    is_public_ip,
    sanitize_text,
    validate_application_url,
    validate_email_format,
)


def test_sanitize_text_strips_control_chars_and_normalizes_whitespace() -> None:
    assert sanitize_text("  Hello\x00   World  ") == "Hello World"
    assert sanitize_text("   \n\t  ") is None
    assert sanitize_text("Line 1  \n  Line 2", preserve_newlines=True) == "Line 1\nLine 2"


def test_validate_email_format() -> None:
    assert validate_email_format("  HR@AcmeCloud.COM ") == "HR@acmecloud.com"
    assert validate_email_format("   ") is None
    with pytest.raises(ValueError):
        validate_email_format("invalid-email")


def test_validate_application_url_blocks_ssrf_targets() -> None:
    assert validate_application_url("https://acme.com/careers") == "https://acme.com/careers"
    for blocked in (
        "http://127.0.0.1:8080/admin",
        "http://localhost/internal",
        "http://169.254.169.254/latest/meta-data/",
        "ftp://acme.com/file",
    ):
        with pytest.raises(ValueError):
            validate_application_url(blocked)


def test_domain_and_ip_helpers() -> None:
    assert extract_email_domain("careers@Acme.IO") == "acme.io"
    assert extract_url_domain("https://jobs.Acme.IO/apply") == "jobs.acme.io"
    assert is_public_ip("8.8.8.8") is True
    assert is_public_ip("10.0.0.1") is False
