import { ALL_TOOLS_SCHEMA, TOOLS_RESOLVER } from "./tools/index.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import {
  estimateMessagesTokens,
  MODEL_LIMITS,
  isOverThreshold,
  calculateUsagePercentage,
  compactConversation,
} from "./context/index.js";
import readline from "readline";
import "dotenv/config";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const MODEL_NAME = "openai/gpt-4o-mini";
const modelLimit = MODEL_LIMITS[MODEL_NAME];

// لیست ابزارهایی که به شدت حساس هستند و نیاز به تاییدیه دارند
const SENSITIVE_TOOLS = ["runCommand", "deleteFile", "writeFile"];

let messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }];

/**
 * تابع بومی همنوایی با کاربر برای گرفتن تاییدیه فیزیکی در ترمینال (HITL Promise)
 */
function askForHumanApproval(toolName: string, args: any): Promise<boolean> {
  return new Promise((resolve) => {
    console.log(`\n🚨 [HITL GATEKEEPER] Target Tool: "${toolName}"`);
    console.log(`📝 Arguments: ${JSON.stringify(args, null, 2)}`);

    rl.question(
      `❓ Do you approve the execution of this tool? (y/n): `,
      (answer) => {
        const approved =
          answer.toLowerCase() === "y" || answer.toLowerCase() === "yes";
        resolve(approved);
      },
    );
  });
}

/**
 * نمایش گزارش دقیق وضعیت توکن‌های کانتکست در ترمینال
 */
function reportTokenUsage() {
  const currentTokens = estimateMessagesTokens(messages);
  const percentage = calculateUsagePercentage(
    currentTokens,
    modelLimit.contextWindow,
  );
  console.log(
    `\n📊 [Context Monitor] Est. Tokens: ${currentTokens} / ${modelLimit.contextWindow} (${percentage.toFixed(2)}%)`,
  );
}

async function askAgent(userInput: string) {
  messages.push({ role: "user", content: userInput });

  // مدیریت هوشمند کانتکست پیش از ارسال پکت
  const currentTokens = estimateMessagesTokens(messages);
  if (isOverThreshold(currentTokens, modelLimit.contextWindow)) {
    messages = await compactConversation(messages);
  }

  let iterations = 0;
  const maxIterations = 8;

  while (iterations < maxIterations) {
    iterations++;
    reportTokenUsage();

    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://localhost:3000",
            "X-Title": "AI Agents Masterclass Integrated Loop",
          },
          body: JSON.stringify({
            model: MODEL_NAME,
            messages: messages,
            tools: ALL_TOOLS_SCHEMA,
            tool_choice: "auto",
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const json: any = await response.json();
      const message = json.choices[0].message;

      messages.push(message);

      if (message.content) {
        console.log(`\n🤖 Agent: ${message.content}`);
      }

      const toolCalls = message.tool_calls;
      if (!toolCalls || toolCalls.length === 0) {
        break;
      }

      // پرچم برای مدیریت وضعیت ریجکت در کل ابزارهای این دور
      let hasCurrentTurnBeenRejected = false;

      // پردازش ترتیبی ابزارها به همراه گیتِ کنترل انسان
      for (const tc of toolCalls) {
        const toolName = tc.function.name;
        let parsedArgs: any = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments);
        } catch (e) {}

        console.log(`\n⚙️  [Model Requested Tool] -> ${toolName}`);

        // ۱. اگر ابزار قبلی در این دور ریجکت شده، بقیه ابزارها را خودکار ریجکت کن تا پروتکل نشکند
        if (hasCurrentTurnBeenRejected) {
          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            name: toolName,
            content: `Error: Skipped because a previous dependent action was rejected by the supervisor.`,
          });
          continue;
        }

        // ۲. بررسی ابزارهای حساس و گرفتن تاییدیه زنده از کاربر مک‌بوک
        if (SENSITIVE_TOOLS.includes(toolName)) {
          const hasUserPermission = await askForHumanApproval(
            toolName,
            parsedArgs,
          );

          if (!hasUserPermission) {
            console.log(
              `\n❌ [HITL Rejected] User denied execution for tool: ${toolName}`,
            );

            messages.push({
              role: "tool",
              tool_call_id: tc.id,
              name: toolName,
              content: `Error: Execution rejected by the human supervisor. Do not attempt this action again.`,
            });

            hasCurrentTurnBeenRejected = true;
            continue; // رفتن به ابزار بعدی دور جاری برای ست کردن استاتوس خطا
          }
        }

        // ۳. در صورت تایید یا عمومی بودن ابزار، روند اجرای فیزیکی طی می‌شود
        let toolResult = "";
        if (TOOLS_RESOLVER[toolName]) {
          const executeFn = TOOLS_RESOLVER[toolName];
          toolResult = await executeFn(parsedArgs);

          if (toolName === "webSearch") {
            console.log(
              `📥 [Tool Output]: Successfully fetched live web results.`,
            );
          } else {
            console.log(`📥 [Tool Output]: ${toolResult}`);
          }

          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            name: toolName,
            content: toolResult,
          });
        } else {
          toolResult = `Error: Tool ${toolName} is not registered.`;
          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            name: toolName,
            content: toolResult,
          });
        }
      }
    } catch (error: any) {
      console.error("\n❌ Loop Execution Error:", error.message);
      break;
    }
  }

  promptUser();
}

function promptUser() {
  rl.question("\n👤 You: ", (input) => {
    if (input.toLowerCase() === "exit") {
      rl.close();
      return;
    }
    askAgent(input);
  });
}

console.log("🚀 Integrated Production-Grade Agent Loop is active!");
promptUser();
