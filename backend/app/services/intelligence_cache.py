"""Caching, SSRF-safe external lookup guards, and provenance records."""

import asyncio
import logging
import socket
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple
from urllib.parse import urlparse

import dns.resolver
import httpx

from app.core.config import Settings
from app.schemas.analysis import DataSourceRecord
from app.utils.validators import is_public_ip, validate_application_url

logger = logging.getLogger("ai_jobguard.services.intelligence_cache")

_RESERVED_TEST_DOMAINS = (
    "example.com",
    "example.org",
    "example.net",
    "localhost",
    "invalid",
    "test",
)


def is_synthetic_demo_domain(domain: Optional[str]) -> bool:
    """Return True if domain belongs to documentation/synthetic test ranges."""
    if not domain:
        return True
    cleaned = domain.lower().strip().rstrip(".")
    return any(
        cleaned == reserved or cleaned.endswith(f".{reserved}")
        for reserved in _RESERVED_TEST_DOMAINS
    )


@dataclass
class _CacheEntry:
    value: Any
    expires_at: float


class AsyncTTLCache:
    """Bounded async in-memory cache with TTL expiry."""

    def __init__(self, max_entries: int = 512) -> None:
        self.max_entries = max_entries
        self._store: Dict[str, _CacheEntry] = {}
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> Optional[Any]:
        now = time.monotonic()
        async with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            if entry.expires_at <= now:
                self._store.pop(key, None)
                return None
            return entry.value

    async def set(self, key: str, value: Any, ttl_seconds: int) -> None:
        expires_at = time.monotonic() + max(1, ttl_seconds)
        async with self._lock:
            if len(self._store) >= self.max_entries:
                oldest_key = next(iter(self._store))
                self._store.pop(oldest_key, None)
            self._store[key] = _CacheEntry(value=value, expires_at=expires_at)


class IntelligenceVerificationClient:
    """Performs opt-in, SSRF-safe public DNS/HTTP verification with TTL caching."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._cache = AsyncTTLCache(max_entries=512)
        self._semaphore = asyncio.Semaphore(settings.VERIFICATION_MAX_CONCURRENT_REQUESTS)

    async def check_domain_dns(self, domain: str) -> Tuple[bool, DataSourceRecord]:
        """Inspect public DNS A/MX records for a domain when external checks are enabled."""
        now = datetime.now(timezone.utc)
        normalized = domain.lower().strip().rstrip(".")
        cache_key = f"dns:{normalized}"

        cached = await self._cache.get(cache_key)
        if cached is not None:
            has_records, record = cached
            return has_records, record

        if is_synthetic_demo_domain(normalized):
            rec = DataSourceRecord(
                source_name="Public DNS (A / MX Lookup)",
                retrieved_at=now,
                verification_status="unverified",
                freshness="skipped (synthetic/reserved domain)",
                notes=f"Domain '{normalized}' is a reserved documentation/example domain.",
            )
            return False, rec

        if not self.settings.ENABLE_EXTERNAL_VERIFICATION:
            rec = DataSourceRecord(
                source_name="Public DNS (A / MX Lookup)",
                retrieved_at=now,
                verification_status="unavailable",
                freshness="disabled (ENABLE_EXTERNAL_VERIFICATION=false)",
                notes="Live external DNS verification is disabled in current environment settings.",
            )
            return False, rec

        def _resolve_sync() -> Tuple[bool, bool]:
            resolver = dns.resolver.Resolver()
            resolver.lifetime = float(self.settings.EXTERNAL_HTTP_TIMEOUT_SECONDS)
            has_a = False
            has_mx = False
            try:
                answers = resolver.resolve(normalized, "A")
                has_a = len(answers) > 0
            except Exception:
                has_a = False
            try:
                mx_answers = resolver.resolve(normalized, "MX")
                has_mx = len(mx_answers) > 0
            except Exception:
                has_mx = False
            return has_a, has_mx

        async with self._semaphore:
            try:
                has_a, has_mx = await asyncio.wait_for(
                    asyncio.to_thread(_resolve_sync),
                    timeout=self.settings.EXTERNAL_HTTP_TIMEOUT_SECONDS + 0.5,
                )
                has_any = has_a or has_mx
                rec = DataSourceRecord(
                    source_name="Public DNS (A / MX Lookup)",
                    retrieved_at=now,
                    verification_status="verified" if has_any else "unverified",
                    freshness=f"live lookup (cached {self.settings.VERIFICATION_CACHE_TTL_SECONDS // 60}m)",
                    notes=(
                        f"DNS records observed for '{normalized}' (A={has_a}, MX={has_mx})."
                        if has_any
                        else f"No public DNS A or MX records resolved for '{normalized}'."
                    ),
                )
                await self._cache.set(
                    cache_key, (has_any, rec), self.settings.VERIFICATION_CACHE_TTL_SECONDS
                )
                return has_any, rec
            except Exception as exc:
                logger.debug("DNS verification unavailable for %s: %s", normalized, type(exc).__name__)
                rec = DataSourceRecord(
                    source_name="Public DNS (A / MX Lookup)",
                    retrieved_at=now,
                    verification_status="unavailable",
                    freshness="lookup timed out or blocked",
                    notes=f"DNS resolution unavailable ({type(exc).__name__}).",
                )
                return False, rec

    async def check_public_website(self, url: str) -> Tuple[bool, DataSourceRecord]:
        """Safely verify HTTPS/HTTP reachability of a supplied URL with SSRF protection."""
        now = datetime.now(timezone.utc)
        try:
            validated = validate_application_url(url)
        except ValueError as exc:
            return False, DataSourceRecord(
                source_name="Public Website HTTP Check",
                source_url=None,
                retrieved_at=now,
                verification_status="inconsistent",
                freshness="rejected by SSRF guard",
                notes=str(exc),
            )

        if not validated:
            return False, DataSourceRecord(
                source_name="Public Website HTTP Check",
                retrieved_at=now,
                verification_status="unverified",
                freshness="not provided",
            )

        parsed = urlparse(validated)
        hostname = (parsed.hostname or "").lower().rstrip(".")
        cache_key = f"http:{hostname}:{parsed.scheme}"
        cached = await self._cache.get(cache_key)
        if cached is not None:
            return cached

        if is_synthetic_demo_domain(hostname):
            rec = DataSourceRecord(
                source_name="Public Website HTTP Check",
                source_url=validated,
                retrieved_at=now,
                verification_status="unverified",
                freshness="skipped (synthetic/reserved domain)",
                notes="Synthetic/example URL was not probed externally.",
            )
            return False, rec

        if not self.settings.ENABLE_EXTERNAL_VERIFICATION:
            rec = DataSourceRecord(
                source_name="Public Website HTTP Check",
                source_url=validated,
                retrieved_at=now,
                verification_status="unavailable",
                freshness="disabled (ENABLE_EXTERNAL_VERIFICATION=false)",
                notes="External website probing is disabled in current environment settings.",
            )
            return False, rec

        async with self._semaphore:
            try:
                addr_info = await asyncio.to_thread(
                    socket.getaddrinfo,
                    hostname,
                    parsed.port or (443 if parsed.scheme == "https" else 80),
                    type=socket.SOCK_STREAM,
                )
                ips = [info[4][0] for info in addr_info if info[4]]
                if not ips or any(not is_public_ip(ip) for ip in ips):
                    rec = DataSourceRecord(
                        source_name="Public Website HTTP Check",
                        source_url=validated,
                        retrieved_at=now,
                        verification_status="inconsistent",
                        freshness="blocked by SSRF IP check",
                        notes="Target resolved to non-public or unresolvable IP space.",
                    )
                    return False, rec

                async with httpx.AsyncClient(
                    timeout=self.settings.EXTERNAL_HTTP_TIMEOUT_SECONDS,
                    follow_redirects=False,
                    headers={"User-Agent": "JobSentinelAI-Verification/1.0"},
                ) as client:
                    resp = await client.head(validated)
                    reachable = 200 <= resp.status_code < 400
                    rec = DataSourceRecord(
                        source_name="Public Website HTTP Check",
                        source_url=validated,
                        retrieved_at=now,
                        verification_status="verified" if reachable else "unverified",
                        freshness=f"live lookup (cached {self.settings.VERIFICATION_CACHE_TTL_SECONDS // 60}m)",
                        notes=f"HTTP HEAD returned status {resp.status_code}.",
                    )
                    await self._cache.set(
                        cache_key,
                        (reachable, rec),
                        self.settings.VERIFICATION_CACHE_TTL_SECONDS,
                    )
                    return reachable, rec
            except Exception as exc:
                logger.debug("HTTP check unavailable for %s: %s", hostname, type(exc).__name__)
                rec = DataSourceRecord(
                    source_name="Public Website HTTP Check",
                    source_url=validated,
                    retrieved_at=now,
                    verification_status="unavailable",
                    freshness="request failed or timed out",
                    notes=f"Website reachability could not be verified ({type(exc).__name__}).",
                )
                return False, rec

