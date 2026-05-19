import { readFile, writeFile, listFiles, deleteFile } from "./file.js";

// ۱. کلید ابزارها همراه با تعاریف استاندارد JSON برای استفاده در بدنه پکت OpenAI/OpenRouter
export const ALL_TOOLS_SCHEMA = [
  {
    type: "function",
    function: {
      name: "readFile",
      description:
        "Read the contents of a file at the specified path. Use this to examine code, configs, or notes.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "The relative or absolute path to the file to read",
          },
        },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "writeFile",
      description:
        "Write or overwrite content to a file at a specific path. Auto-creates directories if missing.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "The path where the file should be saved",
          },
          content: {
            type: "string",
            description: "The full text content to write inside the file",
          },
        },
        required: ["path", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "listFiles",
      description:
        "List all files and sub-directories inside a given directory path to explore the project structure.",
      parameters: {
        type: "object",
        properties: {
          directory: {
            type: "string",
            description:
              "The target directory path to list. Defaults to '.' (root)",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "deleteFile",
      description:
        "Permanently delete a file at the specified path. Use with absolute caution.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "The path to the file to be deleted",
          },
        },
        required: ["path"],
      },
    },
  },
];

// ۲. مپ اجرای توابع فیزیکی متناظر با نام ابزارها
export const TOOLS_RESOLVER: Record<string, Function> = {
  readFile,
  writeFile,
  listFiles,
  deleteFile,
};
