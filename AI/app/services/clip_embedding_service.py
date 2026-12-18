import asyncio
import base64
import binascii
import io
import logging
import math
import os
import threading
from typing import Any, Callable, Dict, Iterable, List, Optional, Sequence, Tuple
from urllib.parse import urljoin, urlsplit

import httpx
from PIL import Image, UnidentifiedImageError

logger = logging.getLogger("CustomCakeAI.AI.CLIPEmbedding")

CLIP_PROVIDER = "fastembed-onnx"
CLIP_IMAGE_MODEL_ID = "Qdrant/clip-ViT-B-32-vision"
CLIP_TEXT_MODEL_ID = "Qdrant/clip-ViT-B-32-text"
CLIP_DIM = 512
DEFAULT_MODEL_VERSION = "fastembed-0.9.1"

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
FETCH_TIMEOUT_SECONDS = 15.0
MAX_REDIRECTS = 2

_public_domain = os.getenv("PUBLIC_DOMAIN", "").strip().lower()
ALLOWED_IMAGE_ORIGINS: frozenset[Tuple[str, str, int]] = frozenset(
    {
        ("https", "lh3.googleusercontent.com", 443),
        ("https", "images.unsplash.com", 443),
        ("https", "customcakeai.store", 443),
        ("http", "127.0.0.1", 9000),
        ("http", "localhost", 9000),
        ("http", "minio", 9000),
    }
    | ({("https", _public_domain, 443)} if _public_domain else set())
)


class ClipValidationError(ValueError):
    """Raised when an embedding request fails input, size, or SSRF validation."""


class ClipFetchError(RuntimeError):
    """Raised when fetching a remote allowlisted image fails."""


class ClipFetchTimeoutError(ClipFetchError):
    """Raised when fetching a remote allowlisted image exceeds the timeout."""


def _resolve_model_version() -> str:
    try:
        import fastembed  # type: ignore

        ver = getattr(fastembed, "__version__", None)
        if ver:
            return f"fastembed-{ver}"
    except Exception:
        pass
    return DEFAULT_MODEL_VERSION


def validate_image_url(url: str) -> str:
    """Validate URL format and enforce the strict SSRF origin allowlist."""
    if not isinstance(url, str) or not url.strip():
        raise ClipValidationError("image_url must be a non-empty URL.")

    cleaned = url.strip()
    parsed = urlsplit(cleaned)
    scheme = (parsed.scheme or "").lower()
    hostname = (parsed.hostname or "").lower()

    if scheme not in ("http", "https") or not hostname:
        raise ClipValidationError("Disallowed or malformed image_url.")
    if parsed.username is not None or parsed.password is not None:
        raise ClipValidationError("Userinfo credentials are not permitted in image_url.")

    try:
        port = parsed.port
    except ValueError as exc:
        raise ClipValidationError("Invalid port in image_url.") from exc

    effective_port = port if port is not None else (443 if scheme == "https" else 80)
    if (scheme, hostname, effective_port) not in ALLOWED_IMAGE_ORIGINS:
        raise ClipValidationError(
            f"Host '{scheme}://{hostname}:{effective_port}' is not in the image_url SSRF allowlist."
        )

    return cleaned


def decode_image_b64(raw_b64: str, max_bytes: int = MAX_IMAGE_BYTES) -> bytes:
    """Decode base64 or data-URI image payload while enforcing max byte size."""
    if not isinstance(raw_b64, str) or not raw_b64.strip():
        raise ClipValidationError("image_b64 must be a non-empty base64 string.")

    payload = raw_b64.strip()
    if payload.startswith("data:"):
        if ";base64," not in payload:
            raise ClipValidationError("Data URI must use base64 encoding.")
        header, payload = payload.split(";base64,", 1)
        if not header.lower().startswith("data:image/"):
            raise ClipValidationError("Data URI must declare an image/* MIME type.")

    max_b64_chars = ((max_bytes + 2) // 3) * 4 + 16
    if len(payload) > max_b64_chars:
        raise ClipValidationError("Decoded image exceeds maximum allowed size of 5 MB.")

    try:
        raw_bytes = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ClipValidationError("Invalid base64 image payload.") from exc

    if not raw_bytes:
        raise ClipValidationError("Decoded image payload is empty.")
    if len(raw_bytes) > max_bytes:
        raise ClipValidationError("Image exceeds maximum allowed size of 5 MB.")
    return raw_bytes


def l2_normalize_vector(raw_vec: Iterable[float], expected_dim: int = CLIP_DIM) -> List[float]:
    """Validate dimensionality, finiteness, and L2-normalize an embedding vector."""
    vec = [float(x) for x in raw_vec]
    if len(vec) != expected_dim:
        raise ValueError(
            f"Embedding dimension mismatch: expected {expected_dim}, got {len(vec)}."
        )
    if not all(math.isfinite(x) for x in vec):
        raise ValueError("Embedding vector contains non-finite values.")

    norm = math.sqrt(sum(x * x for x in vec))
    if norm <= 0.0:
        raise ValueError("Zero-norm embedding vector cannot be L2-normalized.")
    return [x / norm for x in vec]


def _open_rgb_image(image_bytes: bytes) -> Image.Image:
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.load()
            return img.convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ClipValidationError("Image bytes could not be decoded as a valid image.") from exc


class ClipEmbeddingService:
    """Lazy-loading CLIP vision & text embedding service backed by fastembed ONNX."""

    def __init__(
        self,
        image_model_id: str = CLIP_IMAGE_MODEL_ID,
        text_model_id: str = CLIP_TEXT_MODEL_ID,
        dim: int = CLIP_DIM,
        model_version: Optional[str] = None,
        image_encoder: Optional[Any] = None,
        text_encoder: Optional[Any] = None,
        max_image_bytes: int = MAX_IMAGE_BYTES,
        fetch_timeout: float = FETCH_TIMEOUT_SECONDS,
        http_client_factory: Optional[Callable[[], httpx.AsyncClient]] = None,
    ) -> None:
        self.image_model_id = image_model_id
        self.text_model_id = text_model_id
        self.dim = dim
        self.model_version = model_version or _resolve_model_version()
        self.max_image_bytes = max_image_bytes
        self.fetch_timeout = fetch_timeout
        self._image_encoder = image_encoder
        self._text_encoder = text_encoder
        self._http_client_factory = http_client_factory
        self._image_lock = threading.Lock()
        self._text_lock = threading.Lock()

    def _get_image_encoder(self) -> Any:
        if self._image_encoder is None:
            with self._image_lock:
                if self._image_encoder is None:
                    from fastembed import ImageEmbedding  # type: ignore

                    logger.info(f"Lazy-loading CLIP vision model: {self.image_model_id}")
                    self._image_encoder = ImageEmbedding(model_name=self.image_model_id)
        return self._image_encoder

    def _get_text_encoder(self) -> Any:
        if self._text_encoder is None:
            with self._text_lock:
                if self._text_encoder is None:
                    from fastembed import TextEmbedding  # type: ignore

                    logger.info(f"Lazy-loading CLIP text model: {self.text_model_id}")
                    self._text_encoder = TextEmbedding(model_name=self.text_model_id)
        return self._text_encoder

    def _encode_pil_image(self, image: Image.Image) -> Sequence[float]:
        encoder = self._get_image_encoder()
        if hasattr(encoder, "embed"):
            return next(iter(encoder.embed([image])))
        if callable(encoder):
            return encoder(image)
        raise TypeError("Injected image_encoder must implement .embed([image]) or be callable.")

    def _encode_text_raw(self, text: str) -> Sequence[float]:
        encoder = self._get_text_encoder()
        if hasattr(encoder, "embed"):
            return next(iter(encoder.embed([text])))
        if callable(encoder):
            return encoder(text)
        raise TypeError("Injected text_encoder must implement .embed([text]) or be callable.")

    def _build_http_client(self) -> httpx.AsyncClient:
        if self._http_client_factory is not None:
            return self._http_client_factory()
        return httpx.AsyncClient(
            timeout=httpx.Timeout(self.fetch_timeout, connect=min(5.0, self.fetch_timeout)),
            follow_redirects=False,
        )

    async def _fetch_allowed_image_bytes(self, image_url: str) -> bytes:
        current_url = validate_image_url(image_url)

        async with self._build_http_client() as client:
            for _hop in range(MAX_REDIRECTS + 1):
                try:
                    async with client.stream("GET", current_url) as resp:
                        if resp.status_code in (301, 302, 303, 307, 308):
                            location = resp.headers.get("location")
                            if not location:
                                raise ClipFetchError("Image host returned a redirect without a Location header.")
                            current_url = validate_image_url(urljoin(current_url, location))
                            continue

                        if resp.status_code != 200:
                            raise ClipFetchError(f"Upstream image host returned HTTP {resp.status_code}.")

                        content_length = resp.headers.get("content-length")
                        if content_length is not None:
                            try:
                                if int(content_length) > self.max_image_bytes:
                                    raise ClipValidationError(
                                        "Image exceeds maximum allowed size of 5 MB."
                                    )
                            except ValueError:
                                pass

                        buf = bytearray()
                        async for chunk in resp.aiter_bytes():
                            buf.extend(chunk)
                            if len(buf) > self.max_image_bytes:
                                raise ClipValidationError(
                                    "Image exceeds maximum allowed size of 5 MB."
                                )

                        if not buf:
                            raise ClipFetchError("Upstream image host returned an empty response.")
                        return bytes(buf)
                except (ClipValidationError, ClipFetchError):
                    raise
                except httpx.TimeoutException as exc:
                    raise ClipFetchTimeoutError("Timed out fetching image_url.") from exc
                except httpx.HTTPError as exc:
                    raise ClipFetchError(f"Failed to fetch image_url: {exc}") from exc

        raise ClipFetchError("Exceeded maximum allowed redirects while fetching image_url.")

    def embed_image_bytes(self, image_bytes: bytes) -> Dict[str, Any]:
        """Decode raw image bytes, compute CLIP vision vector, L2-normalize, and return contract dict."""
        if not image_bytes:
            raise ClipValidationError("Image payload is empty.")
        if len(image_bytes) > self.max_image_bytes:
            raise ClipValidationError("Image exceeds maximum allowed size of 5 MB.")

        rgb_image = _open_rgb_image(image_bytes)
        raw_vec = self._encode_pil_image(rgb_image)
        normalized_vec = l2_normalize_vector(raw_vec, expected_dim=self.dim)
        return {
            "embedding": normalized_vec,
            "model_id": self.image_model_id,
            "model_version": self.model_version,
            "dim": self.dim,
            "normalized": True,
        }

    async def embed_image(
        self,
        image_url: Optional[str] = None,
        image_b64: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Embed an image supplied via allowlisted image_url OR base64 image_b64."""
        has_url = bool(image_url and image_url.strip())
        has_b64 = bool(image_b64 and image_b64.strip())

        if has_url == has_b64:
            raise ClipValidationError("Provide exactly one of image_url or image_b64.")

        if has_b64:
            raw_bytes = decode_image_b64(image_b64 or "", max_bytes=self.max_image_bytes)
        else:
            raw_bytes = await self._fetch_allowed_image_bytes(image_url or "")

        return await asyncio.to_thread(self.embed_image_bytes, raw_bytes)

    def embed_text(self, text: str) -> Dict[str, Any]:
        """Validate text (1..300 chars), compute CLIP text vector, L2-normalize, and return contract dict."""
        if not isinstance(text, str):
            raise ClipValidationError("text must be a string.")
        cleaned = text.strip()
        if not cleaned:
            raise ClipValidationError("text must not be empty.")
        if len(cleaned) > 300:
            raise ClipValidationError("text must be at most 300 characters.")

        raw_vec = self._encode_text_raw(cleaned)
        normalized_vec = l2_normalize_vector(raw_vec, expected_dim=self.dim)
        return {
            "embedding": normalized_vec,
            "model_id": self.text_model_id,
            "model_version": self.model_version,
            "dim": self.dim,
            "normalized": True,
        }
