import "dotenv/config";
import { runAgent } from "./agent/run.js"; // حتما با پسوند .js

async function main() {
  try {
    const response = await runAgent(
      "سلام! اگر پیامت را می‌بینم یعنی همه چیز درست است.",
    );
    console.log("AI Response:", response);
  } catch (error) {
    console.error("خطا در اجرا:", error);
  }
}

main();
