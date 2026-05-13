import { SingleTurnResult, EvalTarget } from "./types.js";

export function toolsSelected(
  output: SingleTurnResult,
  target: EvalTarget,
): number {
  if (!target.expectedTools?.length) return 1;

  const selected = new Set(output.toolNames);

  const allSelected = target.expectedTools.every((t) => selected.has(t));

  return allSelected ? 1 : 0;
}

export function toolsAvoided(
  output: SingleTurnResult,
  target: EvalTarget,
): number {
  if (!target.forbiddenTools?.length) return 1;

  const selected = new Set(output.toolNames);

  const avoided = !target.forbiddenTools.some((t) => selected.has(t));

  return avoided ? 1 : 0;
}

export function toolSelectionScore(
  output: SingleTurnResult,
  target: EvalTarget,
): number {
  if (!target.expectedTools?.length) return 1;

  const selected = new Set(output.toolNames);
  const expected = new Set(target.expectedTools);

  let correctCount = 0;
  for (const t of selected) {
    if (expected.has(t)) {
      correctCount++;
    }
  }

  return correctCount / Math.max(expected.size, selected.size);
}
