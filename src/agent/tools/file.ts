import fs from "fs/promises";
import path from "path";

/**
 * ۱. خواندن محتوای واقعی یک فایل از روی هارد
 */
export async function readFile(args: { path: string }): Promise<string> {
  try {
    const content = await fs.readFile(args.path, "utf-8");
    return content;
  } catch (error: any) {
    if (error.code === "ENOENT") {
      return `Error: File not found at path: ${args.path}`;
    }
    return `Error reading file: ${error.message}`;
  }
}

/**
 * ۲. نوشتن دیتای واقعی روی هارد (همراه با ساخت خودکار پوشه‌های والد)
 */
export async function writeFile(args: {
  path: string;
  content: string;
}): Promise<string> {
  try {
    const dir = path.dirname(args.path);
    // ساخت پوشه‌ها به صورت recursive (معادل mkdir -p)
    await fs.mkdir(dir, { recursive: true });

    await fs.writeFile(args.path, args.content, "utf-8");
    return `Success: Successfully wrote ${args.content.length} characters to ${args.path}`;
  } catch (error: any) {
    return `Error writing file: ${error.message}`;
  }
}

/**
 * ۳. لیست کردن فایل‌ها و پوشه‌های یک دایرکتوری برای گشت‌وگذار مدل
 */
export async function listFiles(args: { directory?: string }): Promise<string> {
  const targetDir = args.directory || ".";
  try {
    const entries = await fs.readdir(targetDir, { withFileTypes: true });
    const items = entries.map((entry) => {
      const type = entry.isDirectory() ? "[dir]" : "[file]";
      return `${type} ${entry.name}`;
    });

    return items.length > 0
      ? items.join("\n")
      : `Directory "${targetDir}" is empty.`;
  } catch (error: any) {
    if (error.code === "ENOENT") {
      return `Error: Directory not found: ${targetDir}`;
    }
    return `Error listing directory: ${error.message}`;
  }
}

/**
 * ۴. پاک کردن یک فایل واقعی با احتیاط کامل
 */
export async function deleteFile(args: { path: string }): Promise<string> {
  try {
    await fs.unlink(args.path);
    return `Success: Successfully deleted file at ${args.path}`;
  } catch (error: any) {
    if (error.code === "ENOENT") {
      return `Error: File not found: ${args.path}`;
    }
    return `Error deleting file: ${error.message}`;
  }
}
