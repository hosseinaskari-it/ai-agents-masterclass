import fs from "fs/promises";
import path from "path";
import os from "os";
import shell from "shelljs";

/**
 * اجرای کدهای داینامیک با نوشتن در فایل موقت و ران کردن رانتایم اختصاصی
 */
export async function executeCode(args: {
  code: string;
  language?: "javascript" | "python" | "typescript";
}): Promise<string> {
  const language = args.language || "javascript";
  console.log(`\n🚀 [Code Execution] Running ${language} snippet...`);

  const extensions: Record<string, string> = {
    javascript: ".js",
    python: ".py",
    typescript: ".ts",
  };

  const commands: Record<string, (file: string) => string> = {
    javascript: (file) => `node ${file}`,
    python: (file) => `python3 ${file}`,
    typescript: (file) => `npx tsx ${file}`,
  };

  const ext = extensions[language];
  const getCommand = commands[language];

  if (!ext || !getCommand) {
    return `Error: Unsupported language "${language}". Supported languages are: javascript, python, typescript.`;
  }

  const tmpFile = path.join(os.tmpdir(), `code-exec-${Date.now()}${ext}`);

  try {
    // نوشتن کد در دایرکتوری تمپ سیستم عامل
    await fs.writeFile(tmpFile, args.code, "utf-8");

    // اجرای اسکریپت
    const command = getCommand(tmpFile);
    const result = shell.exec(command, { silent: true });

    let output = "";
    if (result.stdout) {
      output += result.stdout;
    }
    if (result.stderr) {
      output += result.stderr;
    }

    if (result.code !== 0) {
      return `Execution failed (exit code ${result.code}):\n${output}`;
    }

    return output || "Code executed successfully (no output)";
  } catch (error: any) {
    return `Error executing code: ${error.message}`;
  } finally {
    // پاک‌سازی حتمی فایل موقت برای پر نشدن حافظه سیستم
    try {
      await fs.unlink(tmpFile);
    } catch {
      // نادیده گرفتن خطای حذف
    }
  }
}
