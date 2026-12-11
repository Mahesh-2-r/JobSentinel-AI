"""Security middleware, headers, request logging, runtime metrics, and safe exception handlers."""

import logging
import time
from collections import deque
from datetime import datetime, timezone
from threading import Lock
from typing import Any, Callable, Deque, Dict, List

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

_HTTP_413 = getattr(status, "HTTP_413_CONTENT_TOO_LARGE", 413)
_HTTP_422 = getattr(status, "HTTP_422_UNPROCESSABLE_CONTENT", 422)

logger = logging.getLogger("ai_jobguard.security")
req_logger = logging.getLogger("ai_jobguard.requests")


class _RuntimeRequestMetrics:
    """Thread-safe in-memory telemetry tracker for genuine backend API health."""

    def __init__(self) -> None:
        self._lock = Lock()
        self.started_at = datetime.now(timezone.utc)
        self.total_requests: int = 0
        self.failed_requests: int = 0
        self.latencies_ms: Deque[float] = deque(maxlen=250)
        self.recent_errors: Deque[Dict[str, Any]] = deque(maxlen=15)

    def record(self, method: str, path: str, status_code: int, elapsed_ms: float) -> None:
        with self._lock:
            self.total_requests += 1
            self.latencies_ms.append(round(elapsed_ms, 2))
            if status_code >= 400:
                self.failed_requests += 1
                self.recent_errors.appendleft(
                    {
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                        "method": method,
                        "path": path,
                        "status_code": status_code,
                        "latency_ms": round(elapsed_ms, 2),
                    }
                )

    def snapshot(self) -> Dict[str, Any]:
        with self._lock:
            lats = sorted(self.latencies_ms)
            count = len(lats)
            avg_ms = round(sum(lats) / count, 2) if count else 0.0
            p95_ms = lats[min(count - 1, int(count * 0.95))] if count else 0.0
            error_rate = (
                round((self.failed_requests / self.total_requests) * 100.0, 2)
                if self.total_requests
                else 0.0
            )
            return {
                "started_at": self.started_at.isoformat(),
                "total_requests": self.total_requests,
                "failed_requests": self.failed_requests,
                "error_rate_pct": error_rate,
                "avg_response_ms": avg_ms,
                "p95_response_ms": round(p95_ms, 2),
                "recent_errors": list(self.recent_errors),
            }


runtime_metrics = _RuntimeRequestMetrics()


class RequestSizeLimitMiddleware:
    """ASGI middleware enforcing a hard limit on incoming request body size."""

    def __init__(self, app: ASGIApp, max_bytes: int = 1_048_576) -> None:
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers = dict(scope.get("headers", []))
        content_length_raw = headers.get(b"content-length")
        if content_length_raw is not None:
            try:
                content_length = int(content_length_raw.decode("ascii"))
                if content_length > self.max_bytes:
                    response = JSONResponse(
                        status_code=_HTTP_413,
                        content={
                            "error": "payload_too_large",
                            "detail": (
                                f"Request body exceeds maximum allowed size of "
                                f"{self.max_bytes} bytes."
                            ),
                        },
                    )
                    await response(scope, receive, send)
                    return
            except ValueError:
                response = JSONResponse(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    content={
                        "error": "invalid_content_length",
                        "detail": "Invalid Content-Length header.",
                    },
                )
                await response(scope, receive, send)
                return

        received_bytes = 0

        async def limited_receive() -> Message:
            nonlocal received_bytes
            message = await receive()
            if message["type"] == "http.request":
                body = message.get("body", b"")
                received_bytes += len(body)
                if received_bytes > self.max_bytes:
                    raise _PayloadTooLargeError()
            return message

        try:
            await self.app(scope, limited_receive, send)
        except _PayloadTooLargeError:
            response = JSONResponse(
                status_code=_HTTP_413,
                content={
                    "error": "payload_too_large",
                    "detail": (
                        f"Request body exceeds maximum allowed size of "
                        f"{self.max_bytes} bytes."
                    ),
                },
            )
            await response(scope, receive, send)


class _PayloadTooLargeError(Exception):
    """Internal sentinel raised when streamed request body exceeds limit."""


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log structured HTTP method, path, status, duration and update runtime metrics."""

    async def dispatch(self, request: Request, call_next: Callable):
        start = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        runtime_metrics.record(
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
        )
        req_logger.info(
            "%s %s -> %s (%.1f ms)",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
        )
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach baseline HTTP security headers to all API responses."""

    async def dispatch(self, request: Request, call_next: Callable):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=()")
        if request.url.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        return response


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers that never leak internal stack traces."""

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = []
        for err in exc.errors():
            loc = ".".join(str(part) for part in err.get("loc", []))
            sanitized_errors.append(
                {
                    "field": loc,
                    "message": err.get("msg", "Invalid input."),
                    "type": err.get("type", "validation_error"),
                }
            )
        logger.warning(
            "Validation failed at %s %s (%d error(s))",
            request.method,
            request.url.path,
            len(sanitized_errors),
        )
        return JSONResponse(
            status_code=_HTTP_422,
            content={
                "error": "validation_error",
                "detail": "Request validation failed.",
                "errors": sanitized_errors,
            },
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(
        request: Request, exc: HTTPException
    ) -> JSONResponse:
        logger.warning(
            "HTTP %s at %s %s: %s",
            exc.status_code,
            request.method,
            request.url.path,
            exc.detail if isinstance(exc.detail, str) else "Request failed.",
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": "http_error",
                "detail": exc.detail if isinstance(exc.detail, str) else "Request failed.",
            },
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.exception("Unhandled server exception at %s", request.url.path)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": "internal_server_error",
                "detail": "An unexpected internal error occurred. Please try again later.",
            },
        )
