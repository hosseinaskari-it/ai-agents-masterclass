import "dotenv/config";

// پایگاه داده متنی محلی ما (دانش اختصاصی ایجنت که مدل از آن بی‌خبر است)
const LOCAL_KNOWLEDGE_BASE = [
  "Shopikar project uses Next.js 15 and React 19 for its e-commerce frontend architecture.",
  "The toy store 'Bazimoz' has implemented a customized caching layer that improved product feed loading speed by 45%.",
  "Hossein's MacBook Pro development environment uses Node.js v20.11.0 and native TypeScript execution via tsx.",
  "The current product feed system for Shopikar was updated in mid-2026 to resolve crawling issues with third-party applications.",
];

/**
 * تابع بومی برای تولید Embedding از طریق اوپن‌آی/اپن‌روتر
 */
/**
 * تابع بومی برای تولید Embedding از طریق اپن‌روتر
 */
async function getEmbedding(text: string): Promise<number[]> {
  const response = await fetch("https://openrouter.ai/api/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      // استفاده از یک مدل وکتورساز استاندارد و در دسترس در اپن‌روتر
      model: "openai/text-embedding-3-small",
      input: text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Embedding API failed with status ${response.status}`);
  }

  const json: any = await response.json();

  // ساختار خروجی وکتور در اپن‌روتر ممکن است مستقیماً در json.data[0].embedding باشد
  if (json.data && json.data[0] && json.data[0].embedding) {
    return json.data[0].embedding;
  }

  throw new Error("Unexpected embedding response structure from OpenRouter.");
}

/**
 * محاسبه فرمول ریاضی شباهت کسینوسی بین دو بردار
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dotProduct = 0.0;
  let normA = 0.0;
  let normB = 0.0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * ابزار RAG برای بازیابی هوشمند مرتبط‌ترین فکت‌ها بر اساس وکتور سرچ
 */
export async function retrieveKnowledge(args: {
  query: string;
}): Promise<string> {
  console.log(
    `\n🔍 [RAG Retrieval] Vector searching database for: "${args.query}"...`,
  );

  try {
    // ۱. تبدیل سؤال کاربر به بردار عددی
    const queryVector = await getEmbedding(args.query);

    const scoredResults: { text: string; score: number }[] = [];

    // ۲. مقایسه وکتور سؤال با تک‌تک فکت‌های دانش محلی
    for (const doc of LOCAL_KNOWLEDGE_BASE) {
      const docVector = await getEmbedding(doc);
      const score = cosineSimilarity(queryVector, docVector);
      scoredResults.push({ text: doc, score });
    }

    // ۳. مرتب‌سازی بر اساس بیشترین شباهت و گلچین کردن ۲ نتیجه برتر
    const topMatches = scoredResults
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    console.log(
      `✅ [RAG] Found ${topMatches.length} relevant context matches.`,
    );

    return topMatches
      .map((m) => `[Score: ${m.score.toFixed(2)}] ${m.text}`)
      .join("\n");
  } catch (error: any) {
    return `Error retrieving knowledge via RAG: ${error.message}`;
  }
}
