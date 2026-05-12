import "dotenv/config";
import { runAgent } from "./agent/run.js";

async function main() {
  try {
    const response = await runAgent(
      "Get the current time and tell me what it is. You MUST use your tool for this",
    );

    console.log("AI Response:", response);
  } catch (error) {
    console.error("errors", error);
  }
}

main();
