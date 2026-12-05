from pydantic import BaseModel
from typing import Optional


class Product(BaseModel):
    name: str
    brand: str
    category: str  # e.g. "cleanser", "toner", "serum", "moisturizer", "spf", "eye cream", "face oil", "retinoid"
    usage: str  # "AM", "PM", or "AM/PM"
    ingredients: Optional[str] = None  # optional raw ingredients list


class RoutineRequest(BaseModel):
    products: list[Product]
    skin_type: str  # "oily", "dry", "combination", "sensitive", "normal"
    skin_goals: list[str]  # e.g. ["anti-aging", "brightening", "acne"]


class Conflict(BaseModel):
    product_a: str
    product_b: str
    ingredient_a: str
    ingredient_b: str
    severity: str  # "high", "medium", "low"
    reason: str
    recommendation: str


class OrderedProduct(BaseModel):
    step: int
    product_name: str
    category: str
    reason: str


class IngredientInsight(BaseModel):
    ingredient: str
    summary: str
    source: Optional[str] = None


class Recommendation(BaseModel):
    product_name: str
    category: str
    reason: str
    link: Optional[str] = None


class ExtractProductRequest(BaseModel):
    image_base64: Optional[str] = None  # base64-encoded image
    url: Optional[str] = None  # product page URL


class ExtractedProduct(BaseModel):
    name: str
    brand: str
    category: str
    usage: str
    ingredients: Optional[str] = None


class SummaryPoint(BaseModel):
    label: str
    text: str


class GoalCoverage(BaseModel):
    goal: str
    score: int  # 0-100
    note: str


class RoutineAnalysis(BaseModel):
    conflicts: list[Conflict]
    suggested_order_am: list[OrderedProduct]
    suggested_order_pm: list[OrderedProduct]
    ingredient_insights: list[IngredientInsight]
    recommendations: list[Recommendation]
    summary: str
    summary_points: list[SummaryPoint] = []
    goal_coverage: list[GoalCoverage] = []
