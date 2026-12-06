"""Persistent knowledge store / cache for GlowRhythm.

Stores the results of expensive work (web searches, Claude product extraction,
full routine analyses) so repeated requests don't hit the internet or Claude again.

Uses Postgres when DATABASE_URL is set (e.g. on Railway), otherwise a local
SQLite file for development. Cache failures are logged and never break a request.
"""

import hashlib
import json
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import JSON, DateTime, Integer, String, Text, func, select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.pool import NullPool

log = logging.getLogger("glowrhythm.db")

# How long cached data stays fresh before we research it again.
INGREDIENT_TTL_DAYS = int(os.getenv("INGREDIENT_TTL_DAYS", "90"))
RECOMMENDATION_TTL_DAYS = int(os.getenv("RECOMMENDATION_TTL_DAYS", "30"))
ANALYSIS_TTL_DAYS = int(os.getenv("ANALYSIS_TTL_DAYS", "30"))
PRODUCT_TTL_DAYS = int(os.getenv("PRODUCT_TTL_DAYS", "180"))

# Bump when the prompt or analysis format changes, so old cached analyses are ignored.
ANALYSIS_CACHE_VERSION = "2"  # bumped when the analysis shape changes


ON_VERCEL = bool(os.getenv("VERCEL"))


def _database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        if ON_VERCEL:
            # Serverless filesystem is read-only except /tmp, and /tmp is wiped often.
            log.warning("DATABASE_URL is not set; using a temporary SQLite cache that will not persist.")
            return "sqlite+aiosqlite:////tmp/glowrhythm.db"
        return f"sqlite+aiosqlite:///{Path(__file__).parent / 'glowrhythm.db'}"
    # Neon/Heroku style URLs -> async psycopg driver (understands sslmode, channel_binding, etc.)
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


def _make_engine():
    url = _database_url()
    if url.startswith("postgresql"):
        # Serverless: don't hold connections between invocations (Neon's pooler does pooling),
        # and disable server-side prepared statements, which poolers don't support.
        return create_async_engine(url, poolclass=NullPool, connect_args={"prepare_threshold": None})
    return create_async_engine(url)


engine = _make_engine()
_sessionmaker = async_sessionmaker(engine, expire_on_commit=False)
_db_ready = False


def Session() -> AsyncSession:
    return _sessionmaker()


class Base(DeclarativeBase):
    pass


class IngredientResearch(Base):
    """Web research about one ingredient, keyed by its normalized name."""

    __tablename__ = "ingredient_research"

    ingredient_key: Mapped[str] = mapped_column(String(200), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str] = mapped_column(Text)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    hit_count: Mapped[int] = mapped_column(Integer, default=0)


class SearchCache(Base):
    """Other cached web searches (e.g. product recommendations), keyed by a hash of the query."""

    __tablename__ = "search_cache"

    cache_key: Mapped[str] = mapped_column(String(64), primary_key=True)
    kind: Mapped[str] = mapped_column(String(50), index=True)
    query: Mapped[str] = mapped_column(Text)
    result: Mapped[str] = mapped_column(Text)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    hit_count: Mapped[int] = mapped_column(Integer, default=0)


class Product(Base):
    """Products extracted by Claude from a photo or a product page URL."""

    __tablename__ = "products"

    source_key: Mapped[str] = mapped_column(String(64), primary_key=True)
    source_type: Mapped[str] = mapped_column(String(20))  # "url" or "image"
    source_ref: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # the URL, if any
    name: Mapped[str] = mapped_column(String(300))
    brand: Mapped[str] = mapped_column(String(300))
    category: Mapped[str] = mapped_column(String(50))
    usage: Mapped[str] = mapped_column(String(10))
    ingredients: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    hit_count: Mapped[int] = mapped_column(Integer, default=0)


class Analysis(Base):
    """Every completed routine analysis. Doubles as the cache and as an analytics log."""

    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    request_hash: Mapped[str] = mapped_column(String(64), index=True)
    skin_type: Mapped[str] = mapped_column(String(50))
    skin_goals: Mapped[list] = mapped_column(JSON)
    products: Mapped[list] = mapped_column(JSON)
    result: Mapped[dict] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    hit_count: Mapped[int] = mapped_column(Integer, default=0)


# --- helpers ---------------------------------------------------------------

def _now() -> datetime:
    return datetime.now(timezone.utc)


def _fresh(ts: Optional[datetime], ttl_days: int) -> bool:
    if ts is None:
        return False
    if ts.tzinfo is None:  # SQLite returns naive datetimes
        ts = ts.replace(tzinfo=timezone.utc)
    return _now() - ts < timedelta(days=ttl_days)


def _hash(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


# Common synonyms so "L-Ascorbic Acid" and "Vitamin C" share one cache entry.
INGREDIENT_ALIASES = {
    "l-ascorbic acid": "vitamin c",
    "ascorbic acid": "vitamin c",
    "vit c": "vitamin c",
    "vitamin b3": "niacinamide",
    "nicotinamide": "niacinamide",
    "sodium hyaluronate": "hyaluronic acid",
    "ha": "hyaluronic acid",
    "tocopherol": "vitamin e",
    "bha": "salicylic acid",
    "bp": "benzoyl peroxide",
}


def normalize_ingredient(name: str) -> str:
    key = name.lower()
    key = re.sub(r"\([^)]*\)", " ", key)          # drop "(10%)" etc.
    key = re.sub(r"\d+(\.\d+)?\s*%", " ", key)    # drop "2%"
    key = re.sub(r"[^a-z0-9\- ]+", " ", key)
    key = re.sub(r"\s+", " ", key).strip(" -")
    return INGREDIENT_ALIASES.get(key, key)


def _norm(s: Optional[str]) -> str:
    return re.sub(r"\s+", " ", (s or "").strip().lower())


def analysis_request_hash(products: list[dict], skin_type: str, skin_goals: list[str]) -> str:
    normalized_products = sorted(
        (
            _norm(p.get("brand")),
            _norm(p.get("name")),
            _norm(p.get("category")),
            _norm(p.get("usage")),
            _norm(p.get("ingredients")),
        )
        for p in products
    )
    return _hash({
        "v": ANALYSIS_CACHE_VERSION,
        "skin_type": _norm(skin_type),
        "skin_goals": sorted(_norm(g) for g in skin_goals),
        "products": normalized_products,
    })


# --- setup -----------------------------------------------------------------

async def init_db() -> None:
    """Create tables if needed. Safe to call repeatedly; runs once per process."""
    global _db_ready
    if _db_ready:
        return
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    _db_ready = True
    log.info("Database ready (%s)", engine.url.get_backend_name())


async def _save(obj: Base) -> None:
    try:
        await init_db()
        async with Session() as s:
            await s.merge(obj)
            await s.commit()
    except Exception:
        log.exception("Cache write failed")


# --- ingredient research -----------------------------------------------------

async def get_ingredient(name: str) -> Optional[IngredientResearch]:
    try:
        await init_db()
        async with Session() as s:
            row = await s.get(IngredientResearch, normalize_ingredient(name))
            if row and _fresh(row.fetched_at, INGREDIENT_TTL_DAYS):
                row.hit_count += 1
                await s.commit()
                return row
    except Exception:
        log.exception("Cache read failed (ingredient)")
    return None


async def save_ingredient(name: str, summary: str, sources: list[str]) -> None:
    await _save(IngredientResearch(
        ingredient_key=normalize_ingredient(name),
        display_name=name.strip(),
        summary=summary,
        sources=sources,
        fetched_at=_now(),
        hit_count=0,
    ))


# --- generic search cache ----------------------------------------------------

def search_key(kind: str, params: dict) -> str:
    return _hash({"kind": kind, **params})


async def get_search(kind: str, params: dict, ttl_days: int) -> Optional[str]:
    try:
        await init_db()
        async with Session() as s:
            row = await s.get(SearchCache, search_key(kind, params))
            if row and _fresh(row.fetched_at, ttl_days):
                row.hit_count += 1
                await s.commit()
                return row.result
    except Exception:
        log.exception("Cache read failed (search)")
    return None


async def save_search(kind: str, params: dict, query: str, result: str) -> None:
    await _save(SearchCache(
        cache_key=search_key(kind, params),
        kind=kind,
        query=query,
        result=result,
        fetched_at=_now(),
        hit_count=0,
    ))


# --- extracted products ------------------------------------------------------

def product_key(source_type: str, ref: str) -> str:
    if source_type == "url":
        ref = ref.strip().split("#")[0].rstrip("/").lower()
    return _hash({"type": source_type, "ref": ref})


async def get_product(source_type: str, ref: str) -> Optional[Product]:
    try:
        await init_db()
        async with Session() as s:
            row = await s.get(Product, product_key(source_type, ref))
            if row and _fresh(row.created_at, PRODUCT_TTL_DAYS):
                row.hit_count += 1
                await s.commit()
                return row
    except Exception:
        log.exception("Cache read failed (product)")
    return None


async def save_product(source_type: str, ref: str, data: dict) -> None:
    await _save(Product(
        source_key=product_key(source_type, ref),
        source_type=source_type,
        source_ref=ref if source_type == "url" else None,
        name=data["name"],
        brand=data["brand"],
        category=data["category"],
        usage=data["usage"],
        ingredients=data.get("ingredients"),
        created_at=_now(),
        hit_count=0,
    ))


# --- analyses ----------------------------------------------------------------

async def get_cached_analysis(request_hash: str) -> Optional[dict]:
    try:
        await init_db()
        async with Session() as s:
            row = (await s.execute(
                select(Analysis)
                .where(Analysis.request_hash == request_hash)
                .order_by(Analysis.created_at.desc())
                .limit(1)
            )).scalar_one_or_none()
            if row and _fresh(row.created_at, ANALYSIS_TTL_DAYS):
                row.hit_count += 1
                await s.commit()
                return row.result
    except Exception:
        log.exception("Cache read failed (analysis)")
    return None


async def save_analysis(request_hash: str, products: list[dict], skin_type: str,
                        skin_goals: list[str], result: dict) -> None:
    try:
        await init_db()
        async with Session() as s:
            s.add(Analysis(
                request_hash=request_hash,
                skin_type=skin_type,
                skin_goals=skin_goals,
                products=products,
                result=result,
                created_at=_now(),
                hit_count=0,
            ))
            await s.commit()
    except Exception:
        log.exception("Cache write failed (analysis)")


# --- stats -------------------------------------------------------------------

async def stats() -> dict:
    out: dict = {"database": engine.url.get_backend_name()}
    await init_db()
    async with Session() as s:
        for label, model in (
            ("ingredients", IngredientResearch),
            ("searches", SearchCache),
            ("products", Product),
            ("analyses", Analysis),
        ):
            count, hits = (await s.execute(
                select(func.count(), func.coalesce(func.sum(model.hit_count), 0))
            .select_from(model))).one()
            out[label] = {"stored": count, "times_reused": int(hits)}
    return out
