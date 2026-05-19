import { readFile, writeFile, listFiles, deleteFile } from "./file.js";
import { realWebSearch } from "./webSearch.js";
import { runCommand } from "./shell.js";
import { executeCode } from "./codeExecution.js";

export const ALL_TOOLS_SCHEMA = [
  {
    type: "function",
    function: {
      name: "runCommand",
      description:
        "Execute a native shell command on the host machine terminal. Use this for system exploration (ls, grep), git actions, running package builds, or environment inspections.",
      parameters: {
        type: "object",
        properties: {
          command: {
            type: "string",
            description: "The exact shell command line to run",
          },
        },
        required: ["command"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "executeCode",
      description:
        "Execute mathematical, data processing, or algorithmic calculations by writing clean code. Supports JavaScript, Python, and TypeScript. Returns execution logs.",
      parameters: {
        type: "object",
        properties: {
          code: { type: "string", description: "The full script code to run" },
          language: {
            type: "string",
            enum: ["javascript", "python", "typescript"],
            description: "Programming language runtime",
          },
        },
        required: ["code"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "webSearch",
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
      description: "Write or overwrite content to a file at a specific path.",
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
      description:
        "List all files and sub-directories inside a given directory path.",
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
      description: "Permanently delete a file at the specified path.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
];

// مپ رزولور برای اتصال خودکار نام ابزار به تابع فیزیکی
export const TOOLS_RESOLVER: Record<string, Function> = {
  runCommand,
  executeCode,
  webSearch: realWebSearch,
  readFile,
  writeFile,
  listFiles,
  deleteFile,
};
