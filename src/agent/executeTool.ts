import { allTools } from "./tools/index.js";
export async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
): Promise<string> {
  const tool = (allTools as any)[toolName];

  if (!tool) {
    throw new Error(`Tool not found: ${toolName}`);
  }

  if (tool.execute) {
    try {
      const result = await tool.execute(args);

      return typeof result === "string" ? result : JSON.stringify(result);
    } catch (error) {
      return `Error executing tool ${toolName}: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  return `Tool ${toolName} was recognized but has no execution logic.`;
}
