# GlowRhythm

GlowRhythm looks at the skincare products you already use and tells you:

- which products clash, and what to do about it
- what order to apply them in, morning and night
- what the key ingredients actually do, with sources
- what's missing for your skin type and goals

You can type products in, paste a product page link, or upload a photo of the bottle.

## Contents

- [How it works](#how-it-works)
- [The knowledge base](#the-knowledge-base)
  - [Why it exists](#why-it-exists)
  - [What embeddings are](#what-embeddings-are)
  - [Where embeddings are used, and where they aren't](#where-embeddings-are-used-and-where-they-arent)
  - [Matching a product](#matching-a-product)
  - [Matching an ingredient](#matching-an-ingredient)
  - [Looking up conflicts](#looking-up-conflicts)
  - [The retrieval step before the agent runs](#the-retrieval-step-before-the-agent-runs)
  - [A full request, step by step](#a-full-request-step-by-step)
  - [What happens without a Voyage key](#what-happens-without-a-voyage-key)
  - [Tuning and checking matches](#tuning-and-checking-matches)
- [Data model](#data-model)
- [Running it locally](#running-it-locally)
- [Environment variables](#environment-variables)
- [Deploying](#deploying)
- [Project layout](#project-layout)
- [Adding to the curated data](#adding-to-the-curated-data)
- [Limitations](#limitations)

## How it works

A FastAPI backend runs a Claude agent with a small set of tools:

| Tool | What it does |
|---|---|
| `check_ingredient_conflicts` | Looks up whether two ingredients clash |
| `record_ingredient_conflict` | Saves what the agent found out about a pair from the web |
| `search_ingredient_info` | Researches an ingredient on the web (Tavily) |
| `determine_application_order` | Sorts products into AM and PM order |
| `get_product_recommendations` | Searches the web for products that fill gaps |

The Next.js frontend sends the routine and shows the results.

```
frontend (Next.js)
      │
      ▼
backend (FastAPI)
  main.py         API routes
      │
      ├── agent.py + tools.py     Claude does the reasoning
      │
  knowledge.py    decides what counts as "the same" product, ingredient or conflict
      │
      ├── embeddings.py           Voyage AI turns names into vectors
      │
  db.py           tables and queries
      │
      ▼
Postgres + pgvector (Neon), or SQLite when running locally
```

## The knowledge base

### Why it exists

Each analysis costs money and time. Claude reads product photos and pages, Tavily searches the web, and the agent reasons over the results. Most of that work repeats: many people use the same CeraVe cleanser, and many routines pair a retinoid with an acid.

So everything GlowRhythm learns is stored:

- products and their ingredient lists
- web research about each ingredient
- conflicts between ingredient pairs
- finished analyses

The next time the same thing comes up, it's answered from the database.

The hard part is knowing when two inputs are "the same thing". People type product names in many ways:

```
CeraVe Hydrating Facial Cleanser 236ml
cerave hydrating cleanser
Cera Ve Hydrting Cleanser
```

Ingredient lists vary just as much. "L-Ascorbic Acid", "ascorbic acid" and "Vitamin C" are the same ingredient. If none of these were recognised as the same, the database would fill with duplicates and every lookup would miss.

The opposite mistake is worse. Some things look alike but aren't the same:

```
CeraVe Hydrating Cleanser    vs   CeraVe Foaming Cleanser      (different products)
The Ordinary Retinol 0.2%    vs   The Ordinary Retinol 1%      (different strengths)
retinol                      vs   retinal                      (different ingredients)
```

Treating those as the same could tell someone a combination is safe when it isn't. The matching rules below are built to catch the first kind of variation without making the second kind of mistake.

### What embeddings are

An embedding model turns a piece of text into a list of numbers, called a vector. GlowRhythm uses Voyage AI's `voyage-3.5-lite`, which produces 1,024 numbers per text. The model is trained so that texts with similar meaning get similar vectors.

How close two vectors are is measured with **cosine similarity**, a score from -1 to 1. Identical texts score 1.0, close variants score high, and unrelated texts score lower. These are real `voyage-3.5-lite` scores:

| Score | Pair | Actually the same? |
|---|---|---|
| 0.975 | Paula's Choice 2% BHA Liquid Exfoliant / Paulas Choice BHA Liquid Exfoliant 2% | yes |
| 0.967 | CeraVe Hydrating Cleanser / CeraVe Hydrating Facial Cleanser | yes |
| 0.964 | CeraVe Hydrating Cleanser / Cera Ve Hydrting Cleanser | yes (typos) |
| 0.926 | The Ordinary Retinol 0.2% in Squalane / The Ordinary Retinol 1% in Squalane | **no** |
| 0.888 | CeraVe Hydrating Cleanser / CeraVe Foaming Cleanser | **no** |
| 0.819 | CeraVe Hydrating Cleanser / La Roche-Posay Toleriane Hydrating Cleanser | **no** |

For product names, the scores split well: same products scored 0.96 or more, different ones 0.93 or less. But different strengths of the same retinol scored 0.926, which is very close. Embeddings measure how alike two pieces of text are, not whether they are the same product. That's why a high score is never enough on its own, and every match also goes through the checks below.

Ingredient names are a different story:

| Score | Pair | Actually the same? |
|---|---|---|
| 0.833 | retinyl palmitate / retinyl propionate | **no** |
| 0.830 | butylene glycol / propylene glycol | **no** |
| 0.816 | niacinamid / niacinamide | yes (typo) |
| 0.661 | retinol / retinal | **no** |
| 0.646 | tocopheryl acetate / tocopherol | related, not the same |
| 0.384 | ascorbyl glucoside / vitamin c | **no** |

A misspelled ingredient scored *lower* than two genuinely different ingredients. Short chemical names don't give the model enough to tell them apart, so no cutoff separates the same from the different. That's why ingredients depend mainly on the curated list, and the embedding cutoff for ingredients is set so high (0.95) that it only accepts near-identical spellings.

Vectors are stored in Postgres using the **pgvector** extension. pgvector adds a `vector` column type and a `<=>` operator that gives cosine distance (1 minus similarity). That lets a single SQL query find the closest stored products to a new name. When running locally on SQLite, vectors are stored as JSON text and compared in Python instead.

Anthropic doesn't offer an embeddings API, so a separate provider is needed. Voyage is the provider Anthropic recommends, and its free allowance covers this app comfortably, since product and ingredient names are short.

### Where embeddings are used, and where they aren't

| Question | How it's answered | Embeddings? |
|---|---|---|
| Is this the same product as one we've stored? | Exact normalised name first, then similarity plus strict checks | Yes, as a fallback |
| Is this the same ingredient as one we know? | Curated name list first, then similarity at a strict cutoff | Yes, as a fallback |
| Do these two ingredients conflict? | Exact lookup by ingredient pair and family | **Never** |
| What do we already know about this routine? | Exact lookups by canonical ingredient | No |

Embeddings only ever answer "is this a different spelling of something we already have?" Everything to do with safety goes through exact lookups on hand-checked data.

### Matching a product

Code: `knowledge.remember_products()`.

**Step 1: normalise the name.** Lowercase it, strip punctuation, drop filler words ("the", "in", "facial", "face", "skin", "with"...) and pack sizes ("236ml", "1oz"). Strengths with a `%` are kept. The brand is normalised the same way, with a leading "The" removed.

```
CeraVe  /  Hydrating Facial Cleanser 236ml   →   cerave  /  hydrating cleanser
The Ordinary  /  Niacinamide 10% + Zinc 1%   →   ordinary  /  niacinamide 10% zinc 1%
```

The product's id is a hash of the normalised brand and name, so the first two inputs in the earlier example map to the same row with no embedding needed.

**Step 2: similarity search.** If there's no exact match, `"<brand> <name>"` is embedded and the five closest stored products are fetched with pgvector. A candidate is accepted only if **all** of these are true:

1. Cosine similarity is at least `PRODUCT_MATCH_THRESHOLD` (default 0.94, between the lowest "same" score and the highest "different" score in the table above).
2. The brands match after normalising. Either they're equal, one contains the other, or they're at least 85% alike letter by letter, which covers "CeraVe" vs "Cera Ve".
3. The category is the same (cleanser, serum, and so on).
4. The names don't each have a word the other lacks. "Hydrating" vs "Hydrting" is close enough to count as the same word. "Foaming" vs "Hydrating" is not, so those two are never merged. One name having extra words is fine ("Hydrating Cleanser" vs "Hydrating Gentle Cleanser"). Numbers must match exactly, so "0.2%" and "1%" stay apart.

**Step 3: store or reuse.** If nothing passes, the product is added to the catalog with its embedding. If something matches, the stored product is reused:

- If the user didn't type an ingredient list, the stored list is filled in. That means someone who types only "CeraVe Hydrating Cleanser" still gets a full ingredient check.
- An ingredient list read from a label or product page replaces one that a user typed by hand.

**Links and photos.** Every product link or photo that Claude has read is saved in `product_sources`, pointing at its catalog product. The same link or the same photo is never sent to Claude twice. A new photo of a known product is read once, then matched to the existing catalog entry instead of creating a duplicate.

### Matching an ingredient

Code: `knowledge.resolve_ingredients()`.

Every ingredient name is turned into one canonical key. That key is what research and conflicts are stored under. First the name is normalised: lowercased, with brackets, percentages and punctuation removed (`"L-Ascorbic Acid 15%"` → `"l-ascorbic acid"`). Then these are tried in order, stopping at the first hit:

1. **Curated list** (`backend/data/ingredients.json`). About 40 hand-checked ingredients, each with its other names and the families it belongs to:
   ```json
   {"key": "retinaldehyde", "name": "Retinaldehyde (retinal)",
    "aliases": ["retinal"], "groups": ["retinoid"]}
   ```
   `"l-ascorbic acid"` → `vitamin c`, `"retinal"` → `retinaldehyde`, `"HA"` → `hyaluronic acid`.
2. **Learned aliases.** Spellings matched by embedding on an earlier request, stored in `ingredient_aliases`.
3. **Stored ingredients.** An ingredient seen before under exactly this name.
4. **Similarity search.** The name is embedded and compared with every stored ingredient. It's accepted only at `INGREDIENT_MATCH_THRESHOLD` (default **0.95**). As the scores above show, embeddings can't reliably separate ingredient names, so this step rarely fires and is a safety net rather than the main mechanism. Merging two different ingredients could hide a real conflict, so the cutoff stays strict. To teach GlowRhythm a new spelling, add it to `ingredients.json`. Each accepted match is written to `ingredient_aliases` with its similarity score, so the next lookup is exact and every match can be checked later.
5. **New ingredient.** If nothing matched, the name is stored as a new ingredient with its embedding. The next time it appears, step 3 finds it.

For curated ingredients, the text that gets embedded includes their other names ("Retinaldehyde (retinal); also called retinal"), which gives new spellings more to match against.

All new names in a request are embedded in a single Voyage call. Names that are already known cost nothing.

### Looking up conflicts

Code: `knowledge.check_pair()` and `knowledge._verdict()`.

Conflicts are **never** found by similarity. Once both ingredients have canonical keys, the lookup is exact.

**Families.** Each ingredient is expanded to itself plus its families, and every pair of those is checked:

```
tretinoin      →  {tretinoin, retinoid}
glycolic acid  →  {glycolic acid, aha}

pairs checked: tretinoin+glycolic acid, tretinoin+aha,
               retinoid+glycolic acid, retinoid+aha  ← found in conflicts.json (high)
```

So one curated entry, "retinoid + AHA", covers every retinoid with every AHA, without needing to list each combination.

**Two sources of conflicts:**

| Source | Where | Notes |
|---|---|---|
| Curated | `backend/data/conflicts.json` | Hand-checked. Always takes priority. |
| Researched | `ingredient_conflicts` table | Saved by the agent after web research. Requires a source URL. |

When the agent checks a pair that neither source knows about, the tool answers `"unknown"` rather than "safe". If the pair involves strong actives, the agent researches it and saves the verdict with `record_ingredient_conflict`. That includes pairs it finds are fine (severity `none`), so they aren't researched again either. The agent can't overwrite or add to a pair the curated list already covers.

If several entries apply to a pair, the most severe one wins. On a tie, curated beats researched.

### The retrieval step before the agent runs

Code: `knowledge.routine_context()`.

This is the RAG part ("retrieval-augmented generation"): before Claude starts, fetch what's already known and include it in the prompt.

1. Split each product's ingredient list into names (commas, semicolons, new lines).
2. Map every name to its canonical key, as described above.
3. For every pair of ingredients **from different products**, look up conflicts.
4. Load stored web research for those ingredients that's still fresh (`INGREDIENT_TTL_DAYS`, 90 days by default).
5. Write it all into a section of the prompt:

```
## What GlowRhythm already knows about this routine
This comes from GlowRhythm's knowledge base and has already been checked. Do not call
check_ingredient_conflicts for the pairs below, and do not call search_ingredient_info
for ingredients that already have research below.

Ingredients recognised in each product:
- 2% BHA Liquid Exfoliant: green tea, Salicylic acid (BHA)
- Adapalene Gel 0.1%: Adapalene
- Niacinamide 10% + Zinc 1%: Niacinamide, Zinc PCA

Known conflicts between these products:
- 2% BHA Liquid Exfoliant (Salicylic acid (BHA)) + Adapalene Gel 0.1% (Adapalene): high.
  Both increase cell turnover... What to do: Use on alternate nights. [curated]

Stored ingredient research:
- Niacinamide: Calms redness and regulates oil...
```

The agent then only uses its tools for what's not covered.

Retrieval here means exact lookups on structured tables, not vector search over free text. GlowRhythm's knowledge is organised (products, ingredients, pairs), and an exact lookup returns precisely the right rows. Vector search over free-text notes would only make sense if there were a large amount of unorganised writing to search.

### A full request, step by step

`POST /api/analyze` with three products, one typed as `cerave hydrating cleanser` with no ingredients:

1. **Match products.** `cerave hydrating cleanser` normalises to the same id as the stored `CeraVe Hydrating Facial Cleanser`, so its stored ingredient list (ceramides, hyaluronic acid, glycerin) is filled in. The other two are matched or added to the catalog.
2. **Check the analysis cache.** The cache key is built from catalog ids, not the typed names, plus category, AM/PM, ingredients, skin type and goals. If anyone has analysed the same routine in the last 30 days, however they spelled it, that stored result is returned and the agent doesn't run.
3. **Retrieve.** Ingredients are mapped to canonical keys, and known conflicts and research are collected into the prompt section shown above.
4. **Run the agent.** Claude checks only unknown pairs and researches only unresearched ingredients. Anything new it finds is saved: ingredient research to `ingredients`, and conflict verdicts to `ingredient_conflicts`.
5. **Store.** The finished analysis goes into `analyses` and serves as the cache from then on.

`POST /api/extract-product` (link or photo):

1. Seen this exact link or photo before? Return the stored product.
2. Otherwise Claude reads it, then the result goes through product matching. A known product gets linked instead of duplicated.

### What happens without a Voyage key

Everything still works. `embeddings.embed()` returns nothing when there's no key, or when Voyage is down or rate-limited, and matching falls back to the exact steps:

- products still match on normalised brand and name, so case, filler words and pack sizes are still handled
- ingredients still match through the curated list and stored names
- conflicts and retrieval don't use embeddings, so they're unaffected

What's lost is typo tolerance ("Hydrting") and recognising unlisted spellings of ingredients. Rows stored without an embedding can be embedded later with `python backfill.py`.

### Tuning and checking matches

The cutoffs are based on a small set of test pairs (the tables above). Check them against real data as it comes in:

```sql
-- every ingredient spelling matched by similarity, weakest first
SELECT alias, ingredient_key, similarity FROM ingredient_aliases ORDER BY similarity;

-- conflicts the agent saved from research
SELECT key_a, key_b, severity, source_url FROM ingredient_conflicts ORDER BY created_at DESC;

-- most reused products
SELECT brand, name, hit_count FROM catalog_products ORDER BY hit_count DESC LIMIT 20;
```

- Wrong ingredient merges: raise `INGREDIENT_MATCH_THRESHOLD`, delete the bad alias row, and consider adding the spelling to `ingredients.json`.
- Duplicate products that should have matched: lower `PRODUCT_MATCH_THRESHOLD` slightly. The brand, category and word checks still guard against wrong merges.
- `GET /api/cache/stats` shows how many rows are stored, how often they've been reused, and whether embeddings are on.

**Changing the embedding model.** Each row records which model embedded it, and search only compares rows from the current model. After changing `EMBEDDING_MODEL`, run `python backfill.py` to re-embed everything.

**Scale.** Searches currently compare against every row, which is exact and fast for tens of thousands of rows. Past that, add a pgvector HNSW index. That requires fixing the vector size on the column, e.g. `vector(1024)`.

## Data model

| Table | What it holds |
|---|---|
| `catalog_products` | One row per real product: brand, name, normalised keys, category, AM/PM, ingredient list, embedding, times reused |
| `product_sources` | Links and photos already read, pointing to their catalog product |
| `ingredients` | One row per canonical ingredient: name, curated or learned, embedding, stored web research and sources |
| `ingredient_aliases` | Spellings learned through similarity matches, with their scores |
| `ingredient_conflicts` | Researched verdicts for ingredient pairs, with severity, advice and source URL |
| `search_cache` | Cached product recommendation searches |
| `analyses` | Every finished analysis; also serves as the cache for identical routines |

Tables are created automatically on startup, along with the pgvector extension on Postgres. Data in the older `ingredient_research` and `products` tables is copied across once. The old tables are left in place.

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
| `VOYAGE_API_KEY` | recommended | Embeddings for product and ingredient matching |
| `DATABASE_URL` | in production | Postgres connection string. Needs the `vector` extension, which Neon supports |
| `FRONTEND_URL` | in production | Deployed frontend URL(s), comma-separated, for CORS |
| `PRODUCT_MATCH_THRESHOLD` | no | Similarity needed to treat two product names as the same (default 0.94) |
| `INGREDIENT_MATCH_THRESHOLD` | no | Same for ingredient names (default 0.95) |
| `EMBEDDING_MODEL` | no | Voyage model (default `voyage-3.5-lite`) |
| `INGREDIENT_TTL_DAYS`, `RECOMMENDATION_TTL_DAYS`, `ANALYSIS_TTL_DAYS` | no | How long stored research stays fresh (90, 30, 30) |

Frontend (`frontend/.env.local`):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend URL, e.g. `http://localhost:8000` |

## Deploying

The frontend and backend are separate Vercel projects. Use Neon for Postgres and set `DATABASE_URL` and `VOYAGE_API_KEY` on the backend project.

After adding `VOYAGE_API_KEY` for the first time, or after changing `EMBEDDING_MODEL`, embed the rows already stored:

```bash
cd backend
python backfill.py
```

## Project layout

```
backend/
  main.py          API routes
  agent.py         Claude agent loop
  tools.py         tools the agent can call
  prompts.py       system prompt
  knowledge.py     product/ingredient matching, conflict lookup, retrieval before the agent runs
  db.py            tables, Postgres/SQLite setup, vector search
  embeddings.py    Voyage AI client
  extract.py       reads products from photos and links
  backfill.py      embeds stored rows that don't have an embedding yet
  data/
    ingredients.json   curated ingredients, other names, families
    conflicts.json     curated ingredient conflicts
frontend/
  app/             pages (routine input, results)
  components/      UI
  lib/api.ts       API client
```

## Adding to the curated data

To teach GlowRhythm something permanently, edit the JSON files in `backend/data/`.

- **New ingredient or spelling:** add an entry, or an alias to an existing one, in `ingredients.json`. Give it `groups` if it belongs to a family (`aha`, `bha`, `retinoid`).
- **New conflict:** add it to `conflicts.json`. Use either an ingredient key or a family, so one entry can cover a whole family.

The backend checks on startup that every conflict refers to a known ingredient or family, and refuses to start if one doesn't.

## Limitations

- GlowRhythm is not medical advice. Check with a dermatologist before starting strong actives.
- The similarity cutoffs are based on a small set of test pairs. Review the matches with the queries above once real data comes in.
- Voyage accounts without a payment method are limited to about 3 requests per minute. Past that, matching falls back to exact names until the limit resets. Add a payment method before real traffic arrives.
- Conflicts the agent saves come from web sources, not from a reviewed list. They're labelled as research, and the curated list always wins.
- Ingredient lists typed by users aren't checked. A list read from a label or product page replaces one typed by hand.
