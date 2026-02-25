import os

from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from agent import run_agent
from models import RoutineRequest, RoutineAnalysis

app = FastAPI(title="Growrithm API", version="1.0.0")

# CORS — allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "growrithm"}


@app.post("/api/analyze")
async def analyze_routine(request: RoutineRequest):
    if not request.products:
        raise HTTPException(status_code=400, detail="At least one product is required.")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY is not configured.")

    try:
        result = await run_agent(
            products=request.products,
            skin_type=request.skin_type,
            skin_goals=request.skin_goals,
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
