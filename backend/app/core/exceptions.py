from flask import Flask
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 400,
        code: str = "BAD_REQUEST",
        details: dict | list | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(ApiError)
    def handle_api_error(exc: ApiError):
        payload: dict = {
            "status": "error",
            "code": exc.code,
            "message": exc.message,
        }
        if exc.details is not None:
            payload["details"] = exc.details
        return payload, exc.status_code

    @app.errorhandler(HTTPException)
    def handle_http_exception(exc: HTTPException):
        return {
            "status": "error",
            "code": f"HTTP_{exc.code}",
            "message": exc.description or "Yêu cầu không hợp lệ.",
        }, exc.code or 400

    @app.errorhandler(Exception)
    def handle_unexpected_error(exc: Exception):
        app.logger.exception("Lỗi hệ thống chưa được xử lý: %s", exc)
        return {
            "status": "error",
            "code": "INTERNAL_SERVER_ERROR",
            "message": "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
        }, 500
