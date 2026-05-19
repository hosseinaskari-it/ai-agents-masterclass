import { readFile, writeFile, listFiles, deleteFile } from "./file.js";
import { realWebSearch } from "./webSearch.js"; // وارد کردن ابزار واقعی

export const ALL_TOOLS_SCHEMA = [
  {
    type: "function",
    function: {
      name: "webSearch", // نام را ثابت نگه می‌داریم تا مدل تغییر نکند
      description:
        "Search the web for real-time live information, current news, dates, and documentation updates.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "The search query string" },
        },
        required: ["query"],
      },
    },
  },
  // ... بقیه اسکیماها (readFile, writeFile, listFiles, deleteFile) بدون تغییر اینجا بمانند
  {
    type: "function",
    function: {
      name: "readFile",
      description: "Read the contents of a file at the specified path.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "writeFile",
      description: "Write content to a file.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" }, content: { type: "string" } },
        required: ["path", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "listFiles",
      description: "List files in directory.",
      parameters: {
        type: "object",
        properties: { directory: { type: "string" } },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "deleteFile",
      description: "Delete a file.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
];

// مپ اجرای توابع فیزیکی متناظر
export const TOOLS_RESOLVER: Record<string, Function> = {
  webSearch: realWebSearch, // 🔥 حالا دیگر فیک نیست! تابع واقعی اجرا می‌شود
  readFile,
  writeFile,
  listFiles,
  deleteFile,
};
