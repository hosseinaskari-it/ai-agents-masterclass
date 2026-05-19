// ۱. ایمپورت تابع RAG
import { retrieveKnowledge } from "./rag.js";
import { readFile, writeFile, listFiles, deleteFile } from "./file.js";
import { realWebSearch } from "./webSearch.js";
import { runCommand } from "./shell.js";
import { executeCode } from "./codeExecution.js";

export const ALL_TOOLS_SCHEMA = [
  {
    type: "function",
    function: {
      name: "retrieveKnowledge",
      description:
        "Query the local company database to fetch internal private project specifications, cache details, and technical stack facts.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "The search query related to internal project specs",
          },
        },
        required: ["query"],
      },
    },
  },
  // ... بقیه ابزارهای قبلی (runCommand, executeCode, webSearch, readFile, ...) بدون تغییر زیر آن بمانند
];

export const TOOLS_RESOLVER: Record<string, Function> = {
  retrieveKnowledge, // 🔥 اضافه شدن رزولور فیزیکی RAG
  runCommand,
  executeCode,
  webSearch: realWebSearch,
  readFile,
  writeFile,
  listFiles,
  deleteFile,
};
