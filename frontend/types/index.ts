export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  usage: "AM" | "PM" | "AM/PM";
  ingredients?: string;
}

export interface Conflict {
  product_a: string;
  product_b: string;
  ingredient_a: string;
  ingredient_b: string;
  severity: "high" | "medium" | "low";
  reason: string;
  recommendation: string;
}

export interface OrderedProduct {
  step: number;
  product_name: string;
  category: string;
  reason: string;
}

export interface IngredientInsight {
  ingredient: string;
  summary: string;
  source?: string;
}

export interface Recommendation {
  product_name: string;
  category: string;
  reason: string;
  link?: string;
}

export interface SummaryPoint {
  label: string;
  text: string;
}

export interface GoalCoverage {
  goal: string;
  score: number; // 0-100
  note: string;
}

export interface RoutineAnalysis {
  conflicts: Conflict[];
  suggested_order_am: OrderedProduct[];
  suggested_order_pm: OrderedProduct[];
  ingredient_insights: IngredientInsight[];
  recommendations: Recommendation[];
  summary: string;
  /** Added in analysis v2; older cached results won't have these. */
  summary_points?: SummaryPoint[];
  goal_coverage?: GoalCoverage[];
}

export const SKIN_TYPES = ["oily", "dry", "combination", "sensitive", "normal"] as const;

export const SKIN_GOALS = [
  "anti-aging",
  "brightening",
  "acne",
  "hydration",
  "pore minimizing",
  "dark spots",
  "redness reduction",
  "firmness",
] as const;

export const PRODUCT_CATEGORIES = [
  "cleanser",
  "toner",
  "exfoliant",
  "serum",
  "eye cream",
  "moisturizer",
  "face oil",
  "spf",
  "retinoid",
] as const;
