// ۱. تایپ‌های درس چهارم (Single-Turn Evals)
export interface EvalData {
  prompt: string;
  tools: string[];
}

export interface SingleTurnResult {
  toolCalls: any[];
  toolNames: string[];
  selectedAny: boolean;
}

// ۲. تایپ‌های جدید درس پنجم (Multi-Turn Evals)
export interface MockToolConfig {
  description?: string;
  parameters?: any;
  result: any;
}

export interface MultiTurnEvalData {
  prompt?: string;
  messages?: any[];
  mockTools: Record<string, MockToolConfig>;
  config?: {
    model?: string;
    maxSteps?: number;
  };
}

export interface MultiTurnTarget {
  originalTask: string;
  expectedToolOrder?: string[];
  forbiddenTools?: string[];
  mockToolResults?: Record<string, any>;
}

export interface MultiTurnResult {
  text: string;
  steps: Array<{
    toolCalls?: Array<{ toolName: string; args: any }>;
    toolResults?: Array<{ toolName: string; result: any }>;
    text?: string;
  }>;
  toolsUsed: string[];
  toolCallOrder: string[];
}
