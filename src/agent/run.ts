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

// شروع کانتکست پیام‌ها
let messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }];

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

  // 🔥 گام اصلی مدیریت کانتکست: چک کردن حد آستانه قبل از ارسال درخواست
  const currentTokens = estimateMessagesTokens(messages);
  if (isOverThreshold(currentTokens, modelLimit.contextWindow)) {
    // بازآرایی آرایه پیام‌ها با کانتکست فشرده شده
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
            "X-Title": "AI Agents Masterclass Context & Search",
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

      for (const tc of toolCalls) {
        const toolName = tc.function.name;
        let parsedArgs: any = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments);
        } catch (e) {}

        console.log(
          `\n⚙️  [Tool Call Request] -> ${toolName}(${JSON.stringify(parsedArgs)})`,
        );

        let toolResult = "";

        // اجرای همه ابزارها (چه فایل، چه وب‌سرچ واقعی) از روی مپ رزولور
        if (TOOLS_RESOLVER[toolName]) {
          const executeFn = TOOLS_RESOLVER[toolName];
          toolResult = await executeFn(parsedArgs);

          // اگر ابزار سرچ بود، خروجی بزرگ است؛ برای شلوغ نشدن ترمینال خلاصه لاگ می‌اندازیم
          if (toolName === "webSearch") {
            console.log(
              `📥 [Tool Output]: Successfully fetched live web results.`,
            );
          } else {
            console.log(`📥 [Tool Output]: ${toolResult}`);
          }

          // بازگرداندن دیتای واقعی اینترنت به کانتکست مدل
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

console.log("🚀 Agent with Web Search and Context Management is live!");
promptUser();
