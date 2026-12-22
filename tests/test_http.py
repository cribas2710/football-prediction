import httpx
import pytest

from futbol import http


def client(*responses):
    queue = list(responses)
    return httpx.Client(transport=httpx.MockTransport(lambda request: queue.pop(0)))


def test_reintenta_errores_temporales():
    waits = []
    c = client(httpx.Response(503), httpx.Response(429), httpx.Response(200, json={"ok": 1}))
    response = http.get(c, "https://api.test/x", sleep=waits.append)
    assert response.json() == {"ok": 1}
    assert waits == [2, 4]


def test_error_definitivo_no_reintenta():
    with pytest.raises(http.ApiError, match="401"):
        http.get(client(httpx.Response(401)), "https://api.test/x", sleep=lambda s: None)


def test_el_error_nunca_muestra_la_clave():
    """Los registros de GitHub Actions son publicos."""
    def fail(request):
        raise httpx.ConnectError(f"fallo en {request.url}")

    c = httpx.Client(transport=httpx.MockTransport(fail))
    with pytest.raises(http.ApiError) as error:
        http.get(c, "https://api.test/x", {"apiKey": "SECRETO"}, sleep=lambda s: None)
    assert "SECRETO" not in str(error.value)
    assert error.value.__suppress_context__
