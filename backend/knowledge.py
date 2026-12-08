"""GlowRhythm's knowledge base: what counts as the same product or ingredient,
which ingredient pairs conflict, and what we already know about a routine.

Design rules (see README "How matching works"):

* Conflicts are only ever looked up by exact canonical ingredient pair. Retinol and
  retinal look alike to an embedding model but are not the same ingredient, so a
  conflict verdict is never reused just because two names are similar.
* Embeddings are used for one job: recognising that a new name is a different
  spelling of something we already store. Matches need high similarity, and every
  ingredient match is saved as an alias row so it can be audited.
* Curated data (data/ingredients.json, data/conflicts.json) always wins over
  anything learned at runtime.
"""

import json
import logging
import os
import re
from difflib import SequenceMatcher
from itertools import combinations
from pathlib import Path
from typing import Iterable, Optional

from sqlalchemy import exc, or_, select

import db
import embeddings
from db import CatalogProduct, Ingredient, IngredientAlias, IngredientConflict, ProductSource

log = logging.getLogger("glowrhythm.knowledge")

# Cosine similarity needed before two names count as the same thing.
# Ingredients are strict because a wrong merge can hide a real conflict.
INGREDIENT_MATCH_THRESHOLD = float(os.getenv("INGREDIENT_MATCH_THRESHOLD", "0.95"))
PRODUCT_MATCH_THRESHOLD = float(os.getenv("PRODUCT_MATCH_THRESHOLD", "0.94"))

DATA = Path(__file__).parent / "data"
SEVERITY_RANK = {"high": 3, "medium": 2, "low": 1, "none": 0}


# --- curated data ------------------------------------------------------------------

def normalize_ingredient(name: str) -> str:
    key = name.lower()
    key = re.sub(r"\([^)]*\)", " ", key)          # drop "(10%)" etc.
    key = re.sub(r"\d+(\.\d+)?\s*%", " ", key)    # drop "2%"
    key = re.sub(r"[^a-z0-9\- ]+", " ", key)
    key = re.sub(r"\s+", " ", key).strip(" -")
    return key


def _load_curated():
    ingredients = json.loads((DATA / "ingredients.json").read_text())
    by_key = {i["key"]: i for i in ingredients}
    alias_index: dict[str, str] = {}
    for i in ingredients:
        for spelling in [i["key"], i["name"], *i["aliases"]]:
            alias_index.setdefault(normalize_ingredient(spelling), i["key"])
    groups = {i["key"]: set(i["groups"]) for i in ingredients}
    known = set(by_key) | {g for gs in groups.values() for g in gs}

    conflicts: dict[tuple[str, str], dict] = {}
    for c in json.loads((DATA / "conflicts.json").read_text()):
        a, b = c["ingredient_a"], c["ingredient_b"]
        unknown = {a, b} - known
        if unknown:
            raise ValueError(f"conflicts.json uses ingredients not in ingredients.json: {unknown}")
        conflicts[_pair(a, b)] = c
    return by_key, alias_index, groups, conflicts


def _pair(a: str, b: str) -> tuple[str, str]:
    return (a, b) if a <= b else (b, a)


CURATED, ALIASES, GROUPS, CURATED_CONFLICTS = _load_curated()


def expand(key: str) -> set[str]:
    """An ingredient plus the families it belongs to, e.g. glycolic acid -> {glycolic acid, aha}."""
    return {key} | GROUPS.get(key, set())


def _curated_text(entry: dict) -> str:
    aliases = ", ".join(entry["aliases"])
    return f"{entry['name']}; also called {aliases}" if aliases else entry["name"]


_curated_ready = False


async def _ensure_curated() -> None:
    """Make sure every curated ingredient has a row (and an embedding, when we can make one)."""
    global _curated_ready
    if _curated_ready:
        return
    async with db.Session() as s:
        rows = {r.key: r for r in (await s.execute(
            select(Ingredient).where(Ingredient.key.in_(CURATED))
        )).scalars()}
        for key, entry in CURATED.items():
            if key not in rows:
                rows[key] = Ingredient(key=key, display_name=entry["name"], source="curated",
                                       created_at=db.now(), hit_count=0, sources=[])
                s.add(rows[key])
            else:
                rows[key].source = "curated"
        missing = [k for k, r in rows.items() if r.embedding_model != embeddings.MODEL]
        vectors = await embeddings.embed([_curated_text(CURATED[k]) for k in missing]) if missing else []
        if vectors:
            for k, v in zip(missing, vectors):
                rows[k].embedding, rows[k].embedding_model = v, embeddings.MODEL
        await s.commit()
    # Retry embedding on the next request if Voyage failed this time.
    _curated_ready = not missing or bool(vectors) or not embeddings.available()


# --- ingredients -------------------------------------------------------------------

async def resolve_ingredients(names: Iterable[str]) -> dict[str, str]:
    """Map raw ingredient names to canonical keys, learning new ones as we go.

    Order: curated alias -> learned alias -> exact stored key -> embedding match -> new.
    """
    names = [n for n in dict.fromkeys(names) if normalize_ingredient(n)]
    result: dict[str, str] = {}
    pending: dict[str, list[str]] = {}
    for n in names:
        k = normalize_ingredient(n)
        if k in ALIASES:
            result[n] = ALIASES[k]
        else:
            pending.setdefault(k, []).append(n)
    if not pending:
        return result

    def assign(k: str, target: str) -> None:
        for n in pending[k]:
            result[n] = target

    try:
        await db.init_db()
        await _ensure_curated()
        async with db.Session() as s:
            learned = dict((await s.execute(
                select(IngredientAlias.alias, IngredientAlias.ingredient_key)
                .where(IngredientAlias.alias.in_(pending))
            )).all())
            stored = set((await s.execute(
                select(Ingredient.key).where(Ingredient.key.in_(pending))
            )).scalars())
            new = []
            for k in pending:
                if k in learned:
                    assign(k, learned[k])
                elif k in stored:
                    assign(k, k)
                else:
                    new.append(k)

            if new:
                vectors = await embeddings.embed(new)
                matches = await db.nearest(s, Ingredient, vectors, limit=1) if vectors else [[] for _ in new]
                for i, k in enumerate(new):
                    best = matches[i][0] if matches[i] else None
                    if best and best[1] >= INGREDIENT_MATCH_THRESHOLD:
                        s.add(IngredientAlias(alias=k, ingredient_key=best[0].key, method="embedding",
                                              similarity=round(best[1], 4), created_at=db.now()))
                        log.info("Matched ingredient %r to %r (similarity %.3f)", k, best[0].key, best[1])
                        assign(k, best[0].key)
                    else:
                        s.add(Ingredient(
                            key=k, display_name=pending[k][0].strip(), source="learned",
                            embedding=vectors[i] if vectors else None,
                            embedding_model=embeddings.MODEL if vectors else None,
                            created_at=db.now(), hit_count=0, sources=[],
                        ))
                        assign(k, k)
                await s.commit()
    except exc.IntegrityError:
        log.info("Ingredient was stored by a concurrent request; using normalized keys")
    except Exception:
        log.exception("Ingredient resolution failed; using normalized names")
    for k in pending:
        if pending[k][0] not in result:
            assign(k, k)
    return result


async def resolve_ingredient(name: str) -> str:
    return (await resolve_ingredients([name])).get(name, normalize_ingredient(name))


def display_name(key: str) -> str:
    return CURATED[key]["name"] if key in CURATED else key


async def get_research(name: str) -> Optional[Ingredient]:
    """Stored web research for this ingredient, if it is still fresh."""
    try:
        key = await resolve_ingredient(name)
        async with db.Session() as s:
            row = await s.get(Ingredient, key)
            if row and row.summary and db.fresh(row.researched_at, db.INGREDIENT_TTL_DAYS):
                row.hit_count += 1
                await s.commit()
                return row
    except Exception:
        log.exception("Research lookup failed")
    return None


async def save_research(name: str, summary: str, sources: list[str]) -> None:
    try:
        key = await resolve_ingredient(name)
        async with db.Session() as s:
            row = await s.get(Ingredient, key)
            if row is None:
                curated = key in CURATED
                row = Ingredient(key=key, display_name=display_name(key) if curated else name.strip(),
                                 source="curated" if curated else "learned",
                                 created_at=db.now(), hit_count=0, sources=[])
                s.add(row)
            row.summary, row.sources, row.researched_at = summary, sources, db.now()
            await s.commit()
    except Exception:
        log.exception("Saving research failed")


# --- conflicts ---------------------------------------------------------------------

async def _learned_conflicts(keys: set[str]) -> dict[tuple[str, str], IngredientConflict]:
    if not keys:
        return {}
    try:
        await db.init_db()
        async with db.Session() as s:
            rows = (await s.execute(select(IngredientConflict).where(
                IngredientConflict.key_a.in_(keys), IngredientConflict.key_b.in_(keys)
            ))).scalars().all()
        return {(r.key_a, r.key_b): r for r in rows}
    except Exception:
        log.exception("Conflict lookup failed")
        return {}


def _verdict(a: str, b: str, learned: dict[tuple[str, str], IngredientConflict]) -> Optional[dict]:
    """The strongest known verdict for ingredient keys a and b, or None if never checked.

    Checks the exact pair and the families each ingredient belongs to
    (tretinoin + glycolic acid is covered by the curated retinoid + aha entry).
    """
    if a == b:
        return None
    candidates = {_pair(x, y) for x in expand(a) for y in expand(b) if x != y}
    found = []
    for p in candidates:
        if p in CURATED_CONFLICTS:
            c = CURATED_CONFLICTS[p]
            found.append({"severity": c["severity"], "reason": c["reason"],
                          "recommendation": c["recommendation"], "source": "curated",
                          "source_url": None, "matched_on": f"{p[0]} + {p[1]}"})
        if p in learned:
            r = learned[p]
            found.append({"severity": r.severity, "reason": r.reason,
                          "recommendation": r.recommendation, "source": "research",
                          "source_url": r.source_url, "matched_on": f"{p[0]} + {p[1]}"})
    if not found:
        return None
    # Highest severity wins; curated beats researched on a tie.
    best = max(found, key=lambda v: (SEVERITY_RANK.get(v["severity"], 0), v["source"] == "curated"))
    return {"ingredient_a": display_name(a), "ingredient_b": display_name(b), **best}


async def check_pair(name_a: str, name_b: str) -> Optional[dict]:
    keys = await resolve_ingredients([name_a, name_b])
    a = keys.get(name_a, normalize_ingredient(name_a))
    b = keys.get(name_b, normalize_ingredient(name_b))
    learned = await _learned_conflicts(expand(a) | expand(b))
    return _verdict(a, b, learned)


async def record_conflict(name_a: str, name_b: str, severity: str, reason: str,
                          recommendation: str, source_url: Optional[str]) -> str:
    """Save a researched verdict for a pair so it isn't researched again."""
    severity = severity.strip().lower()
    if severity not in SEVERITY_RANK:
        return "Not saved: severity must be high, medium, low or none."
    if not source_url:
        return "Not saved: a source URL from your research is required."
    keys = await resolve_ingredients([name_a, name_b])
    a, b = keys.get(name_a), keys.get(name_b)
    if not a or not b or a == b:
        return "Not saved: need two different ingredients."
    candidates = {_pair(x, y) for x in expand(a) for y in expand(b) if x != y}
    if candidates & set(CURATED_CONFLICTS):
        return "Not saved: this pair is already covered by the curated conflict list."
    ka, kb = _pair(a, b)
    try:
        async with db.Session() as s:
            row = (await s.execute(select(IngredientConflict).where(
                IngredientConflict.key_a == ka, IngredientConflict.key_b == kb
            ))).scalar_one_or_none()
            if row is None:
                row = IngredientConflict(key_a=ka, key_b=kb, created_at=db.now())
                s.add(row)
            row.severity, row.reason, row.recommendation = severity, reason, recommendation
            row.source, row.source_url = "agent", source_url
            await s.commit()
    except Exception:
        log.exception("Saving conflict failed")
        return "Not saved: database error."
    return f"Saved: {display_name(ka)} + {display_name(kb)} = {severity}."


# --- products ----------------------------------------------------------------------

def _similar_word(t: str, words: list[str]) -> bool:
    # Numbers must match exactly: "1%" and "10%" are different strengths.
    if any(c.isdigit() for c in t):
        return t in words
    return any(t == w or SequenceMatcher(None, t, w).ratio() >= 0.85 for w in words)


def names_compatible(a: str, b: str) -> bool:
    """False when each name has a word the other lacks ("foaming" vs "hydrating").

    One name having extra words is fine ("Hydrating Cleanser" vs "Hydrating Facial Cleanser").
    """
    ta, tb = db.name_tokens(a), db.name_tokens(b)
    only_a = [t for t in ta if not _similar_word(t, tb)]
    only_b = [t for t in tb if not _similar_word(t, ta)]
    return not (only_a and only_b)


def brands_match(a: str, b: str) -> bool:
    a, b = db.brand_key(a), db.brand_key(b)
    return bool(a and b) and (a == b or a in b or b in a or SequenceMatcher(None, a, b).ratio() >= 0.85)


def _same_product(item: dict, candidate: CatalogProduct, similarity: float) -> bool:
    return (
        similarity >= PRODUCT_MATCH_THRESHOLD
        and brands_match(item["brand"], candidate.brand)
        and names_compatible(item["name"], candidate.name)
        and (not item.get("category") or item["category"] == candidate.category)
    )


def _snapshot(p: CatalogProduct) -> dict:
    return {"catalog_id": p.id, "name": p.name, "brand": p.brand, "category": p.category,
            "usage": p.usage, "ingredients": p.ingredients}


async def remember_products(items: list[dict], ingredients_source: str) -> list[Optional[dict]]:
    """Match each product to the catalog, adding the ones we haven't seen.

    Returns the catalog record for each item (None if the database is unavailable).
    Ingredient lists are filled in from whichever side has them; a list read off a
    label or product page replaces one a user typed.
    """
    try:
        await db.init_db()
        async with db.Session() as s:
            ids = [db.product_id(i["brand"], i["name"]) for i in items]
            known = {p.id: p for p in (await s.execute(
                select(CatalogProduct).where(CatalogProduct.id.in_(set(ids)))
            )).scalars()}

            matched: list[Optional[CatalogProduct]] = [known.get(pid) for pid in ids]
            created: set[str] = set()
            todo = [i for i, m in enumerate(matched) if m is None]
            if todo:
                vectors = await embeddings.embed([f"{items[i]['brand']} {items[i]['name']}" for i in todo])
                near = await db.nearest(s, CatalogProduct, vectors, limit=5) if vectors else [[] for _ in todo]
                for n, i in enumerate(todo):
                    item = items[i]
                    match = next((c for c, sim in near[n] if _same_product(item, c, sim)), None)
                    if match is None and ids[i] in known:  # duplicate within this request
                        match = known[ids[i]]
                    if match is None:
                        match = CatalogProduct(
                            id=ids[i], brand=item["brand"].strip(), name=item["name"].strip(),
                            brand_key=db.brand_key(item["brand"]), name_key=db.name_key(item["name"]),
                            category=item.get("category") or "serum", usage=item.get("usage") or "AM/PM",
                            embedding=vectors[n] if vectors else None,
                            embedding_model=embeddings.MODEL if vectors else None,
                            created_at=db.now(), hit_count=0,
                        )
                        s.add(match)
                        known[ids[i]] = match
                        created.add(match.id)
                    else:
                        log.info("Matched product %r to catalog %r", item["name"], match.name)
                    matched[i] = match

            for item, p in zip(items, matched):
                if p.id not in created:
                    p.hit_count = (p.hit_count or 0) + 1
                ingr = (item.get("ingredients") or "").strip()
                if ingr and (not p.ingredients or (ingredients_source == "extracted" and p.ingredients_source != "extracted")):
                    p.ingredients, p.ingredients_source = ingr, ingredients_source
            await s.commit()
            return [_snapshot(p) for p in matched]
    except Exception:
        log.exception("Product catalog update failed")
        return [None for _ in items]


async def product_for_source(source_type: str, ref: str) -> Optional[dict]:
    """The catalog product we extracted from this exact URL or photo before, if any."""
    try:
        await db.init_db()
        async with db.Session() as s:
            src = await s.get(ProductSource, db.source_key(source_type, ref))
            if src:
                p = await s.get(CatalogProduct, src.product_id)
                if p:
                    src.hit_count += 1
                    await s.commit()
                    return _snapshot(p)
    except Exception:
        log.exception("Product source lookup failed")
    return None


async def link_source(source_type: str, ref: str, product_id: str) -> None:
    try:
        async with db.Session() as s:
            await s.merge(ProductSource(
                source_key=db.source_key(source_type, ref), product_id=product_id,
                source_type=source_type, source_ref=ref if source_type == "url" else None,
                created_at=db.now(), hit_count=0,
            ))
            await s.commit()
    except Exception:
        log.exception("Saving product source failed")


# --- routine context (the retrieval step before the agent runs) ----------------------

def split_ingredients(text: Optional[str]) -> list[str]:
    parts = re.split(r"[,;\n•]", text or "")
    return [p.strip() for p in parts if 1 < len(p.strip()) <= 80][:80]


async def prepare_routine(products: list[dict]) -> list[dict]:
    """Attach catalog ids and fill in ingredient lists we already know."""
    catalog = await remember_products(products, ingredients_source="user")
    out = []
    for p, c in zip(products, catalog):
        p = dict(p)
        if c:
            p["catalog_id"] = c["catalog_id"]
            if not (p.get("ingredients") or "").strip() and c["ingredients"]:
                p["ingredients"] = c["ingredients"]
                p["ingredients_from_catalog"] = True
        out.append(p)
    return out


async def routine_context(products: list[dict]) -> str:
    """Everything stored that's relevant to this routine, as text for the agent."""
    per_product = [(p["name"], split_ingredients(p.get("ingredients"))) for p in products]
    all_names = [n for _, names in per_product for n in names]
    if not all_names:
        return ""
    keys = await resolve_ingredients(all_names)
    product_keys = [(name, sorted({keys[n] for n in names if n in keys})) for name, names in per_product]
    every_key = {k for _, ks in product_keys for k in ks}

    learned = await _learned_conflicts({e for k in every_key for e in expand(k)})
    conflicts, cleared, seen = [], [], set()
    for (pa, ka), (pb, kb) in combinations(product_keys, 2):
        for a in ka:
            for b in kb:
                if a == b or (pa, pb, _pair(a, b)) in seen:
                    continue
                seen.add((pa, pb, _pair(a, b)))
                v = _verdict(a, b, learned)
                if v is None:
                    continue
                line = f"{pa} ({v['ingredient_a']}) + {pb} ({v['ingredient_b']})"
                if v["severity"] == "none":
                    cleared.append(f"- {line}: researched, no conflict" +
                                   (f" (source: {v['source_url']})" if v["source_url"] else ""))
                else:
                    conflicts.append(
                        f"- {line}: {v['severity']}. {v['reason']} What to do: {v['recommendation']} "
                        f"[{v['source']}" + (f", {v['source_url']}" if v["source_url"] else "") + "]"
                    )

    research = []
    try:
        async with db.Session() as s:
            rows = (await s.execute(select(Ingredient).where(
                Ingredient.key.in_(every_key), Ingredient.summary.is_not(None)
            ))).scalars().all()
            for r in rows:
                if db.fresh(r.researched_at, db.INGREDIENT_TTL_DAYS):
                    r.hit_count += 1
                    research.append(f"- {display_name(r.key)}: {r.summary}")
            await s.commit()
    except Exception:
        log.exception("Loading stored research failed")

    lines = [
        "## What GlowRhythm already knows about this routine",
        "This comes from GlowRhythm's knowledge base and has already been checked. Do not call "
        "check_ingredient_conflicts for the pairs below, and do not call search_ingredient_info for "
        "ingredients that already have research below.",
        "",
        "Ingredients recognised in each product:",
        *[f"- {name}: {', '.join(display_name(k) for k in ks) or 'no ingredient list'}" for name, ks in product_keys],
    ]
    if conflicts:
        lines += ["", "Known conflicts between these products:", *conflicts]
    if cleared:
        lines += ["", "Pairs already researched and found fine:", *cleared]
    if research:
        lines += ["", "Stored ingredient research:", *research]
    return "\n".join(lines)


# --- maintenance -------------------------------------------------------------------

async def backfill_embeddings(batch: int = 200) -> dict:
    """Embed stored rows that have no embedding, or one from a different model."""
    if not embeddings.available():
        raise SystemExit("VOYAGE_API_KEY is not set.")
    await db.init_db()
    await _ensure_curated()
    done = {"ingredients": 0, "products": 0}
    for label, model, text_of in (
        ("ingredients", Ingredient, lambda r: _curated_text(CURATED[r.key]) if r.key in CURATED else r.display_name),
        ("products", CatalogProduct, lambda r: f"{r.brand} {r.name}"),
    ):
        while True:
            async with db.Session() as s:
                rows = (await s.execute(select(model).where(or_(
                    model.embedding_model.is_(None), model.embedding_model != embeddings.MODEL
                )).limit(batch))).scalars().all()
                if not rows:
                    break
                vectors = await embeddings.embed([text_of(r) for r in rows])
                if not vectors:
                    raise SystemExit("Embedding request failed; try again later.")
                for r, v in zip(rows, vectors):
                    r.embedding, r.embedding_model = v, embeddings.MODEL
                await s.commit()
                done[label] += len(rows)
    return done

