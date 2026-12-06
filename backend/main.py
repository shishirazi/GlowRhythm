import os

from dotenv import load_dotenv

load_dotenv()

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

import db
from agent import run_agent
from extract import extract_from_image, extract_from_url
from models import RoutineRequest, RoutineAnalysis, ExtractProductRequest, ExtractedProduct

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("glowrhythm")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.init_db()
    yield


app = FastAPI(title="GlowRhythm API", version="1.0.0", lifespan=lifespan)

# CORS — allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    # Extra origins (e.g. the deployed frontend URL) come from FRONTEND_URL, comma-separated.
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        *[o.strip().rstrip("/") for o in os.getenv("FRONTEND_URL", "").split(",") if o.strip()],
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "glowrhythm"}


@app.post("/api/extract-product")
async def extract_product(request: ExtractProductRequest):
    if not request.image_base64 and not request.url:
        raise HTTPException(status_code=400, detail="Provide either an image or a URL.")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY is not configured.")

    source_type, ref = ("image", request.image_base64) if request.image_base64 else ("url", request.url)
    cached = await db.get_product(source_type, ref)
    if cached:
        log.info("Product extraction served from cache (%s)", source_type)
        return ExtractedProduct(
            name=cached.name, brand=cached.brand, category=cached.category,
            usage=cached.usage, ingredients=cached.ingredients,
        ).model_dump()

    try:
        if request.image_base64:
            result = await extract_from_image(request.image_base64)
        else:
            result = await extract_from_url(request.url)
        data = result.model_dump()
        await db.save_product(source_type, ref, data)
        return data
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")


@app.post("/api/analyze")
async def analyze_routine(request: RoutineRequest):
    if not request.products:
        raise HTTPException(status_code=400, detail="At least one product is required.")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY is not configured.")

    products = [p.model_dump() for p in request.products]
    request_hash = db.analysis_request_hash(products, request.skin_type, request.skin_goals)
    cached = await db.get_cached_analysis(request_hash)
    if cached:
        log.info("Analysis served from cache")
        return cached

    try:
        result = await run_agent(
            products=request.products,
            skin_type=request.skin_type,
            skin_goals=request.skin_goals,
        )
        # Only store real analyses, not the fallback returned when parsing failed.
        if any(result.get(k) for k in ("conflicts", "suggested_order_am", "suggested_order_pm", "ingredient_insights")):
            await db.save_analysis(request_hash, products, request.skin_type, request.skin_goals, result)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.get("/api/cache/stats")
async def cache_stats():
    """How much research is stored and how often it has been reused."""
    return await db.stats()
