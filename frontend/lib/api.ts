import { Product, RoutineAnalysis } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function analyzeRoutine(
  products: Product[],
  skinType: string,
  skinGoals: string[]
): Promise<RoutineAnalysis> {
  const response = await fetch(`${API_URL}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      products: products.map(({ id, ...rest }) => rest),
      skin_type: skinType,
      skin_goals: skinGoals,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export interface ExtractedProduct {
  name: string;
  brand: string;
  category: string;
  usage: "AM" | "PM" | "AM/PM";
  ingredients?: string | null;
}

export async function extractProduct(payload: {
  image_base64?: string;
  url?: string;
}): Promise<ExtractedProduct> {
  const response = await fetch(`${API_URL}/api/extract-product`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/api/health`);
    return response.ok;
  } catch {
    return false;
  }
}
