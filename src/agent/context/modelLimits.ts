export const DEFAULT_THRESHOLD = 0.8; // حد آستانه ۸۰ درصد

export const MODEL_LIMITS = {
  "openai/gpt-4o-mini": {
    contextWindow: 128000,
  },
};

/**
 * تخمین فوق‌العاده سریع تعداد توکن‌ها بر اساس طول کاراکترها
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  // به طور میانگین هر ۴ کاراکتر انگلیسی ۱ توکن است
  return Math.ceil(text.length / 4);
}

/**
 * محاسبه کل توکن‌های آرایه پیام‌ها
 */
export function estimateMessagesTokens(messages: any[]): number {
  let total = 0;
  for (const m of messages) {
    if (typeof m.content === "string") {
      total += estimateTokens(m.content);
    } else if (m.content) {
      total += estimateTokens(JSON.stringify(m.content));
    }
    if (m.tool_calls) {
      total += estimateTokens(JSON.stringify(m.tool_calls));
    }
  }
  return total;
}

export function isOverThreshold(
  totalTokens: number,
  contextWindow: number,
): boolean {
  return totalTokens > contextWindow * DEFAULT_THRESHOLD;
}

export function calculateUsagePercentage(
  totalTokens: number,
  contextWindow: number,
): number {
  return (totalTokens / contextWindow) * 100;
}
