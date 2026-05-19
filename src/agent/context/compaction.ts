import "dotenv/config";

const SUMMARIZATION_PROMPT = `You are a conversation summarizer. Your task is to create a concise summary of the conversation so far that preserves:
1. Key decisions and conclusions reached
2. Important context and facts mentioned
3. Any pending tasks or questions
4. The overall goal of the conversation

Be concise but complete. The summary should allow the conversation to continue naturally.
Conversation to summarize:`;

/**
 * تبدیل آرایه پیام‌ها به متن خام برای ارسال به مدل خلاصه‌ساز
 */
function messagesToText(messages: any[]): string {
  return messages
    .map(
      (m) =>
        `${m.role.toUpperCase()}: ${typeof m.content === "string" ? m.content : JSON.stringify(m.content)}`,
    )
    .join("\n");
}

/**
 * هسته اصلی خلاصه‌سازی تاریخچه چت
 */
export async function compactConversation(messages: any[]): Promise<any[]> {
  // جدا کردن سیستم پرامپت (چون سیستم پرامپت نباید خلاصه شود و باید همیشه ثابت بماند)
  const systemMessage = messages.find((m) => m.role === "system");
  const conversationMessages = messages.filter((m) => m.role !== "system");

  if (conversationMessages.length === 0) {
    return messages;
  }

  const conversationText = messagesToText(conversationMessages);
  console.log(
    `\n⚠️  [Context Management] Context window threshold hit! Triggering LLM Compaction...`,
  );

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
          model: "openai/gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are a helpful assistant specialized in condensing context.",
            },
            {
              role: "user",
              content: SUMMARIZATION_PROMPT + "\n\n" + conversationText,
            },
          ],
          temperature: 0.3,
        }),
      },
    );

    if (!response.ok) {
      throw new Error(`Summarizer failed with HTTP ${response.status}`);
    }

    const json: any = await response.json();
    const summary = json.choices[0].message.content || "No summary generated.";

    console.log(`✅ [Context Management] Conversation successfully compacted.`);

    // ساخت آرایه پیام‌های جدید و فشرده (Seed) طبق استاندارد درس
    const compactedMessages: any[] = [];

    if (systemMessage) {
      compactedMessages.push(systemMessage);
    }

    compactedMessages.push(
      {
        role: "user",
        content: `[CONVERSATION SUMMARY]\nThe following is a summary of our conversation so far:\n\n${summary}\n\nPlease continue from where we left off.`,
      },
      {
        role: "assistant",
        content:
          "I understand. I've reviewed the summary of our conversation and I'm ready to continue. How can I help you next?",
      },
    );

    return compactedMessages;
  } catch (error: any) {
    console.error(
      "❌ [Context Management Error] Compaction failed, keeping old history:",
      error.message,
    );
    return messages;
  }
}
