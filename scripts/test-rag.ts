import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import "dotenv/config";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";

interface TestCase {
  name: string;
  question: string;
  expectation: string;
}

const testCases: TestCase[] = [
  {
    name: "Positive Test - Free Sugars Limits",
    question: "What does the evidence say about limiting free sugars?",
    expectation: "Should cite evidence about sugar recommendations and health effects",
  },
  {
    name: "Positive Test - Spanish Query",
    question: "¿Qué dice la evidencia sobre limitar azúcares libres?",
    expectation: "Should respond in Spanish with citations",
  },
  {
    name: "Negative Test - Added Sugars Benefits",
    question: "Does the paper support benefits of added sugars?",
    expectation: "Should indicate no evidence of benefits or negative effects",
  },
  {
    name: "Health Outcomes",
    question: "What are the effects of free sugars on obesity?",
    expectation: "Should cite specific sections about obesity",
  },
];

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.replace(/\n/g, " ").trim(),
  });
  return response.data[0].embedding;
}

async function testRAG(question: string): Promise<{
  chunks: Array<{
    section: string;
    similarity: number;
    content: string;
  }>;
}> {
  const embedding = await generateEmbedding(question);

  const { data, error } = await supabase.rpc("search_paper_chunks_with_paper", {
    query_embedding: embedding,
    match_threshold: 0.65,
    match_count: 5,
  });

  if (error) {
    throw new Error(`Search error: ${error.message}`);
  }

  return {
    chunks: (data || []).map((chunk: { section: string; similarity: number; content: string }) => ({
      section: chunk.section,
      similarity: chunk.similarity,
      content: chunk.content.substring(0, 200) + "...",
    })),
  };
}

async function runTests(): Promise<void> {
  console.log("🧪 RAG Test Suite\n");
  console.log("=".repeat(60) + "\n");

  // First, check database status
  console.log("📊 Checking database status...\n");

  const { count: paperCount } = await supabase
    .from("papers")
    .select("*", { count: "exact", head: true });

  const { count: chunkCount } = await supabase
    .from("paper_chunks")
    .select("*", { count: "exact", head: true });

  console.log(`Papers in database: ${paperCount || 0}`);
  console.log(`Chunks in database: ${chunkCount || 0}`);
  console.log("\n" + "=".repeat(60) + "\n");

  if (!chunkCount || chunkCount === 0) {
    console.log("❌ No chunks found. Run 'npm run ingest' first.");
    process.exit(1);
  }

  // Run test cases
  for (const testCase of testCases) {
    console.log(`📝 Test: ${testCase.name}`);
    console.log(`   Question: ${testCase.question}`);
    console.log(`   Expected: ${testCase.expectation}`);

    try {
      const result = await testRAG(testCase.question);

      if (result.chunks.length === 0) {
        console.log("   ⚠️  No relevant chunks found");
      } else {
        console.log(`   ✅ Found ${result.chunks.length} relevant chunks:`);
        result.chunks.forEach((chunk, i) => {
          console.log(`      [${i + 1}] ${chunk.section} (${(chunk.similarity * 100).toFixed(1)}% match)`);
        });
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    }

    console.log("\n" + "-".repeat(60) + "\n");
  }

  console.log("✅ Test suite complete");
}

runTests().catch(console.error);
