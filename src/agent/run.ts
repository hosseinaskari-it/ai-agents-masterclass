import { ALL_TOOLS_SCHEMA, TOOLS_RESOLVER } from "./tools/index.js";
import { SYSTEM_PROMPT } from "./system/prompt.js";
import {
  estimateMessagesTokens,
  MODEL_LIMITS,
  isOverThreshold,
  calculateUsagePercentage,
  compactConversation,
} from "./context/index.js";
import { saveProductionTrace } from "./tools/flywheel.js";
import readline from "readline";
import "dotenv/config";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const MODEL_NAME = "openai/gpt-4o-mini";
const modelLimit = MODEL_LIMITS[MODEL_NAME];
const SENSITIVE_TOOLS = ["runCommand", "deleteFile", "writeFile"];

let messages: any[] = [{ role: "system", content: SYSTEM_PROMPT }];

function askForHumanApproval(toolName: string, args: any): Promise<boolean> {
  return new Promise((resolve) => {
    console.log(`\n🚨 [HITL GATEKEEPER] Target Tool: "${toolName}"`);
    console.log(`📝 Arguments: ${JSON.stringify(args, null, 2)}`);
    rl.question(
      `❓ Do you approve the execution of this tool? (y/n): `,
      (answer) => {
        resolve(answer.toLowerCase() === "y" || answer.toLowerCase() === "yes");
      },
    );
  });
}

/**
 * گرفتن فیدبک زنده به سبک لایک/دیس‌لایک در محیط ترمینال
 */
function promptUserFeedback(): Promise<{
  feedback: "UP" | "DOWN";
  notes: string;
}> {
  return new Promise((resolve) => {
    rl.question(
      `\n📊 [Flywheel Feedback] Rate this response. Thumbs Up (u) / Thumbs Down (d): `,
      (rate) => {
        const isUp = rate.toLowerCase() === "u" || rate.toLowerCase() === "up";
        if (!isUp) {
          rl.question(
            `📝 What went wrong with the agent's behavior? `,
            (notes) => {
              resolve({ feedback: "DOWN", notes });
            },
          );
        } else {
          resolve({ feedback: "UP", notes: "User satisfied" });
        }
      },
    );
  });
}

function reportTokenUsage(): number {
  const currentTokens = estimateMessagesTokens(messages);
  const percentage = calculateUsagePercentage(
    currentTokens,
    modelLimit.contextWindow,
  );
  console.log(
    `\n📊 [Context Monitor] Est. Tokens: ${currentTokens} / ${modelLimit.contextWindow} (${percentage.toFixed(2)}%)`,
  );
  return currentTokens;
}

async function askAgent(userInput: string) {
  messages.push({ role: "user", content: userInput });

  let currentTokens = reportTokenUsage();
  if (isOverThreshold(currentTokens, modelLimit.contextWindow)) {
    messages = await compactConversation(messages);
  }

  let iterations = 0;
  const maxIterations = 8;
  const toolsInvokedInThisTurn: string[] = [];
  let finalAgentOutput = "";

  while (iterations < maxIterations) {
    iterations++;
    currentTokens = reportTokenUsage();

    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: MODEL_NAME,
            messages: messages,
            tools: ALL_TOOLS_SCHEMA,
            tool_choice: "auto",
          }),
        },
      );

      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

      const json: any = await response.json();
      const message = json.choices[0].message;
      messages.push(message);

      if (message.content) {
        console.log(`\n🤖 Agent: ${message.content}`);
        finalAgentOutput = message.content;
      }

      const toolCalls = message.tool_calls;
      if (!toolCalls || toolCalls.length === 0) break;

      let hasCurrentTurnBeenRejected = false;

      for (const tc of toolCalls) {
        const toolName = tc.function.name;
        toolsInvokedInThisTurn.push(toolName);
        let parsedArgs: any = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments);
        } catch (e) {}

        console.log(`\n⚙️  [Model Requested Tool] -> ${toolName}`);

        if (hasCurrentTurnBeenRejected) {
          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            name: toolName,
            content: `Error: Skipped because a previous dependent action was rejected by the supervisor.`,
          });
          continue;
        }

        if (SENSITIVE_TOOLS.includes(toolName)) {
          const hasUserPermission = await askForHumanApproval(
            toolName,
            parsedArgs,
          );
          if (!hasUserPermission) {
            console.log(
              `\n❌ [HITL Rejected] User denied execution for tool: ${toolName}`,
            );
            messages.push({
              role: "tool",
              tool_call_id: tc.id,
              name: toolName,
              content: `Error: Execution rejected by the human supervisor. Do not attempt this action again.`,
            });
            hasCurrentTurnBeenRejected = true;
            continue;
          }
        }

        let toolResult = "";
        if (TOOLS_RESOLVER[toolName]) {
          const executeFn = TOOLS_RESOLVER[toolName];
          toolResult = await executeFn(parsedArgs);

          if (toolName === "webSearch") {
            console.log(
              `📥 [Tool Output]: Successfully fetched live web results.`,
            );
          } else {
            console.log(`📥 [Tool Output]: ${toolResult}`);
          }

          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            name: toolName,
            content: toolResult,
          });
        } else {
          toolResult = `Error: Tool ${toolName} is not registered.`;
          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            name: toolName,
            content: toolResult,
          });
        }
      }
    } catch (error: any) {
      console.error("\n❌ Loop Execution Error:", error.message);
      break;
    }
  }

  // 🔥 فعال‌سازی لایهٔ فلای‌ویل داده پس از اتمام چرخه پاسخ‌دهی
  const userReview = await promptUserFeedback();
  await saveProductionTrace({
    userInput,
    assistantOutput: finalAgentOutput,
    tokensUsed: currentTokens,
    toolsInvoked: toolsInvokedInThisTurn,
    feedback: userReview.feedback,
    feedbackNotes: userReview.notes,
    timestamp: new Date().toISOString(),
  });

  promptUser();
}

function promptUser() {
  rl.question("\n👤 You: ", (input) => {
    if (input.toLowerCase() === "exit") {
      rl.close();
      return;
    }
    askAgent(input);
  });
}

console.log("🚀 Live Agent with Data Flywheel Logging is live!");
promptUser();
