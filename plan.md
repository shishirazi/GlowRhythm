# Glowgorithm — Full Stack Build Plan
> AI-powered skincare routine assistant with web search, conflict detection, product ordering, and recommendations.

---

## Project Overview

**App Name:** Glowgorithm  
**Description:** An AI agent app that helps users build and optimize their skincare routine. Users input the products they currently use, and the AI analyzes conflicts, suggests the correct application order, searches the web for ingredient research, and recommends new products to add.

**Stack:**
- **Frontend:** Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Backend:** FastAPI (Python)
- **AI:** Claude API (claude-sonnet-4-6) with tool use / agentic loop
- **Web Search:** Tavily API (or Brave Search API) for ingredient research
- **Package Manager:** npm (frontend), pip (backend)

---

## Core Features (V1)

1. **Routine Input** — User enters their current skincare products (name, brand, AM/PM usage)
2. **Conflict Checker** — Detects ingredient conflicts (e.g., Retinol + AHAs, Vitamin C + Niacinamide)
3. **Product Order Recommender** — Suggests correct application order (thinnest to thickest, pH considerations)
4. **Web Search for Ingredients** — Searches for ingredient safety, research, and efficacy data
5. **New Product Recommendations** — Suggests products to add based on skin goals and routine gaps

---

## Folder Structure

```
glowgorithm/
├── frontend/                  # Next.js app
│   ├── app/
│   │   ├── page.tsx           # Home / routine input
│   │   ├── results/page.tsx   # Analysis results page
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ProductInput.tsx       # Form to add products
│   │   ├── RoutineList.tsx        # Display current routine
│   │   ├── ConflictCard.tsx       # Show conflicts
│   │   ├── OrderCard.tsx          # Show suggested order
│   │   ├── RecommendationCard.tsx # New product suggestions
│   │   └── LoadingAgent.tsx       # Animated loading state
│   ├── lib/
│   │   └── api.ts             # API client functions
│   └── types/
│       └── index.ts           # Shared TypeScript types
│
├── backend/                   # FastAPI app
│   ├── main.py                # FastAPI entry point
│   ├── agent.py               # Claude agentic loop
│   ├── tools.py               # Tool definitions (search, conflict DB)
│   ├── prompts.py             # System prompts
│   ├── models.py              # Pydantic request/response models
│   ├── data/
│   │   └── conflicts.json     # Known ingredient conflict database
│   └── requirements.txt
│
└── README.md
```

---

## Backend Implementation

### `requirements.txt`
```
fastapi
uvicorn
anthropic
httpx
python-dotenv
pydantic
```

### `models.py` — Pydantic Models
```python
class Product(BaseModel):
    name: str
    brand: str
    category: str  # e.g. "cleanser", "serum", "moisturizer", "spf"
    usage: str     # "AM", "PM", or "AM/PM"
    ingredients: Optional[str] = None  # optional raw ingredients list

class RoutineRequest(BaseModel):
    products: list[Product]
    skin_type: str       # "oily", "dry", "combination", "sensitive", "normal"
    skin_goals: list[str]  # e.g. ["anti-aging", "brightening", "acne"]

class RoutineAnalysis(BaseModel):
    conflicts: list[dict]
    suggested_order: list[dict]
    ingredient_insights: list[dict]
    recommendations: list[dict]
    summary: str
```

### `tools.py` — Claude Tool Definitions

Define these tools for the Claude agent:

1. **`search_ingredient_info`**
   - Input: `ingredient_name: str`
   - Action: Calls web search API for ingredient research, studies, safety info
   - Returns: Summary of findings

2. **`check_ingredient_conflicts`**
   - Input: `ingredient_a: str, ingredient_b: str`
   - Action: Checks local `conflicts.json` database + optionally web searches
   - Returns: Conflict details, severity, explanation

3. **`get_product_recommendations`**
   - Input: `skin_type: str, goals: list[str], routine_gaps: list[str]`
   - Action: Web searches for highly-rated products that fill identified gaps
   - Returns: List of recommended products with reasons

4. **`determine_application_order`**
   - Input: `products: list[Product]`
   - Action: Uses pH rules, texture rules, and ingredient interactions to sort products
   - Returns: Ordered list with reasoning for each placement

### `agent.py` — Agentic Loop
```python
# Use Anthropic client with tool_use
# Run multi-turn agent loop until model stops calling tools
# Pass full product list and skin profile in system prompt
# Stream or return final structured response
```

### `prompts.py` — System Prompt
```
You are Glowgorithm, an expert AI skincare advisor. Your job is to:
1. Analyze the user's current skincare routine for ingredient conflicts
2. Determine the correct product application order
3. Research ingredients using web search to provide evidence-based insights
4. Recommend new products that complement their existing routine

Always be specific, reference ingredients by name, explain your reasoning,
and cite sources when using web search results.
```

### `main.py` — FastAPI Routes
```
POST /api/analyze      → Run full agent analysis on submitted routine
GET  /api/health       → Health check
```

---

## Frontend Implementation

### `types/index.ts`
```typescript
export interface Product {
  id: string
  name: string
  brand: string
  category: string
  usage: 'AM' | 'PM' | 'AM/PM'
  ingredients?: string
}

export interface RoutineAnalysis {
  conflicts: Conflict[]
  suggested_order: OrderedProduct[]
  ingredient_insights: IngredientInsight[]
  recommendations: Recommendation[]
  summary: string
}
```

### Pages

**`app/page.tsx` — Home**
- Hero section with Glowgorithm branding
- "Build Your Routine" form
  - Skin type selector (dropdown)
  - Skin goals multi-select (checkboxes)
  - Product input form (add products one by one)
  - Dynamic list of added products with remove option
- "Analyze My Routine" CTA button
- On submit: POST to `/api/analyze`, navigate to `/results`

**`app/results/page.tsx` — Results**
- 4 tabbed sections or stacked cards:
  - ⚠️ Conflicts
  - ✅ Application Order
  - 🔬 Ingredient Insights
  - ✨ Recommendations
- Each card shows reasoning, severity badges, sources
- "Start Over" button

### Key Components

**`ProductInput.tsx`**
- Fields: Product name, Brand, Category (dropdown), AM/PM toggle, Ingredients (optional textarea)
- Validates required fields before adding

**`ConflictCard.tsx`**
- Shows conflicting products, conflict severity (High/Medium/Low badge)
- Explanation of why it's a conflict and what to do about it

**`OrderCard.tsx`**
- Numbered list of products in correct application order
- AM routine and PM routine tabs
- Short note explaining placement of each product

**`RecommendationCard.tsx`**
- Product name, category, why it's recommended
- Link to search/buy (optional)

**`LoadingAgent.tsx`**
- Animated loading state showing agent steps:
  "Checking conflicts… Researching ingredients… Determining order… Finding recommendations…"

---

## Environment Variables

```env
# Backend (.env)
ANTHROPIC_API_KEY=your_key_here
TAVILY_API_KEY=your_key_here   # or BRAVE_SEARCH_API_KEY

# Frontend (.env.local)
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Data: `conflicts.json`

Seed file with known ingredient conflicts:

```json
[
  {
    "ingredient_a": "retinol",
    "ingredient_b": "aha",
    "severity": "high",
    "reason": "Both are exfoliants; combined use causes irritation and barrier damage.",
    "recommendation": "Use on alternate nights."
  },
  {
    "ingredient_a": "vitamin c",
    "ingredient_b": "niacinamide",
    "severity": "low",
    "reason": "Can reduce efficacy of Vitamin C at high concentrations.",
    "recommendation": "Use at different times of day or use a stable form of Vitamin C."
  },
  {
    "ingredient_a": "retinol",
    "ingredient_b": "benzoyl peroxide",
    "severity": "high",
    "reason": "Benzoyl peroxide oxidizes and deactivates retinol.",
    "recommendation": "Do not use together. Use on alternate nights."
  }
]
```
Expand this list with 20-30 common conflicts.

---

## Application Order Rules

The agent should apply these rules when determining order:

1. **Cleansers** always go first
2. **Toners** before serums
3. **pH-sensitive actives** (Vitamin C, AHAs, BHAs) applied first on clean skin
4. **Serums** from thinnest to thickest consistency
5. **Eye creams** before moisturizers
6. **Moisturizers** seal in previous layers
7. **Face oils** go over moisturizer (they don't penetrate well through moisturizer anyway)
8. **SPF** always last in AM routine
9. **Retinoids** only in PM, after serums, before moisturizer

---

## Styling Guidelines

- **Primary color:** Soft blush / warm rose (`#F4A6B0` or similar)
- **Accent:** Deep green (`#2D6A4F`) for trust/nature feel
- **Background:** Off-white / cream (`#FDFAF6`)
- **Font:** Inter or Plus Jakarta Sans
- **Vibe:** Clean, modern, approachable — think spa meets tech
- Use Tailwind utility classes throughout
- Card-based layout with subtle shadows
- Severity badges: red (high), amber (medium), green (low)

---

## Dev Setup Instructions

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## Build Order for Claude Code

Build in this sequence:

1. **Backend first**
   - `models.py` → `conflicts.json` → `tools.py` → `prompts.py` → `agent.py` → `main.py`
   - Test with `curl` or Postman before touching frontend

2. **Frontend second**
   - `types/index.ts` → `lib/api.ts` → individual components → pages

3. **Integration last**
   - Wire frontend to live backend
   - Test full flow end to end
   - Handle loading, error, and empty states

---

## Stretch Goals (V2)

- User accounts + saved routines (Supabase or PlanetScale)
- Product barcode/photo scanner (upload product image, extract name)
- Morning vs. Evening routine builder with drag-and-drop reordering
- Skin progress journal
- "Dupe finder" — find affordable alternatives to expensive products
- Shareable routine link

---

## Notes for Claude Code

- Use `anthropic` Python SDK with `tools` parameter for the agentic loop
- The agent should run until `stop_reason == "end_turn"` (no more tool calls)
- Stream the response if possible for better UX
- Handle tool errors gracefully — if web search fails, fall back to local knowledge
- Keep the FastAPI route simple — one endpoint does everything
- Use `pydantic` for all request/response validation
- Add CORS middleware to FastAPI so Next.js frontend can connect locally