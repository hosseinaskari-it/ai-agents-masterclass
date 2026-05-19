import { TOOLS_RESOLVER } from "./index.js";

interface ExecuteToolArgs {
  toolName: string;
  arguments: string | Record<string, any>;
}

/**
 * مجری بومی ابزارها برای استفاده در بخش ارزیابی یا لوپ‌های داخلی
 */
export async function executeTool({
  toolName,
  arguments: toolArgs,
}: ExecuteToolArgs): Promise<string> {
  // پیدا کردن تابع واقعی از روی مپ رزولور جدیدمان
  const executeFn = TOOLS_RESOLVER[toolName];

  if (!executeFn) {
    return `Error: Tool "${toolName}" is not registered in the system.`;
  }

  try {
    // پارس کردن آرگومان‌ها در صورتی که به صورت رشته فرستاده شده باشند
    let parsedArgs = toolArgs;
    if (typeof toolArgs === "string") {
      try {
        parsedArgs = JSON.parse(toolArgs);
      } catch (e) {
        return `Error: Invalid JSON arguments provided for tool "${toolName}"`;
      }
    }

    // اجرای تابع فیزیکی و بازگرداندن نتیجه
    const result = await executeFn(parsedArgs);
    return String(result);
  } catch (error: any) {
    return `Error executing tool "${toolName}": ${error.message}`;
  }
}
