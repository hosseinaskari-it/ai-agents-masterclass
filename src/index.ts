import "dotenv/config";
import { runAgent } from "./agent/run.js";

async function main() {
  const userMessage = "What is the current time?";

  console.log("--- Starting Agent ---");

  await runAgent(userMessage, [], {
    onToken: (token) => {
      process.stdout.write(token);
    },
    onToolCallStart: (toolName, args) => {
      console.log(`\n[Tool Call Start]: ${toolName}`, args);
    },
    onToolCallEnd: (toolName, result) => {
      console.log(`\n[Tool Call End]: ${toolName} -> Result received`);
    },
    onComplete: (fullResponse) => {
      console.log("\n\n--- Final Response ---");
      console.log(fullResponse);
    },
  });
}

main().catch(console.error);
