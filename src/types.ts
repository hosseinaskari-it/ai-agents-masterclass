// src/types.ts

export interface ToolCallInfo {
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

export interface AgentCallbacks {
  onToken: (token: string) => void;
  onToolCallStart: (toolName: string, args: any) => void;
  onToolCallEnd: (toolName: string, result: any) => void;
  onComplete: (fullResponse: string) => void;
}

export interface SingleTurnResult {
  toolCalls: any[];
  toolNames: string[];
  selectedAny: boolean;
}

export interface EvalTarget {
  expectedTools?: string[];
  forbiddenTools?: string[];
  category: "golden" | "secondary" | "negative";
}
