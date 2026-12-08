import json
import os

from anthropic import AsyncAnthropic

from prompts import SYSTEM_PROMPT
from tools import TOOL_DEFINITIONS, execute_tool

client = AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

MAX_TURNS = 15


async def run_agent(products: list[dict], skin_type: str, skin_goals: list[str], knowledge_context: str = "") -> dict:
    """Run the Claude agentic loop to analyze a skincare routine.

    `knowledge_context` is what GlowRhythm already has stored about these products
    and ingredients, so the agent can skip lookups it doesn't need.
    """

    # Build user message with the routine details
    products_text = "\n".join(
        f"- {p['name']} by {p['brand']} (Category: {p['category']}, Usage: {p['usage']})"
        + (f" [Ingredients: {p['ingredients']}]" if p.get("ingredients") else "")
        for p in products
    )

    user_message = f"""Please analyze this skincare routine:

Skin Type: {skin_type}
Skin Goals: {', '.join(skin_goals)}

Products:
{products_text}

{knowledge_context}

Use your tools to check for conflicts, determine the correct application order, research key ingredients, and recommend products to fill any gaps. Then provide your complete analysis as JSON."""

    messages = [{"role": "user", "content": user_message}]

    # Agentic loop — keep going until Claude stops calling tools
    for _ in range(MAX_TURNS):
        response = await client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=4096,
            system=SYSTEM_PROMPT,
            tools=TOOL_DEFINITIONS,
            messages=messages,
        )

        # If stop reason is end_turn (no more tool calls), extract the final response
        if response.stop_reason == "end_turn":
            return _extract_analysis(response)

        # Process tool calls
        tool_results = []
        for block in response.content:
            if block.type == "tool_use":
                result = await execute_tool(block.name, block.input)
                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": result,
                })

        # If no tool calls were made, extract final response
        if not tool_results:
            return _extract_analysis(response)

        # Add assistant response and tool results to conversation
        messages.append({"role": "assistant", "content": response.content})
        messages.append({"role": "user", "content": tool_results})

    # If we hit max turns, extract whatever we have
    return _extract_analysis(response)


def _extract_analysis(response) -> dict:
    """Extract the structured analysis from Claude's response."""
    for block in response.content:
        if hasattr(block, "text"):
            text = block.text
            # Try to extract JSON from the response
            try:
                # Look for JSON block in the text
                start = text.find("{")
                end = text.rfind("}") + 1
                if start != -1 and end > start:
                    return json.loads(text[start:end])
            except json.JSONDecodeError:
                pass

    # Fallback: return a basic structure with the raw text
    raw_text = " ".join(
        block.text for block in response.content if hasattr(block, "text")
    )
    return {
        "conflicts": [],
        "suggested_order_am": [],
        "suggested_order_pm": [],
        "ingredient_insights": [],
        "recommendations": [],
        "summary": raw_text or "Analysis could not be completed. Please try again.",
        "summary_points": [],
        "goal_coverage": [],
    }
