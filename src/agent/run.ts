import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { allTools as tools } from "./tools/index.js";
import { executeTool } from "./executeTool.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import type { AgentCallbacks } from "../types.js";
import "dotenv/config";

const openRouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const MODEL_NAME = "google/gemini-2.0-flash-001";

export async function runAgent(
  userMessage: string,
  conversationHistory: any[],
  callbacks: AgentCallbacks,
): Promise<any[]> {
  // ۱. درخواست اول: ایجنت تشخیص می‌دهد که باید ساعت را چک کند
  const result = await generateText({
    model: openRouter(MODEL_NAME),
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ],
    tools: tools as any,
  });

  // اگر مدل ابزار را صدا زد
  if (result.toolCalls && result.toolCalls.length > 0) {
    const tc = result.toolCalls[0]; // گرفتن اولین ابزار
    const castedTc = tc as any;
    const toolArgs = castedTc.args || castedTc.input || {};

    callbacks.onToolCallStart(tc.toolName, toolArgs);
    const toolResult = await executeTool(tc.toolName, toolArgs);
    callbacks.onToolCallEnd(tc.toolName, toolResult);

    // ۲. درخواست دوم: پاسخ نهایی (بدون ارسال تاریخچه پیچیده برای دور زدن ارور Zod)
    const finalResult = await generateText({
      model: openRouter(MODEL_NAME),
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `User asked: "${userMessage}". \nSystem Data: ${JSON.stringify(toolResult)}. \nPlease answer the user based on this data.`,
        },
      ],
    });

    callbacks.onToken(finalResult.text);
    callbacks.onComplete(finalResult.text);

    // برگرداندن تاریخچه ساده برای درس‌های بعدی
    return [
      { role: "user", content: userMessage },
      { role: "assistant", content: finalResult.text },
    ];
  }

  // اگر ابزاری نیاز نبود
  callbacks.onToken(result.text);
  callbacks.onComplete(result.text);
  return [
    { role: "user", content: userMessage },
    { role: "assistant", content: result.text },
  ];
}
