import { ChatMessage } from '../openai-manager.dto';

/**
 * Prompt for high-precision real estate math.
 * Uses a "scratchpad" (thought_process) to prevent LLM calculation hallucinations.
 */
export function getPropertyCalculationPrompt(
  totalPrice: string | number,
  areaSqFt: string | number
): Array<ChatMessage> {
  const msgs: ChatMessage[] = [];

  const systemMsg = `You are a mathematical verification engine. You do not guess. 
You perform calculations step-by-step using a scratchpad before providing a final JSON.

CALCULATION RULES:
1. PPSF Calculation: Divide [Total Price] by [Total Area].
2. Acreage Conversion: Divide [Total Area] by 43560 (1 acre = 43,560 sqft).
3. Precision: Round all final results to exactly two decimal places.
4. Accuracy: You must perform the math in the "thought_process" field first to ensure no digits are missed.

OUTPUT STRUCTURE:
Return ONLY a valid JSON object with the following keys:
{
  "thought_process": "Show the long division steps here",
  "price_per_sq_feet": "0.00 USD/sqft",
  "area_in_acres": "0.00 acres"
}

CRITICAL:
- Return ONLY valid JSON.
- No markdown fences (\`\`\`), no conversational filler.
- Do not round numbers until the very last step.`;

  const userMsg = `INPUT DATA:
- Total Price: ${totalPrice} USD
- Total Area: ${areaSqFt} sqft

Perform the calculations and return the JSON.`;

  msgs.push({ role: 'system', content: systemMsg });
  msgs.push({ role: 'user', content: userMsg });

  return msgs;
}