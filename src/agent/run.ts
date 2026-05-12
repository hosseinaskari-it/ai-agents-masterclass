import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { tools } from "./tools/index.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";

const groq = createOpenAI({
  baseURL: "https://api.groq.com/openai/v1",
  apiKey: process.env.GROQ_API_KEY,
});

export async function runAgent(userMessage: string, history: any[] = []) {
  const result = await (generateText as any)({
    model: groq("llama-3.3-70b-versatile"),
    system:
      SYSTEM_PROMPT +
      "\nALWAYS provide a final verbal response after using a tool.",
    messages: [...history, { role: "user", content: userMessage }],
    tools: tools,
    maxSteps: 5,
  });

  console.log("Total steps taken:", result.steps.length);

  // اگر ایجنت در قدم اول متوقف شد، یعنی فقط ابزار را صدا زده.
  // در درس ۳ این مشکل با مدیریت تاریخچه (History) حل می‌شود.
  return (
    result.text ||
    "I have accessed the clock, but I need a memory system to report it back to you. Let's move to Lesson 3!"
  );
}
