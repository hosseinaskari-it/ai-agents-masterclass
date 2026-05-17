import { streamText, type ModelMessage } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { allTools as tools } from "./tools/index.js";
import { executeTool } from "./executeTool.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import type { AgentCallbacks, ToolCallInfo } from "../types.js";
import "dotenv/config";

const openRouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const MODEL_NAME = "google/gemini-2.0-flash-001";
const MAX_ITERATIONS = 10;

export async function runAgent(
  userMessage: string,
  conversationHistory: any[],
  callbacks: AgentCallbacks,
): Promise<any[]> {
  let messages: any[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...conversationHistory,
    { role: "user", content: userMessage },
  ];

  let iterations = 0;
  let fullResponse = "";

  console.log("\n🚀 [Agent Started] Loop is ready to process the request.");

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    // 🔴 لاگ شروع دور جدید حلقه
    console.log(
      `\n🔄 --- [LOOP TURN ${iterations}] --- Sending prompt history to LLM...`,
    );
    console.log(`📊 Current history size: ${messages.length} messages.`);

    const result = streamText({
      model: openRouter(MODEL_NAME),
      messages,
      tools: tools as any,
    });

    const toolCalls: ToolCallInfo[] = [];
    let currentText = "";

    for await (const chunk of result.fullStream) {
      if (chunk.type === "text-delta") {
        currentText += chunk.text;
        callbacks.onToken(chunk.text);
      }

      if (chunk.type === "tool-call") {
        const chunkAny = chunk as any;
        const toolArgs = chunkAny.input || chunkAny.args || {};

        // 🟡 لاگ به محض اینکه مدل تصمیم می‌گیرد ابزاری را صدا بزند
        console.log(
          `\n🤖 [LLM Request] Model wants to call tool: "${chunk.toolName}"`,
        );

        toolCalls.push({
          toolCallId: chunk.toolCallId,
          toolName: chunk.toolName,
          args: toolArgs as Record<string, unknown>,
        });
        callbacks.onToolCallStart(chunk.toolName, toolArgs);
      }
    }

    fullResponse += currentText;

    const finishReason = await result.finishReason;
    const responseMessages = await result.response;

    // 🔵 لاگ وضعیت پایان پاسخ مدل
    console.log(`\n🏁 [LLM Response Finished] Reason: "${finishReason}"`);

    if (finishReason !== "tool-calls" || toolCalls.length === 0) {
      console.log("🛑 No more tools requested. Breaking the agent loop.");
      messages.push(...responseMessages.messages);
      break;
    }

    // اضافه کردن پیام مدل که حاوی درخواست ابزار بود به آرایه پیام‌ها
    messages.push(...responseMessages.messages);

    // اجرای ابزارها
    for (const tc of toolCalls) {
      console.log(
        `\n⚙️ [Executing Tool] Running "${tc.toolName}" with arguments:`,
        JSON.stringify(tc.args),
      );

      const toolResult = await executeTool(tc.toolName, tc.args);

      console.log(
        `🟩 [Tool Output Received] Result from "${tc.toolName}":`,
        toolResult,
      );

      callbacks.onToolCallEnd(tc.toolName, toolResult);

      // قرار دادن خروجی ابزار در پیام‌ها برای دور بعدی حلقه
      messages.push({
        role: "tool",
        content: [
          {
            type: "tool-result",
            toolCallId: tc.toolCallId,
            toolName: tc.toolName,
            output: { type: "text", value: toolResult },
          },
        ],
      });
      console.log(`📥 Added tool result to message history for the next turn.`);
    }
  }

  console.log("\n🏁 [Agent Finished] Returning final message history.\n");
  callbacks.onComplete(fullResponse);
  return messages;
}
