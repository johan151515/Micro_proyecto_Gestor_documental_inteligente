import os
import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import HTTPException, Request, status


class RateLimiter:
    """
    Limitador de tasa por IP en ventana deslizante para proteger endpoints críticos
    de autenticación e inteligencia artificial contra fuerza bruta y abuso.
    """
    def __init__(self, max_requests: int, window_seconds: int, scope: str):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.scope = scope
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def __call__(self, request: Request) -> None:
        if os.environ.get("TESTING") == "True" or os.environ.get("PYTEST_CURRENT_TEST"):
            return

        client_ip = request.client.host if request.client else "unknown"
        key = f"{self.scope}:{client_ip}"
        now = time.monotonic()

        with self._lock:
            bucket = self._hits[key]
            cutoff = now - self.window_seconds
            while bucket and bucket[0] < cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Demasiadas solicitudes en '{self.scope}'. "
                        f"Espera {self.window_seconds} segundos antes de reintentar."
                    ),
                )
            bucket.append(now)

rate_limit_auth = RateLimiter(max_requests=20, window_seconds=60, scope="auth")
rate_limit_ai = RateLimiter(max_requests=30, window_seconds=60, scope="ai")
