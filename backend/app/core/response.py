from typing import Any


def success_response(
    data: Any = None,
    message: str = "Thành công",
    status_code: int = 200,
    meta: dict | None = None,
):
    payload: dict[str, Any] = {
        "status": "success",
        "message": message,
        "data": data,
    }
    if meta is not None:
        payload["meta"] = meta
    return payload, status_code
