import time
from collections.abc import Callable
from urllib.parse import urlsplit

import httpx

RETRIES = 4


class ApiError(RuntimeError):
    pass


def get(
    client: httpx.Client,
    url: str,
    params: dict | None = None,
    headers: dict | None = None,
    sleep: Callable[[float], None] = time.sleep,
) -> httpx.Response:
    """GET con reintentos. Los errores muestran solo la ruta: los parametros llevan claves."""
    path = urlsplit(url).path
    problem = ""
    for attempt in range(1, RETRIES + 1):
        try:
            response = client.get(url, params=params, headers=headers)
        except httpx.TransportError as error:
            problem = type(error).__name__
        else:
            if response.is_success:
                return response
            problem = f"HTTP {response.status_code}"
            if response.status_code != 429 and response.status_code < 500:
                break
        if attempt < RETRIES:
            sleep(2**attempt)
    raise ApiError(f"{path}: {problem}") from None
