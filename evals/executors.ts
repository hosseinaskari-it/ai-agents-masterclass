import { SYSTEM_PROMPT } from "../src/agent/system/prompt.js";
import type {
  EvalData,
  SingleTurnResult,
  MultiTurnEvalData,
  MultiTurnResult,
} from "./types.js";
import "dotenv/config";

export async function singleTurnWithMocks(
  data: EvalData,
): Promise<SingleTurnResult> {
  return { toolCalls: [], toolNames: [], selectedAny: false };
}

/**
 * اگزکیوتور چندمرحله‌ای بومی همراه با بازسازی عمیق و دقیق کانتکست تاریخچه ابزارها
 */
export async function multiTurnWithMocks(
  data: MultiTurnEvalData,
): Promise<MultiTurnResult> {
  console.log(
    `\n🧪 [Native Executor] Starting multi-turn loop for: "${data.prompt || "History Task"}"`,
  );

  let messages: any[] = [];

  if (data.messages) {
    for (const m of data.messages) {
      if (m.role === "system") {
        messages.push({ role: "system", content: m.content || SYSTEM_PROMPT });
      } else if (m.role === "user") {
        messages.push({
          role: "user",
          content:
            typeof m.content === "string"
              ? m.content
              : JSON.stringify(m.content),
        });
      } else if (m.role === "assistant") {
        const nativeAssistantMsg: any = { role: "assistant" };

        if (typeof m.content === "string") {
          nativeAssistantMsg.content = m.content;
        } else if (Array.isArray(m.content)) {
          const textPart = m.content.find((c: any) => c.type === "text");
          nativeAssistantMsg.content = textPart ? textPart.text : "";
        }

        const toolCallsList =
          m.toolCalls ||
          (Array.isArray(m.content)
            ? m.content.filter((c: any) => c.type === "tool-call")
            : []);
        if (toolCallsList && toolCallsList.length > 0) {
          nativeAssistantMsg.tool_calls = toolCallsList.map((tc: any) => ({
            id: tc.toolCallId || tc.id,
            type: "function",
            function: {
              name: tc.toolName || tc.name,
              arguments:
                typeof tc.args === "string"
                  ? tc.args
                  : JSON.stringify(tc.args || tc.arguments || {}),
            },
          }));
        }
        messages.push(nativeAssistantMsg);
      } else if (m.role === "tool") {
        if (Array.isArray(m.content)) {
          for (const part of m.content) {
            if (part.type === "tool-result") {
              messages.push({
                role: "tool",
                tool_call_id: part.toolCallId,
                name: part.toolName,
                content:
                  typeof part.result === "string"
                    ? part.result
                    : JSON.stringify(part.result || "Success"),
              });
            }
          }
        } else {
          messages.push({
            role: "tool",
            tool_call_id: m.tool_call_id || m.toolCallId,
            name: m.name || m.toolName,
            content:
              typeof m.content === "string"
                ? m.content
                : JSON.stringify(m.content || m.result || "Success"),
          });
        }
      }
    }

    if (!messages.some((m) => m.role === "system")) {
      messages.unshift({ role: "system", content: SYSTEM_PROMPT });
    }
  } else {
    messages = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: data.prompt },
    ];
  }

  const tools = Object.entries(data.mockTools).map(
    ([toolName, config]: [string, any]) => ({
      type: "function",
      function: {
        name: toolName,
        description: config.description || `Mocked tool for ${toolName}`,
        parameters: {
          type: "object",
          properties: {
            path: { type: "string", description: "The target file path" },
            content: {
              type: "string",
              description: "The content to write or process",
            },
            port: { type: "number", description: "The port number identifier" },
          },
          additionalProperties: true,
        },
      },
    }),
  );

  const allToolCalls: string[] = [];
  const steps: any[] = [];
  let iterations = 0;
  const maxIterations = data.config?.maxSteps ?? 10;
  let finalResponseText = "";

  while (iterations < maxIterations) {
    iterations++;
    console.log(
      `   👉 Turn ${iterations}: Sending clean payload to OpenRouter...`,
    );

    const payload = {
      model: "openai/gpt-4o-mini",
      messages: messages,
      tools: tools.length > 0 ? tools : undefined,
      tool_choice: tools.length > 0 ? "auto" : undefined,
    };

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
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        const errorDetail = await response.text();
        throw new Error(`OpenRouter HTTP ${response.status}: ${errorDetail}`);
      }

      const json: any = await response.json();
      const message = json.choices[0].message;

      if (message.content) {
        finalResponseText = message.content;
      }

      messages.push(message);

      const toolCalls = message.tool_calls;
      const hasToolCalls = toolCalls && toolCalls.length > 0;

      if (!hasToolCalls) {
        console.log(`   🛑 Model decided to STOP at turn ${iterations}.`);
        steps.push({ text: message.content || undefined });
        break;
      }

      console.log(
        `   🤖 Model requested tools:`,
        toolCalls.map((t: any) => t.function.name),
      );

      const stepToolCalls: any[] = [];
      const stepToolResults: any[] = [];

      for (const tc of toolCalls) {
        const toolName = tc.function.name;
        allToolCalls.push(toolName);

        let parsedArgs = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments);
        } catch (e) {}

        // تنظیم استاندارد ساختار استپ ابزارها
        stepToolCalls.push({ toolCallId: tc.id, toolName, args: parsedArgs });

        const mockConfig = data.mockTools[toolName];
        const mockResult =
          mockConfig && mockConfig.result !== undefined
            ? mockConfig.result
            : "Success";

        // 🔥 فیکس اصلی: پر کردن کامل آبجکت بر اساس اسکیمای بومی و رسمی مورد انتظار ارزیاب دوره
        stepToolResults.push({
          toolCallId: tc.id,
          toolName,
          args: parsedArgs,
          result: mockResult,
        });

        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          name: toolName,
          content:
            typeof mockResult === "string"
              ? mockResult
              : JSON.stringify(mockResult),
        });
      }

      steps.push({
        toolCalls: stepToolCalls,
        toolResults: stepToolResults,
        text: message.content || undefined,
      });
    } catch (error: any) {
      console.error(`\n❌ [CRITICAL] Loop Failed at Turn ${iterations}`);
      console.error(`💥 Message:`, error.message);
      throw error;
    }
  }

  return {
    text: finalResponseText,
    steps,
    toolsUsed: [...new Set(allToolCalls)],
    toolCallOrder: allToolCalls,
  };
}
