import { evaluate } from "@lmnr-ai/lmnr";
import { toolOrderCorrect, toolsAvoided, llmJudge } from "./evaluators.js";
import type {
  MultiTurnEvalData,
  MultiTurnTarget,
  MultiTurnResult,
} from "./types.js";
import dataset from "./data/agent-multiturn.json" with { type: "json" };
import { multiTurnWithMocks } from "./executors.js";
import "dotenv/config";

/**
 * اجرای ارزیابی چندمرحله‌ای ایجنت (Multi-Turn Agent Evaluation)
 * * این اسکریپت رفتارهای پیچیده ایجنت را در ۳ سناریو تست می‌کند:
 * ۱. شروع تسک از صفر (Fresh Task)
 * ۲. ادامه دادن یک گفتگوی از پیش پر شده (Mid-Conversation)
 * ۳. تست‌های منفی برای اطمینان از عدم استفاده از ابزارهای ممنوعه
 */

// تعریف اگزکیوتور برای اجرای ایجنت در محیط شبیه‌سازی شده
const executor = async (data: MultiTurnEvalData): Promise<MultiTurnResult> => {
  return multiTurnWithMocks(data);
};

// استارت عملیات ارزیابی و اتصال به پلتفرم لمینار
evaluate({
  data: dataset as unknown as Array<{
    data: MultiTurnEvalData;
    target: MultiTurnTarget;
  }>,
  executor,
  evaluators: {
    // ۱. بررسی اینکه آیا ابزارها با ترتیب منطقی و درست صدا زده شده‌اند؟
    toolOrder: (output, target) => {
      if (!target) return 1;
      return toolOrderCorrect(output, target);
    },
    // ۲. بررسی اینکه ایجنت به سراغ ابزارهای ممنوعه نرفته باشد
    toolsAvoided: (output, target) => {
      if (!target?.forbiddenTools?.length) return 1;
      return toolsAvoided(output, target);
    },
    // ۳. داوری کیفیت و صحت پاسخ نهایی توسط قاضی هوش مصنوعی (LLM-as-Judge)
    outputQuality: async (output, target) => {
      if (!target) return 1;
      return llmJudge(output, target);
    },
  },
  config: {
    projectApiKey: process.env.LMNR_API_KEY,
  },
  groupName: "agent-multiturn",
});
