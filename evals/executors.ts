import { generateText, stepCountIs, tool, type ToolSet } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import type { EvalData, SingleTurnResult } from "./types.js";
import "dotenv/config"; // اطمینان از لود شدن متغیرها

// ۱. تغییر از Groq به OpenRouter
const openRouter = createOpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
});

const TOOL_DEFINITIONS: Record<
  string,
  { description: string; parameters: z.ZodObject<any> }
> = {
  readFile: {
    description: "Read the contents of a file at the specified path",
    parameters: z.object({
      path: z.string().describe("The path to the file to read"),
    }),
  },
  writeFile: {
    description: "Write content to a file at the specified path",
    parameters: z.object({
      path: z.string().describe("The path to the file to write"),
      content: z.string().describe("The content to write to the file"),
    }),
  },
  listFiles: {
    description: "List all files in a directory",
    parameters: z.object({
      path: z.string().describe("The directory path to list files from"),
    }),
  },
  deleteFile: {
    description: "Delete a file at the specified path",
    parameters: z.object({
      path: z.string().describe("The path to the file to delete"),
    }),
  },
  runCommand: {
    description: "Execute a shell command and return its output",
    parameters: z.object({
      command: z.string().describe("The shell command to execute"),
    }),
  },
};

export async function singleTurnWithMocks(
  data: EvalData,
): Promise<SingleTurnResult> {
  const tools: ToolSet = {};

  for (const toolName of data.tools) {
    const def = TOOL_DEFINITIONS[toolName];
    if (def) {
      tools[toolName] = (tool as any)({
        description: def.description,
        parameters: def.parameters,
        execute: async () => "Mocked result",
      });
    }
  }

  const result = await generateText({
    // این نام دقیقاً در دیتابیس OpenRouter وجود دارد
    model: openRouter("meta-llama/llama-3.3-70b-instruct"),
    prompt: data.prompt,
    tools,
    maxRetries: 3, // برای پایداری بیشتر در شبکه ایران
    stopWhen: stepCountIs(1),
  });

  const toolCalls = (result.toolCalls ?? []).map((tc: any) => ({
    toolName: tc.toolName,
    args: tc.args || tc.input || {},
  }));

  const toolNames = toolCalls.map((tc) => tc.toolName);

  return {
    toolCalls,
    toolNames,
    selectedAny: toolNames.length > 0,
  };
}
