"""Database models and low-level storage for GlowRhythm.

Postgres (Neon) with the pgvector extension is the production store. When
DATABASE_URL is not set we fall back to a local SQLite file so the app still runs
in development; similarity search then happens in Python instead of in Postgres.

Matching logic (what counts as "the same" product or ingredient) lives in
knowledge.py. This module only knows how to store and fetch rows.
"""

import hashlib
import json
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import (
    JSON, DateTime, Float, Integer, String, Text, UniqueConstraint, func, inspect, select, text,
)
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.pool import NullPool
from sqlalchemy.types import TypeDecorator, UserDefinedType

import embeddings

log = logging.getLogger("glowrhythm.db")

# How long cached data stays fresh before we research it again.
INGREDIENT_TTL_DAYS = int(os.getenv("INGREDIENT_TTL_DAYS", "90"))
RECOMMENDATION_TTL_DAYS = int(os.getenv("RECOMMENDATION_TTL_DAYS", "30"))
ANALYSIS_TTL_DAYS = int(os.getenv("ANALYSIS_TTL_DAYS", "30"))

# Bump when the prompt or analysis format changes, so old cached analyses are ignored.
ANALYSIS_CACHE_VERSION = "3"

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
IS_POSTGRES = engine.dialect.name == "postgresql"
_sessionmaker = async_sessionmaker(engine, expire_on_commit=False)
_db_ready = False


def Session() -> AsyncSession:
    return _sessionmaker()


# --- vector column -------------------------------------------------------------

class _PgVector(UserDefinedType):
    """pgvector's `vector` type, without a fixed size so the embedding model can change."""
    cache_ok = True

    def get_col_spec(self, **kw):
        return "VECTOR"


class Vector(TypeDecorator):
    """A list of floats. Stored as pgvector on Postgres, as JSON text on SQLite.

    pgvector's text form "[0.1,0.2]" is also valid JSON, so one codec covers both.
    """
    impl = Text
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(_PgVector())
        return dialect.type_descriptor(Text())

    def process_bind_param(self, value, dialect):
        return None if value is None else vector_literal(value)

    def process_result_value(self, value, dialect):
        return None if value is None else json.loads(value)


def vector_literal(vec: list[float]) -> str:
    return "[" + ",".join(f"{x:.7g}" for x in vec) + "]"


# --- tables --------------------------------------------------------------------

class Base(DeclarativeBase):
    pass


class Ingredient(Base):
    """One canonical ingredient, plus any web research we have stored for it.

    Curated ingredients come from data/ingredients.json. Learned ones are created the
    first time we meet a name we can't match to anything we already know.
    """

    __tablename__ = "ingredients"

    key: Mapped[str] = mapped_column(String(200), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(200))
    source: Mapped[str] = mapped_column(String(20))  # "curated" or "learned"
    embedding: Mapped[Optional[list]] = mapped_column(Vector, nullable=True)
    embedding_model: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    researched_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    hit_count: Mapped[int] = mapped_column(Integer, default=0)


class IngredientAlias(Base):
    """A spelling we have learned maps to a canonical ingredient (curated aliases live in JSON)."""

    __tablename__ = "ingredient_aliases"

    alias: Mapped[str] = mapped_column(String(200), primary_key=True)
    ingredient_key: Mapped[str] = mapped_column(String(200), index=True)
    method: Mapped[str] = mapped_column(String(20))  # "embedding" or "manual"
    similarity: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class IngredientConflict(Base):
    """A researched verdict on one ingredient pair. Curated conflicts live in JSON.

    key_a <= key_b always, so each pair has exactly one row. severity "none" records
    that a pair was researched and found safe, so it isn't researched again.
    """

    __tablename__ = "ingredient_conflicts"
    __table_args__ = (UniqueConstraint("key_a", "key_b"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    key_a: Mapped[str] = mapped_column(String(200), index=True)
    key_b: Mapped[str] = mapped_column(String(200), index=True)
    severity: Mapped[str] = mapped_column(String(10))  # high, medium, low, none
    reason: Mapped[str] = mapped_column(Text)
    recommendation: Mapped[str] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(20))  # "agent"
    source_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class CatalogProduct(Base):
    """One real-world product, however many ways people have typed or photographed it."""

    __tablename__ = "catalog_products"
    __table_args__ = (UniqueConstraint("brand_key", "name_key"),)

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    brand: Mapped[str] = mapped_column(String(300))
    name: Mapped[str] = mapped_column(String(300))
    brand_key: Mapped[str] = mapped_column(String(300))
    name_key: Mapped[str] = mapped_column(String(300))
    category: Mapped[str] = mapped_column(String(50))
    usage: Mapped[str] = mapped_column(String(10))
    ingredients: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    ingredients_source: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # "extracted" or "user"
    embedding: Mapped[Optional[list]] = mapped_column(Vector, nullable=True)
    embedding_model: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    hit_count: Mapped[int] = mapped_column(Integer, default=0)


class ProductSource(Base):
    """A product page URL or photo we've already extracted, pointing at its catalog product."""

    __tablename__ = "product_sources"

    source_key: Mapped[str] = mapped_column(String(64), primary_key=True)
    product_id: Mapped[str] = mapped_column(String(32), index=True)
    source_type: Mapped[str] = mapped_column(String(20))  # "url" or "image"
    source_ref: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # the URL, if any
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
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


# --- helpers -------------------------------------------------------------------

def now() -> datetime:
    return datetime.now(timezone.utc)


def fresh(ts: Optional[datetime], ttl_days: int) -> bool:
    if ts is None:
        return False
    if ts.tzinfo is None:  # SQLite returns naive datetimes
        ts = ts.replace(tzinfo=timezone.utc)
    return now() - ts < timedelta(days=ttl_days)


def hash_value(value: Any) -> str:
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def norm_text(s: Optional[str]) -> str:
    return re.sub(r"\s+", " ", (s or "").strip().lower())


def analysis_request_hash(products: list[dict], skin_type: str, skin_goals: list[str]) -> str:
    """Products are identified by catalog id when we have one, so spelling doesn't matter."""
    normalized_products = sorted(
        (
            p.get("catalog_id") or f"{norm_text(p.get('brand'))}|{norm_text(p.get('name'))}",
            norm_text(p.get("category")),
            norm_text(p.get("usage")),
            norm_text(p.get("ingredients")),
        )
        for p in products
    )
    return hash_value({
        "v": ANALYSIS_CACHE_VERSION,
        "skin_type": norm_text(skin_type),
        "skin_goals": sorted(norm_text(g) for g in skin_goals),
        "products": normalized_products,
    })


# --- product identity --------------------------------------------------------------

def brand_key(brand: str) -> str:
    key = norm_text(brand)
    key = re.sub(r"^the\s+", "", key)
    return re.sub(r"[^a-z0-9 ]+", "", key).strip()


# Words that don't tell one product from another, and pack sizes. Strengths like
# "1%" are kept: Retinol 0.2% and Retinol 1% are different products.
NAME_FILLER = {"the", "a", "an", "and", "in", "with", "for", "of", "by", "face", "facial", "skin", "skincare", "new"}
_PACK_SIZE = re.compile(r"^\d+(\.\d+)?(ml|oz|g|fl|floz)?$")


def name_tokens(name: str) -> list[str]:
    words = re.sub(r"[^a-z0-9%.]+", " ", norm_text(name)).split()
    words = [w.strip(".") for w in words]
    return [w for w in words if w and w not in NAME_FILLER and not _PACK_SIZE.match(w)]


def name_key(name: str) -> str:
    """Product name with filler words and pack sizes removed, so trivial variations match exactly."""
    return " ".join(name_tokens(name)) or norm_text(name)


def product_id(brand: str, name: str) -> str:
    return hash_value({"b": brand_key(brand), "n": name_key(name)})[:32]


def source_key(source_type: str, ref: str) -> str:
    if source_type == "url":
        ref = ref.strip().split("#")[0].rstrip("/").lower()
    return hash_value({"type": source_type, "ref": ref})


# --- setup ---------------------------------------------------------------------

async def init_db() -> None:
    """Create tables if needed. Safe to call repeatedly; runs once per process."""
    global _db_ready
    if _db_ready:
        return
    async with engine.begin() as conn:
        if IS_POSTGRES:
            await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)
    await _migrate_legacy_tables()
    _db_ready = True
    log.info("Database ready (%s)", engine.url.get_backend_name())


async def _migrate_legacy_tables() -> None:
    """Copy rows from the pre-catalog tables (ingredient_research, products) once.

    The old tables are left untouched, so this is safe to roll back.
    """
    try:
        async with engine.connect() as conn:
            tables = set(await conn.run_sync(lambda c: inspect(c).get_table_names()))
        async with Session() as s:
            if "ingredient_research" in tables and not (await s.execute(
                select(func.count()).select_from(Ingredient).where(Ingredient.summary.is_not(None))
            )).scalar():
                rows = (await s.execute(text(
                    "SELECT ingredient_key, display_name, summary, sources, fetched_at, hit_count "
                    "FROM ingredient_research"
                ))).all()
                for key, name, summary, sources, fetched_at, hits in rows:
                    fetched_at = _as_datetime(fetched_at)
                    row = await s.get(Ingredient, key)
                    if row is None:
                        row = Ingredient(key=key, display_name=name, source="learned",
                                         created_at=now(), hit_count=0, sources=[])
                        s.add(row)
                    row.summary = summary
                    row.sources = json.loads(sources) if isinstance(sources, str) else (sources or [])
                    row.researched_at = fetched_at
                    row.hit_count = (row.hit_count or 0) + (hits or 0)
                if rows:
                    log.info("Migrated %d ingredient research rows", len(rows))

            if "products" in tables and not (await s.execute(
                select(func.count()).select_from(ProductSource)
            )).scalar():
                rows = (await s.execute(text(
                    "SELECT source_key, source_type, source_ref, name, brand, category, usage, "
                    "ingredients, created_at, hit_count FROM products"
                ))).all()
                for sk, st, ref, name, brand, cat, usage, ingr, created, hits in rows:
                    created = _as_datetime(created)
                    pid = product_id(brand, name)
                    if await s.get(CatalogProduct, pid) is None:
                        s.add(CatalogProduct(
                            id=pid, brand=brand, name=name,
                            brand_key=brand_key(brand), name_key=name_key(name),
                            category=cat, usage=usage, ingredients=ingr,
                            ingredients_source="extracted" if ingr else None,
                            created_at=created or now(), hit_count=0,
                        ))
                        await s.flush()
                    s.add(ProductSource(source_key=sk, product_id=pid, source_type=st,
                                        source_ref=ref, created_at=created or now(), hit_count=hits or 0))
                if rows:
                    log.info("Migrated %d extracted products", len(rows))
            await s.commit()
    except Exception:
        log.exception("Legacy table migration failed; continuing without it")


def _as_datetime(value) -> Optional[datetime]:
    """Raw SQL on SQLite returns timestamps as strings."""
    if isinstance(value, str):
        value = datetime.fromisoformat(value)
    if isinstance(value, datetime) and value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value


# --- similarity search -----------------------------------------------------------

async def nearest(s: AsyncSession, model, queries: list[list[float]],
                  limit: int = 5) -> list[list[tuple[Any, float]]]:
    """For each query vector, the closest rows of `model` as (row, cosine similarity).

    Rows are loaded into session `s`. Only rows embedded with the current embedding
    model are compared. On Postgres this is one round trip using pgvector; on SQLite
    it's a scan in Python, which is fine at development sizes.
    """
    if not queries:
        return []
    if IS_POSTGRES:
        table = model.__tablename__
        pk = model.__mapper__.primary_key[0].name
        values = ", ".join(f"({i}, CAST(:v{i} AS vector))" for i in range(len(queries)))
        params: dict[str, Any] = {f"v{i}": vector_literal(q) for i, q in enumerate(queries)}
        params.update(model_name=embeddings.MODEL, k=limit)
        rows = (await s.execute(text(f"""
            SELECT q.i, m.{pk}, m.sim
            FROM (VALUES {values}) AS q(i, vec)
            CROSS JOIN LATERAL (
                SELECT {pk}, 1 - (embedding <=> q.vec) AS sim
                FROM {table}
                WHERE embedding IS NOT NULL AND embedding_model = :model_name
                ORDER BY embedding <=> q.vec
                LIMIT :k
            ) m
            ORDER BY q.i, m.sim DESC
        """), params)).all()
        objs = {}
        ids = {r[1] for r in rows}
        if ids:
            pk_col = getattr(model, pk)
            objs = {getattr(o, pk): o for o in (await s.execute(select(model).where(pk_col.in_(ids)))).scalars()}
        out: list[list[tuple[Any, float]]] = [[] for _ in queries]
        for i, pid, sim in rows:
            if pid in objs:
                out[i].append((objs[pid], float(sim)))
        return out

    candidates = (await s.execute(
        select(model).where(model.embedding.is_not(None), model.embedding_model == embeddings.MODEL)
    )).scalars().all()
    out = []
    for q in queries:
        scored = sorted(((c, embeddings.cosine(q, c.embedding)) for c in candidates),
                        key=lambda t: t[1], reverse=True)
        out.append(scored[:limit])
    return out


# --- generic search cache --------------------------------------------------------

def search_key(kind: str, params: dict) -> str:
    return hash_value({"kind": kind, **params})


async def get_search(kind: str, params: dict, ttl_days: int) -> Optional[str]:
    try:
        await init_db()
        async with Session() as s:
            row = await s.get(SearchCache, search_key(kind, params))
            if row and fresh(row.fetched_at, ttl_days):
                row.hit_count += 1
                await s.commit()
                return row.result
    except Exception:
        log.exception("Cache read failed (search)")
    return None


async def save_search(kind: str, params: dict, query: str, result: str) -> None:
    try:
        await init_db()
        async with Session() as s:
            await s.merge(SearchCache(
                cache_key=search_key(kind, params), kind=kind, query=query,
                result=result, fetched_at=now(), hit_count=0,
            ))
            await s.commit()
    except Exception:
        log.exception("Cache write failed (search)")


# --- analyses --------------------------------------------------------------------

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
            if row and fresh(row.created_at, ANALYSIS_TTL_DAYS):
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
                request_hash=request_hash, skin_type=skin_type, skin_goals=skin_goals,
                products=products, result=result, created_at=now(), hit_count=0,
            ))
            await s.commit()
    except Exception:
        log.exception("Cache write failed (analysis)")


# --- stats -----------------------------------------------------------------------

async def stats() -> dict:
    await init_db()
    out: dict = {"database": engine.url.get_backend_name(), "embeddings": embeddings.available()}
    async with Session() as s:
        for label, model in (
            ("ingredients", Ingredient),
            ("products", CatalogProduct),
            ("product_sources", ProductSource),
            ("searches", SearchCache),
            ("analyses", Analysis),
        ):
            count, hits = (await s.execute(
                select(func.count(), func.coalesce(func.sum(model.hit_count), 0)).select_from(model)
            )).one()
            out[label] = {"stored": count, "times_reused": int(hits)}
        out["ingredients"]["researched"] = (await s.execute(
            select(func.count()).select_from(Ingredient).where(Ingredient.summary.is_not(None))
        )).scalar()
        out["learned_aliases"] = (await s.execute(select(func.count()).select_from(IngredientAlias))).scalar()
        out["learned_conflicts"] = (await s.execute(select(func.count()).select_from(IngredientConflict))).scalar()
    return out
