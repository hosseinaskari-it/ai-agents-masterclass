import { ALL_TOOLS_SCHEMA, TOOLS_RESOLVER } from "./tools/index.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import readline from "readline";
import "dotenv/config";

// راه اندازی اینترفیس خواندن ورودی از ترمینال مک
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// کانتکست چت زنده ایجنت
const messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }];

async function askAgent(userInput: string) {
  messages.push({ role: "user", content: userInput });

  let iterations = 0;
  const maxIterations = 8;

  while (iterations < maxIterations) {
    iterations++;

    try {
      // ارسال مستقیم پکت استاندارد به OpenRouter Gateway
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://localhost:3000",
            "X-Title": "AI Agents Masterclass Real FS",
          },
          body: JSON.stringify({
            model: "openai/gpt-4o-mini",
            messages: messages,
            tools: ALL_TOOLS_SCHEMA, // استفاده از اسکیمای جدید
            tool_choice: "auto",
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const json: any = await response.json();
      const message = json.choices[0].message;

      // ذخیره پاسخ دستیار در کانتکست
      messages.push(message);

      // اگر مدل پاسخ متنی داشت، چاپش می‌کنیم
      if (message.content) {
        console.log(`\n🤖 Agent: ${message.content}`);
      }

      // بررسی درخواست اجرای ابزار واقعی از سمت مدل
      const toolCalls = message.tool_calls;
      if (!toolCalls || toolCalls.length === 0) {
        break; // اگر ابزاری نخواست، لوپ متوقف شده و منتظر پیام بعدی کاربر می‌ماند
      }

      // اجرای دانه به دانه ابزارهای واقعی روی هارد دیسک
      for (const tc of toolCalls) {
        const toolName = tc.function.name;
        let parsedArgs = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments);
        } catch (e) {}

        console.log(
          `\n⚙️  [Executing Real Tool] -> ${toolName}(${JSON.stringify(parsedArgs)})`,
        );

        // پیدا کردن تابع فیزیکی متناظر و اجرای آن روی دیسک
        const executeFn = TOOLS_RESOLVER[toolName];
        let toolResult = "";

        if (executeFn) {
          toolResult = await executeFn(parsedArgs);
        } else {
          toolResult = `Error: Tool ${toolName} is not registered in resolver.`;
        }

        console.log(`📥 [Tool Output]: ${toolResult}`);

        // بازگرداندن نتیجه فیزیکی هارد دیسک به کانتکست مدل برای دور بعدی
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          name: toolName,
          content: toolResult,
        });
      }
    } catch (error: any) {
      console.error("\n❌ Loop Execution Error:", error.message);
      break;
    }
  }

  // فرخوان دور بعدی گفتگو در ترمینال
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

// استارت چت زنده
console.log("🚀 Real File-System Agent is live! Type 'exit' to quit.");
promptUser();
