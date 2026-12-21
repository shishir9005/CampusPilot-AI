"""Unified JSON exception handler for REST API responses."""
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        payload = {
            "error": {
                "detail": str(data["detail"]),
                "status": response.status_code,
            }
        }
    else:
        payload = {
            "error": data,
            "status": response.status_code,
        }
    response.data = payload
    return response
