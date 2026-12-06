import json
import os
from datetime import datetime
from pathlib import Path

import httpx

import db

# Load conflicts database
CONFLICTS_PATH = Path(__file__).parent / "data" / "conflicts.json"
with open(CONFLICTS_PATH) as f:
    CONFLICTS_DB: list[dict] = json.load(f)

TAVILY_API_KEY = os.getenv("TAVILY_API_KEY", "")

# --- Tool definitions for Claude API ---

TOOL_DEFINITIONS = [
    {
        "name": "search_ingredient_info",
        "description": "Search the web for information about a skincare ingredient — safety, efficacy, research studies, and usage tips.",
        "input_schema": {
            "type": "object",
            "properties": {
                "ingredient_name": {
                    "type": "string",
                    "description": "The name of the skincare ingredient to research."
                }
            },
            "required": ["ingredient_name"]
        }
    },
    {
        "name": "check_ingredient_conflicts",
        "description": "Check whether two skincare ingredients conflict with each other using the local conflict database.",
        "input_schema": {
            "type": "object",
            "properties": {
                "ingredient_a": {
                    "type": "string",
                    "description": "First ingredient name."
                },
                "ingredient_b": {
                    "type": "string",
                    "description": "Second ingredient name."
                }
            },
            "required": ["ingredient_a", "ingredient_b"]
        }
    },
    {
        "name": "get_product_recommendations",
        "description": "Search the web for highly-rated skincare product recommendations based on skin type, goals, and gaps in the current routine.",
        "input_schema": {
            "type": "object",
            "properties": {
                "skin_type": {
                    "type": "string",
                    "description": "The user's skin type (oily, dry, combination, sensitive, normal)."
                },
                "goals": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Skin goals like anti-aging, brightening, acne, hydration."
                },
                "routine_gaps": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Product categories missing from the routine (e.g. 'sunscreen', 'exfoliant')."
                }
            },
            "required": ["skin_type", "goals", "routine_gaps"]
        }
    },
    {
        "name": "determine_application_order",
        "description": "Determine the correct application order for a list of skincare products based on pH rules, texture, and ingredient interactions. Returns ordered AM and PM routines.",
        "input_schema": {
            "type": "object",
            "properties": {
                "products": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "brand": {"type": "string"},
                            "category": {"type": "string"},
                            "usage": {"type": "string"}
                        }
                    },
                    "description": "List of products with name, brand, category, and usage (AM/PM/AM/PM)."
                }
            },
            "required": ["products"]
        }
    }
]


# --- Tool implementations ---

async def search_ingredient_info(ingredient_name: str) -> str:
    """Return ingredient research, from the knowledge store if we have it, else from the web."""
    cached = await db.get_ingredient(ingredient_name)
    if cached:
        return f"Research for '{ingredient_name}' (from GlowRhythm knowledge base):\n{cached.summary}"

    if not TAVILY_API_KEY:
        return f"Web search unavailable (no API key). Based on general knowledge: {ingredient_name} is a common skincare ingredient. Please consult a dermatologist for specific advice."

    try:
        data = await _tavily_search(f"skincare ingredient {ingredient_name} benefits safety research")
        results = data.get("results", [])
        if not results:
            return f"No web results found for {ingredient_name}."

        summary = _format_results(results)
        await db.save_ingredient(ingredient_name, summary, [r.get("url") for r in results[:3] if r.get("url")])
        return f"Web research for '{ingredient_name}':\n{summary}"
    except Exception as e:
        return f"Web search failed for {ingredient_name}: {str(e)}. Falling back to local knowledge."


def check_ingredient_conflicts(ingredient_a: str, ingredient_b: str) -> str:
    """Check conflicts database for two ingredients."""
    a = ingredient_a.lower().strip()
    b = ingredient_b.lower().strip()

    for conflict in CONFLICTS_DB:
        ca = conflict["ingredient_a"].lower()
        cb = conflict["ingredient_b"].lower()
        if (a in ca or ca in a) and (b in cb or cb in b):
            return json.dumps(conflict)
        if (a in cb or cb in a) and (b in ca or ca in b):
            return json.dumps(conflict)

    return json.dumps({
        "ingredient_a": ingredient_a,
        "ingredient_b": ingredient_b,
        "severity": "none",
        "reason": "No known conflict found between these ingredients.",
        "recommendation": "Generally safe to use together."
    })


async def get_product_recommendations(skin_type: str, goals: list[str], routine_gaps: list[str]) -> str:
    """Return product recommendations, from the knowledge store if we have them, else from the web."""
    params = {
        "skin_type": skin_type.strip().lower(),
        "goals": sorted(g.strip().lower() for g in goals),
        "gaps": sorted(g.strip().lower() for g in routine_gaps),
    }
    cached = await db.get_search("recommendations", params, db.RECOMMENDATION_TTL_DAYS)
    if cached:
        return cached

    if not TAVILY_API_KEY:
        return f"Web search unavailable. General recommendation: For {skin_type} skin targeting {', '.join(goals)}, consider adding products in these categories: {', '.join(routine_gaps)}."

    try:
        year = datetime.now().year
        query = f"best skincare products for {skin_type} skin {' '.join(goals)} {' '.join(routine_gaps)} {year} recommendations"
        data = await _tavily_search(query)
        results = data.get("results", [])
        if not results:
            return "No product recommendations found via web search."

        result = f"Product recommendations for {skin_type} skin:\n" + _format_results(results)
        await db.save_search("recommendations", params, query, result)
        return result
    except Exception as e:
        return f"Web search failed: {str(e)}. Falling back to local knowledge."


async def _tavily_search(query: str) -> dict:
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            "https://api.tavily.com/search",
            json={
                "api_key": TAVILY_API_KEY,
                "query": query,
                "max_results": 5,
                "search_depth": "basic",
            },
        )
        response.raise_for_status()
        return response.json()


def _format_results(results: list[dict]) -> str:
    return "\n".join(
        f"- {r.get('title', 'N/A')}: {r.get('content', 'N/A')[:300]}"
        + (f" (source: {r['url']})" if r.get("url") else "")
        for r in results[:3]
    )


def determine_application_order(products: list[dict]) -> str:
    """Determine application order based on skincare rules."""
    CATEGORY_ORDER = {
        "cleanser": 1,
        "toner": 2,
        "exfoliant": 3,
        "serum": 4,
        "eye cream": 5,
        "moisturizer": 6,
        "face oil": 7,
        "spf": 8,
        "retinoid": 4.5,  # after serums, before moisturizer (PM only)
    }

    am_products = [p for p in products if p.get("usage") in ("AM", "AM/PM")]
    pm_products = [p for p in products if p.get("usage") in ("PM", "AM/PM")]

    def sort_key(p: dict) -> float:
        cat = p.get("category", "").lower()
        return CATEGORY_ORDER.get(cat, 5)

    am_sorted = sorted(am_products, key=sort_key)
    pm_sorted = sorted(pm_products, key=sort_key)

    # Remove retinoids from AM
    am_sorted = [p for p in am_sorted if p.get("category", "").lower() != "retinoid"]

    result = {"am_order": [], "pm_order": []}
    for i, p in enumerate(am_sorted, 1):
        result["am_order"].append({"step": i, "product_name": p["name"], "category": p.get("category", ""), "reason": f"Step {i} in AM routine based on category order."})
    for i, p in enumerate(pm_sorted, 1):
        result["pm_order"].append({"step": i, "product_name": p["name"], "category": p.get("category", ""), "reason": f"Step {i} in PM routine based on category order."})

    return json.dumps(result)


async def execute_tool(tool_name: str, tool_input: dict) -> str:
    """Execute a tool by name and return the result string."""
    if tool_name == "search_ingredient_info":
        return await search_ingredient_info(tool_input["ingredient_name"])
    elif tool_name == "check_ingredient_conflicts":
        return check_ingredient_conflicts(tool_input["ingredient_a"], tool_input["ingredient_b"])
    elif tool_name == "get_product_recommendations":
        return await get_product_recommendations(
            tool_input["skin_type"],
            tool_input["goals"],
            tool_input["routine_gaps"]
        )
    elif tool_name == "determine_application_order":
        return determine_application_order(tool_input["products"])
    else:
        return f"Unknown tool: {tool_name}"
