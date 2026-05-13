import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { Laminar, getTracer } from "@lmnr-ai/lmnr";
import { allTools as tools } from "./tools/index.js";
import { executeTool } from "./executeTool.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import type { AgentCallbacks } from "../types.js";
import "dotenv/config";

Laminar.initialize({
  projectApiKey: process.env.LMNR_API_KEY,
});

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
  const result = await generateText({
    model: openRouter(MODEL_NAME),
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userMessage },
    ],
    tools: tools as any,

    experimental_telemetry: {
      isEnabled: true,
      tracer: getTracer(),
    },
  });

  if (result.toolCalls && result.toolCalls.length > 0) {
    const tc = result.toolCalls[0];
    const castedTc = tc as any;
    const toolArgs = castedTc.args || castedTc.input || {};

    callbacks.onToolCallStart(tc.toolName, toolArgs);
    const toolResult = await executeTool(tc.toolName, toolArgs);
    callbacks.onToolCallEnd(tc.toolName, toolResult);

    const finalResult = await generateText({
      model: openRouter(MODEL_NAME),
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `User asked: "${userMessage}". \nSystem Data: ${JSON.stringify(toolResult)}. \nPlease answer the user based on this data.`,
        },
      ],

      experimental_telemetry: {
        isEnabled: true,
        tracer: getTracer(),
      },
    });

    callbacks.onToken(finalResult.text);
    callbacks.onComplete(finalResult.text);

    return [
      { role: "user", content: userMessage },
      { role: "assistant", content: finalResult.text },
    ];
  }

  callbacks.onToken(result.text);
  callbacks.onComplete(result.text);
  return [
    { role: "user", content: userMessage },
    { role: "assistant", content: result.text },
  ];
}
