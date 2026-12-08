# GlowRhythm

GlowRhythm looks at the skincare products you already use and tells you:

- which products clash, and what to do about it
- what order to apply them in, morning and night
- what the key ingredients actually do, with sources
- what's missing for your skin type and goals

You can type products in, paste a product page link, or upload a photo of the bottle.

## How it works

A FastAPI backend runs a Claude agent with a small set of tools: an ingredient conflict checker, an application-order planner, web search for ingredient research (Tavily), and web search for product recommendations. The Next.js frontend sends the routine and shows the results.

Everything the agent learns is saved in Postgres. That includes products, ingredient research, conflicts between ingredients, and finished analyses. The next time someone asks about the same thing, GlowRhythm answers from the database instead of searching the web or asking Claude again.

```
frontend (Next.js)  ──►  backend (FastAPI)  ──►  Claude agent + tools
                              │
                              ▼
                     Postgres + pgvector (Neon)
                     products, ingredients, conflicts,
                     research, cached analyses
```

## How matching works

The point of the database is to avoid looking the same thing up twice. That depends on recognising when two inputs are the same thing, and also on not merging things that only look alike.

**Products.** Each product is stored once in a catalog.
1. Names are normalised first: case, punctuation, filler words like "facial", and pack sizes are ignored. "CeraVe Hydrating Facial Cleanser 236ml" and "cerave hydrating cleanser" become the same key. Strengths are kept, so The Ordinary Retinol 0.2% and Retinol 1% stay separate.
2. If there's no exact match, the name is embedded (Voyage AI) and compared with stored products using pgvector. A match needs high similarity, the same brand, the same category, and no conflicting words. "Foaming Cleanser" and "Hydrating Cleanser" are never merged, however similar their embeddings are.
3. When a product matches, its stored ingredient list is reused. Someone who types just a product name still gets a full ingredient check.

Photos and product links are also remembered, so the same link is never sent to Claude twice.

**Ingredients.** Each ingredient has one canonical name.
1. `backend/data/ingredients.json` is a hand-checked list of ingredients, their other names (L-ascorbic acid is vitamin C, retinal is retinaldehyde), and their families (tretinoin and adapalene are retinoids, glycolic acid is an AHA).
2. Names not in that list are matched against stored ingredients by embedding, with a strict 0.95 similarity cutoff. Every match is saved in `ingredient_aliases` with its score so it can be checked later.
3. Anything still unmatched is stored as a new ingredient, so the next lookup for it is exact.

**Conflicts are never matched by similarity.** Retinol, retinal and retinyl palmitate are close together in embedding space but behave differently on skin. Conflicts are looked up only by exact canonical ingredient pair, plus the families each ingredient belongs to. Two sources feed them:
- `backend/data/conflicts.json`, a reviewed list. It always takes priority.
- `ingredient_conflicts`, verdicts the agent saved after researching a pair on the web, each with a source URL. A pair found to be fine is saved too, as severity `none`, so it isn't researched again.

**Before the agent runs**, the backend collects everything it already knows about the routine: the recognised ingredients in each product, known conflicts between them, and stored research. This goes into the prompt, and the agent is told not to look any of it up again. This is the retrieval step. It works by exact lookups on the structured tables, which is more reliable than free-text vector search for this kind of data.

If the Voyage key is missing or the service is down, matching falls back to exact names and nothing breaks.

## Data model

| Table | What it holds |
|---|---|
| `catalog_products` | One row per real product: brand, name, category, AM/PM use, ingredient list, embedding |
| `product_sources` | Product links and photos already extracted, pointing to their catalog product |
| `ingredients` | One row per canonical ingredient, with embedding and any stored web research |
| `ingredient_aliases` | Other spellings learned through embedding matches, with their similarity scores |
| `ingredient_conflicts` | Researched verdicts for ingredient pairs, with source URLs |
| `search_cache` | Cached product recommendation searches |
| `analyses` | Every finished analysis; also serves as the cache for identical routines |

Tables are created automatically on startup. Data in the older `ingredient_research` and `products` tables is copied across once. The old tables are left in place.

## Running it locally

You need Python 3.12 and Node 20 or newer.

### Backend

```bash
cd backend
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then fill in your keys
uvicorn main:app --reload --port 8000
```

Without `DATABASE_URL`, the backend uses a local SQLite file (`backend/glowrhythm.db`). Everything works the same, except similarity search runs in Python instead of in Postgres.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Environment variables

Backend (`backend/.env`):

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes | Claude, for the analysis agent and for reading product photos and pages |
| `TAVILY_API_KEY` | recommended | Web search for ingredient research and recommendations |
| `VOYAGE_API_KEY` | recommended | Embeddings for product and ingredient matching. Voyage's free allowance covers this app comfortably |
| `DATABASE_URL` | in production | Postgres connection string. Needs the `vector` extension, which Neon supports |
| `FRONTEND_URL` | in production | Deployed frontend URL(s), comma-separated, for CORS |
| `PRODUCT_MATCH_THRESHOLD` | no | Similarity needed to treat two product names as the same (default 0.90) |
| `INGREDIENT_MATCH_THRESHOLD` | no | Same for ingredient names (default 0.95) |
| `EMBEDDING_MODEL` | no | Voyage model (default `voyage-3.5-lite`) |
| `INGREDIENT_TTL_DAYS`, `RECOMMENDATION_TTL_DAYS`, `ANALYSIS_TTL_DAYS` | no | How long stored research stays fresh (90, 30, 30) |

Frontend (`frontend/.env.local`):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend URL, e.g. `http://localhost:8000` |

## Deploying

The frontend and backend are separate Vercel projects. Use Neon for Postgres and set `DATABASE_URL` on the backend project.

After adding `VOYAGE_API_KEY` for the first time, or after changing `EMBEDDING_MODEL`, embed the rows already stored:

```bash
cd backend
python backfill.py
```

`GET /api/cache/stats` shows how much is stored and how often it's been reused.

## Project layout

```
backend/
  main.py          API routes
  agent.py         Claude agent loop
  tools.py         tools the agent can call
  prompts.py       system prompt
  knowledge.py     product/ingredient matching, conflict lookup, routine context
  db.py            tables, Postgres/SQLite setup, vector search
  embeddings.py    Voyage AI client
  extract.py       reads products from photos and links
  backfill.py      embeds stored rows
  data/
    ingredients.json   curated ingredients, other names, families
    conflicts.json     curated ingredient conflicts
frontend/
  app/             pages (routine input, results)
  components/      UI
  lib/api.ts       API client
```

## Adding to the curated data

To teach GlowRhythm a new ingredient or conflict permanently, edit the JSON files in `backend/data/`. Conflicts can use an ingredient key or a family (`aha`, `bha`, `retinoid`). The backend checks on startup that every conflict refers to a known ingredient or family.

## Limitations

- GlowRhythm is not medical advice. Check with a dermatologist before starting strong actives.
- The similarity cutoffs are set conservatively and haven't yet been tuned on real data. Review learned matches with `SELECT * FROM ingredient_aliases ORDER BY similarity;` and adjust the cutoffs if needed.
- Conflicts the agent saves come from web sources, not from a reviewed list. They're labelled as research, and the curated list always wins.
