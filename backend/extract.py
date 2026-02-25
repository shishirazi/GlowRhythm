import base64
import json
import os

import httpx
from anthropic import AsyncAnthropic

from models import ExtractedProduct

client = AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

EXTRACT_PROMPT = """Look at this skincare product and extract the following information as JSON:
{
  "name": "product name",
  "brand": "brand name",
  "category": "one of: cleanser, toner, exfoliant, serum, eye cream, moisturizer, face oil, spf, retinoid",
  "usage": "one of: AM, PM, AM/PM",
  "ingredients": "key active ingredients if visible, otherwise null"
}

Rules for category:
- Sunscreen/SPF → "spf"
- Retinol/retinoid/tretinoin → "retinoid"
- AHA/BHA/peel → "exfoliant"
- If unclear, make your best guess based on the product name and type.

Rules for usage:
- SPF products → "AM"
- Retinoids → "PM"
- Most others → "AM/PM"

Return ONLY the JSON object, no other text."""


async def extract_from_image(image_base64: str) -> ExtractedProduct:
    """Use Claude Vision to extract product info from an image."""
    # Detect media type from base64 header or default to jpeg
    media_type = "image/jpeg"
    if image_base64.startswith("data:"):
        header, image_base64 = image_base64.split(",", 1)
        if "png" in header:
            media_type = "image/png"
        elif "webp" in header:
            media_type = "image/webp"

    response = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image",
                        "source": {
                            "type": "base64",
                            "media_type": media_type,
                            "data": image_base64,
                        },
                    },
                    {
                        "type": "text",
                        "text": EXTRACT_PROMPT,
                    },
                ],
            }
        ],
    )

    return _parse_response(response)


async def extract_from_url(url: str) -> ExtractedProduct:
    """Fetch a product page URL and use Claude to extract product info."""
    # Fetch the page content
    try:
        async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as http:
            resp = await http.get(url, headers={"User-Agent": "Mozilla/5.0"})
            resp.raise_for_status()
            page_text = resp.text
    except Exception as e:
        raise ValueError(f"Could not fetch URL: {str(e)}")

    # Truncate to avoid blowing up the context
    page_text = page_text[:15000]

    response = await client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        messages=[
            {
                "role": "user",
                "content": f"Here is the HTML content of a skincare product page:\n\n{page_text}\n\n{EXTRACT_PROMPT}",
            }
        ],
    )

    return _parse_response(response)


def _parse_response(response) -> ExtractedProduct:
    """Parse Claude's response into an ExtractedProduct."""
    text = ""
    for block in response.content:
        if hasattr(block, "text"):
            text = block.text
            break

    # Extract JSON
    start = text.find("{")
    end = text.rfind("}") + 1
    if start == -1 or end <= start:
        raise ValueError("Could not extract product information from the response.")

    data = json.loads(text[start:end])

    # Normalize category
    valid_categories = {"cleanser", "toner", "exfoliant", "serum", "eye cream", "moisturizer", "face oil", "spf", "retinoid"}
    category = data.get("category", "serum").lower()
    if category not in valid_categories:
        category = "serum"

    # Normalize usage
    usage = data.get("usage", "AM/PM").upper()
    if usage not in ("AM", "PM", "AM/PM"):
        usage = "AM/PM"

    return ExtractedProduct(
        name=data.get("name", "Unknown Product"),
        brand=data.get("brand", "Unknown Brand"),
        category=category,
        usage=usage,
        ingredients=data.get("ingredients"),
    )
