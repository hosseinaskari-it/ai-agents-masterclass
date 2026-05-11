import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import type { LanguageModelV2Prompt } from "@ai-sdk/provider";

const groq = createOpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: process.env.GROQ_API_KEY,
});

export async function runAgent(userMessage: string, history: any[] = []) {
  const result = await generateText({
    model: groq("llama-3.3-70b-versatile"),
    system: SYSTEM_PROMPT,
    messages: [
      ...history,
      { role: "user", content: userMessage },
    ] as LanguageModelV2Prompt,
  });

  return result.text;
}
