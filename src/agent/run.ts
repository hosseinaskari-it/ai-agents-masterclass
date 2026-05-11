import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { SYSTEM_PROMPT } from "./system/prompt.js";

// در نسخه جدید، از این تایپ استفاده می‌کنیم:
import type { LanguageModelV2Prompt } from "@ai-sdk/provider";

// هر پیام در واقع یک عضو از این آرایه پروتکل V2 است
type Message = LanguageModelV2Prompt[number];

export async function runAgent(userMessage: string, history: Message[] = []) {
  const result = await generateText({
    model: openai("gpt-4o"),
    system: SYSTEM_PROMPT,
    messages: [
      ...history,
      { role: "user", content: userMessage },
    ] as LanguageModelV2Prompt, // تایپ دقیق برای نسخه جدید
  });

  return result.text;
}
