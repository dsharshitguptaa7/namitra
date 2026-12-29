import time
from typing import Any

_CACHE: dict[str, tuple[float, Any]] = {}
DEFAULT_TTL_SECONDS = 60.0


def get_cached(key: str) -> Any | None:
    entry = _CACHE.get(key)
    if not entry:
        return None
    expires_at, value = entry
    if time.monotonic() > expires_at:
        _CACHE.pop(key, None)
        return None
    return value


def set_cached(key: str, value: Any, ttl: float = DEFAULT_TTL_SECONDS) -> Any:
    _CACHE[key] = (time.monotonic() + ttl, value)
    return value


def invalidate_public_cache() -> None:
    _CACHE.clear()
