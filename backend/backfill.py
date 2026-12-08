"""Embed stored ingredients and products that don't have an embedding yet.

Run after first adding VOYAGE_API_KEY, or after changing EMBEDDING_MODEL:
    python backfill.py
"""

import asyncio
import logging

from dotenv import load_dotenv

load_dotenv()

import knowledge  # noqa: E402  (must import after .env is loaded)

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    print(asyncio.run(knowledge.backfill_embeddings()))
