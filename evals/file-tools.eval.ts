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

const executor = async (data: EvalData) => {
  return singleTurnWithMocks(data);
};

evaluate({
  data: dataset as Array<{ data: EvalData; target: EvalTarget }>,
  executor,
  evaluators: {
    toolsSelected: (output, target) => {
      if (target?.category !== "golden") return 1;
      return toolsSelected(output, target);
    },

    toolsAvoided: (output, target) => {
      if (target?.category !== "negative") return 1;
      return toolsAvoided(output, target);
    },

    selectionScore: (output, target) => {
      if (target?.category !== "secondary") return 1;
      return toolSelectionScore(output, target);
    },
  },
  config: {
    projectApiKey: process.env.LMNR_API_KEY as string,
  },
  groupName: "file-tools-selection",
});
