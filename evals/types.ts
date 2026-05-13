export interface EvalData {
  prompt: string;
  tools: string[];
  config?: {
    model?: string;
    temperature?: number;
  };
}

export interface EvalTarget {
  expectedTools?: string[];
  forbiddenTools?: string[];
  category: "golden" | "secondary" | "negative";
}

export interface SingleTurnResult {
  toolCalls: any[];
  toolNames: string[];
  selectedAny: boolean;
}
