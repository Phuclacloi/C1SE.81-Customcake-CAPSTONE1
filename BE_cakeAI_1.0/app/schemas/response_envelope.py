from typing import Generic, TypeVar, Optional, Any
from pydantic import BaseModel

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standardized CustomCakeAI JSON Envelope (Status 1: Success, Status 0: Error)."""
    status: int = 1
    message: str = "Operation completed successfully"
    data: Optional[T] = None
    errors: Optional[Any] = None

    @classmethod
    def success(cls, data: Any = None, message: str = "Success") -> "ApiResponse":
        return cls(status=1, message=message, data=data, errors=None)

    @classmethod
    def error(cls, message: str = "Error", errors: Any = None) -> "ApiResponse":
        return cls(status=0, message=message, data=None, errors=errors)
