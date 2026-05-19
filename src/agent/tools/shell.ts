import shell from "shelljs";

/**
 * اجرای مستقیم دستورات شل روی سیستم عامل
 */
export async function runCommand(args: { command: string }): Promise<string> {
  console.log(`\n💻 [Shell Execution] Running command: "${args.command}"`);

  const result = shell.exec(args.command, { silent: true });

  let output = "";
  if (result.stdout) {
    output += result.stdout;
  }
  if (result.stderr) {
    output += result.stderr;
  }

  if (result.code !== 0) {
    return `Command failed (exit code ${result.code}):\n${output}`;
  }

  return output || "Command completed successfully (no output)";
}
