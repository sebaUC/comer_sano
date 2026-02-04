import OpenAI from "openai";

let openaiInstance: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiInstance) {
    openaiInstance = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: parseInt(process.env.OPENAI_TIMEOUT || "25000"),
    });
  }
  return openaiInstance;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const embeddingModel = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";

  const response = await getOpenAI().embeddings.create({
    model: embeddingModel,
    input: text.replace(/\n/g, " ").trim(),
  });

  return response.data[0].embedding;
}

export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const embeddingModel = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";

  const response = await getOpenAI().embeddings.create({
    model: embeddingModel,
    input: texts.map((t) => t.replace(/\n/g, " ").trim()),
  });

  return response.data.map((d) => d.embedding);
}
