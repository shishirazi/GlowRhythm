"""Text embeddings via Voyage AI.

Embeddings are only used to recognise that two differently written names refer to
the same product or ingredient. If no key is set, or Voyage is down or rate-limited,
`embed` returns None and callers fall back to exact matching.
"""

import logging
import os
from typing import Optional

import httpx

log = logging.getLogger("glowrhythm.embeddings")

VOYAGE_URL = "https://api.voyageai.com/v1/embeddings"
MODEL = os.getenv("EMBEDDING_MODEL", "voyage-3.5-lite")
BATCH_SIZE = 500


def available() -> bool:
    return bool(os.getenv("VOYAGE_API_KEY"))


async def embed(texts: list[str]) -> Optional[list[list[float]]]:
    """Embed a list of short texts. Returns one vector per text, or None on any failure."""
    if not texts:
        return []
    key = os.getenv("VOYAGE_API_KEY")
    if not key:
        return None
    vectors: list[list[float]] = []
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            for i in range(0, len(texts), BATCH_SIZE):
                batch = texts[i:i + BATCH_SIZE]
                resp = await client.post(
                    VOYAGE_URL,
                    headers={"Authorization": f"Bearer {key}"},
                    # Names are compared with names, so both sides use the same (null) input type.
                    json={"input": batch, "model": MODEL, "input_type": None},
                )
                resp.raise_for_status()
                data = sorted(resp.json()["data"], key=lambda d: d["index"])
                vectors.extend(d["embedding"] for d in data)
    except Exception as e:
        log.warning("Embedding request failed, falling back to exact matching: %s", e)
        return None
    return vectors


def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = sum(x * x for x in a) ** 0.5
    nb = sum(y * y for y in b) ** 0.5
    return dot / (na * nb) if na and nb else 0.0
