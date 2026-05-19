import fs from "fs/promises";
import path from "path";

interface TraceData {
  userInput: string;
  assistantOutput: string;
  tokensUsed: number;
  toolsInvoked: string[];
  feedback: "UP" | "DOWN";
  feedbackNotes: string;
  timestamp: string;
}

/**
 * ذخیره‌سازی زنده تراکنش‌ها و فیدبک کاربر برای ساخت خودکار دیتاست ارزیابی
 */
export async function saveProductionTrace(data: TraceData) {
  try {
    const logDir = path.join(process.cwd(), "src/agent/logs");

    // اصلاح بومی جاوااسکریپتی برای ساخت پوشه با fs به جای دستور پایتونی os
    await fs.mkdir(logDir, { recursive: true });

    const fileName = `trace-${Date.now()}-${data.feedback.toLowerCase()}.json`;
    const filePath = path.join(logDir, fileName);

    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
    console.log(
      `\n💾 [Flywheel Logged] Production trace saved securely to: ${fileName}`,
    );
  } catch (error: any) {
    console.error("❌ Flywheel storage failure:", error.message);
  }
}
