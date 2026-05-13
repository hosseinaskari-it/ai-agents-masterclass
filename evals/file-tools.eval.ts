process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const rawKey = process.env.LMNR_API_KEY || "";
console.log("--- API Key Diagnostic ---");
console.log("Length:", rawKey.length);
console.log("First 5 chars:", rawKey.substring(0, 5));
console.log("Last 5 chars:", rawKey.substring(rawKey.length - 5));
console.log("--------------------------");
import "dotenv/config";
import { evaluate } from "@lmnr-ai/lmnr";
import {
  toolsSelected,
  toolsAvoided,
  toolSelectionScore,
} from "./evaluators.js";
import type { EvalData, EvalTarget } from "./types.js";
import dataset from "./data/file-tools.json" with { type: "json" };
import { singleTurnWithMocks } from "./executors.js";

/**
 * File Tools Selection Evaluation
 * تست اینکه آیا مدل ابزارهای فایل (readFile, writeFile و غیره) را درست انتخاب می‌کند یا نه.
 */

// مجری تست که از مدل Mock استفاده می‌کند
const executor = async (data: EvalData) => {
  return singleTurnWithMocks(data);
};

// اجرای اصلی ارزیابی و ارسال به Laminar
evaluate({
  data: dataset as Array<{ data: EvalData; target: EvalTarget }>,
  executor,
  evaluators: {
    // ارزیابی برای سوالات دسته طلایی (حتما باید ابزار درست انتخاب شود)
    toolsSelected: (output, target) => {
      if (target?.category !== "golden") return 1; // اگر طلایی نیست، امتیاز کامل بده تا میانگین خراب نشود
      return toolsSelected(output, target);
    },
    // ارزیابی برای سوالات منفی (نباید هیچ ابزاری انتخاب شود)
    toolsAvoided: (output, target) => {
      if (target?.category !== "negative") return 1;
      return toolsAvoided(output, target);
    },
    // ارزیابی منعطف برای دسته ثانویه
    selectionScore: (output, target) => {
      if (target?.category !== "secondary") return 1;
      return toolSelectionScore(output, target);
    },
  },
  config: {
    // حتما مطمئن شو LMNR_API_KEY در فایل .env تعریف شده باشد
    projectApiKey: process.env.LMNR_API_KEY as string,
  },
  groupName: "file-tools-selection",
});
