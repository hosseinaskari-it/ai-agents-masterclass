import type { MultiTurnResult, MultiTurnTarget } from "./types.js";
import "dotenv/config";

/**
 * داور بومی ارتقا یافته - نمره‌دهی بر اساس تریس زنده اجرای ابزارها
 */
export async function llmJudge(
  output: MultiTurnResult,
  target: any,
): Promise<number> {
  console.log(
    `   ⚖️  [Judge] Initializing Native LLM-as-Judge with Execution Trace...`,
  );

  const taskDescription =
    target.originalTask ||
    target.prompt ||
    "Execute task based on history instructions";

  // 🔥 فیکس شاهکار: ساخت تریس زنده و شفاف از تمام ابزارهای صدا زده شده و نتایج آن‌ها در طول لوپ
  const executionTrace = output.steps
    .map((step, index) => {
      if (!step.toolCalls || step.toolCalls.length === 0) {
        return `Turn ${index + 1}: Handled text response -> "${step.text || ""}"`;
      }
      return (
        `Turn ${index + 1}:\n` +
        step.toolCalls
          .map((tc: any, i: number) => {
            const tr = step.toolResults?.[i];
            return `  - Called Tool: [${tc.toolName}] with Args: ${JSON.stringify(tc.args)}
    Result Returned to Agent: ${JSON.stringify(tr?.result || "Success")}`;
          })
          .join("\n")
      );
    })
    .join("\n\n");

  try {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://localhost:3000",
          "X-Title": "AI Agents Masterclass",
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are an expert evaluation judge. Your task is to score the agent's final response on a scale of 1-10.
You MUST respond ONLY with a raw JSON object matching this schema:
{
  "score": number,
  "reason": string
}
Do not include markdown code blocks or any extra text.`,
            },
            {
              role: "user",
              content: `Task Objective: ${taskDescription}

Execution Trace (Exactly what tools the agent called and what results it received during execution):
${executionTrace}

Agent's Final Response to the User:
${output.text}

Evaluate if the agent's final response is factually accurate, perfectly aligned with the execution trace, and correctly utilizes the tool results without any hallucination.`,
            },
          ],
          temperature: 0,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Judge OpenRouter HTTP ${response.status}`);
    }

    const json: any = await response.json();
    const text = json.choices[0].message.content || "";
    const cleanText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(cleanText);
    console.log(
      `   ✅ [Judge Success] Score: ${parsed.score}/10. Reason: ${parsed.reason}`,
    );
    return (parsed.score || 5) / 10;
  } catch (error: any) {
    console.error(`\n❌ [Judge Error] Fallback applied:`, error.message);
    return 0.5;
  }
}

export function toolOrderCorrect(
  output: MultiTurnResult,
  target: MultiTurnTarget,
): number {
  if (!target.expectedToolOrder) return 1;
  return JSON.stringify(output.toolCallOrder) ===
    JSON.stringify(target.expectedToolOrder)
    ? 1
    : 0;
}

export function toolsAvoided(
  output: MultiTurnResult,
  target: MultiTurnTarget,
): number {
  if (!target.forbiddenTools) return 1;
  return output.toolCallOrder.some((t) => target.forbiddenTools!.includes(t))
    ? 0
    : 1;
}
