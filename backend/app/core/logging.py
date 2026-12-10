"""Logging configuration for the backend service."""

import logging


def configure_logging(level: int = logging.INFO) -> None:
    """Configure root logging format if no handlers are attached yet."""
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
