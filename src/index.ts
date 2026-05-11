import "dotenv/config";
import { runAgent } from "./agent/run.js";

async function main() {
  try {
    const response = await runAgent(
      "Hello! If you can see this, it means everything is working correctly.",
    );

    console.log("AI Response:", response);
    console.log(
      "Checking API Key:",
      process.env.OPENAI_API_KEY?.slice(0, 10) + "...",
    );
  } catch (error) {
    console.error("errors", error);
  }
}

main();
