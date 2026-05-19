import fs from "fs/promises";
import path from "path";

/**
 * تبدیل خودکار لاگ‌های منفی کاربر به تست‌کیس‌های واقعی ارزیابی (Flywheel Promotion)
 */
async function promoteNegativeLogsToEvals() {
  const logDir = path.join(process.cwd(), "src/agent/logs");
  const evalFilePath = path.join(
    process.cwd(),
    "evals/file-system-live.eval.ts",
  );

  try {
    const files = await fs.readdir(logDir);
    // پیدا کردن لاگ‌های منفی
    const negativeLogFiles = files.filter((f) => f.endsWith("-down.json"));

    if (negativeLogFiles.length === 0) {
      console.log("ℹ️ No new negative traces found to promote.");
      return;
    }

    console.log(
      `\n🚀 [Flywheel Promotion] Found ${negativeLogFiles.length} negative feedback traces.`,
    );

    // خواندن فایل اول برای نمونه و استخراج دیتا
    const targetLogPath = path.join(logDir, negativeLogFiles[0]);
    const logRaw = await fs.readFile(targetLogPath, "utf-8");
    const logData = JSON.parse(logRaw);

    // ۱. فرمت‌بندی لاگ به صورت یک تست‌کیس استاندارد برای مجموعه evals ما
    const newTestCase = {
      data: {
        messages: [
          {
            role: "system",
            content:
              "You are a highly capable AI agent that uses code execution and terminal commands efficiently.",
          },
          { role: "user", content: logData.userInput },
        ],
        mockTools: {
          executeCode: {
            description:
              "Execute mathematical, data processing, or algorithmic calculations.",
            result: "610", // نتیجه درست که انتظار داریم مدل به آن برسد
          },
        },
      },
      target: {
        expectedToolOrder: ["executeCode"], // مدل باید به جای RAG از ابزار اجرای کد استفاده کند
        originalTask: `User feedback correction: ${logData.feedbackNotes}`,
      },
    };

    // ۲. خواندن فایل تست‌های فعلی
    let evalFileContent = await fs.readFile(evalFilePath, "utf-8");

    // پیدا کردن انتهای آرایه برای تزریق تست جدید (یک جایگذاری رشته‌ای تمیز و بومی)
    const arrayEndIndex = evalFileContent.lastIndexOf("];");
    if (arrayEndIndex !== -1) {
      const injectedCode = `,\n  // 🔥 Automatically promoted from production logs via Data Flywheel\n  ${JSON.stringify(newTestCase, null, 4)}\n`;

      evalFileContent =
        evalFileContent.slice(0, arrayEndIndex) +
        injectedCode +
        evalFileContent.slice(arrayEndIndex);

      await fs.writeFile(evalFilePath, evalFileContent, "utf-8");
      console.log(
        `✅ [Flywheel Success] Successfully converted production bug into a permanent test case in evals dataset!`,
      );

      // پاک کردن لاگ پردازش شده برای جلوگیری از تکرار
      await fs.unlink(targetLogPath);
    }
  } catch (error: any) {
    console.error("❌ Flywheel promotion failed:", error.message);
  }
}

promoteNegativeLogsToEvals();
