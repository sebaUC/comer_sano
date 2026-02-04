import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse");
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import "dotenv/config";

// Initialize clients
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
const CHUNK_MIN_SIZE = 1500;
const CHUNK_MAX_SIZE = 2500;

// Generic section patterns for academic papers
// Patterns must match section headers (numbered or standalone at start)
const SECTION_PATTERNS = [
  { pattern: /^abstract[:\s]/i, name: "Abstract" },
  { pattern: /^\d+\.?\s*introduction\b/i, name: "Introduction" },
  { pattern: /^\d+\.?\s*background\b/i, name: "Background" },
  { pattern: /^\d+\.?\s*methods?\b/i, name: "Methods" },
  { pattern: /^\d+\.?\s*materials?\s*(and|&)\s*methods?\b/i, name: "Methods" },
  { pattern: /^\d+\.?\s*results?\b/i, name: "Results" },
  { pattern: /^\d+\.?\s*discussion\b/i, name: "Discussion" },
  { pattern: /^\d+\.?\s*conclusions?\b/i, name: "Conclusions" },
  { pattern: /^\d+\.?\s*limitations?\b/i, name: "Limitations" },
  { pattern: /^references\b/i, name: "References" },
];

interface PaperMetadata {
  title: string;
  authors: string;
  year: number;
  journal: string;
  doi?: string;
  study_type?: string;
}

interface MetadataFile {
  [filename: string]: PaperMetadata;
}

interface Chunk {
  content: string;
  section: string;
  hash: string;
}

function loadMetadata(): MetadataFile {
  const metadataPath = path.join(process.cwd(), "papers", "metadata.json");
  if (fs.existsSync(metadataPath)) {
    const content = fs.readFileSync(metadataPath, "utf-8");
    return JSON.parse(content);
  }
  return {};
}

function generateHash(content: string): string {
  return crypto.createHash("sha256").update(content).digest("hex");
}

function cleanText(text: string): string {
  return text
    // Normalize whitespace
    .replace(/\s+/g, " ")
    // Remove page number patterns
    .replace(/\b\d+\s+of\s+\d+\b/gi, "")
    .replace(/\bpage\s+\d+\b/gi, "")
    // Normalize quotes and dashes
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    .replace(/[–—]/g, "-")
    // Remove extra spaces
    .replace(/\s+/g, " ")
    .trim();
}

function detectSection(text: string, previousSection: string): string {
  const trimmedText = text.trim().substring(0, 100).toLowerCase();

  for (const { pattern, name } of SECTION_PATTERNS) {
    if (pattern.test(trimmedText)) {
      return name;
    }
  }
  return previousSection;
}

function chunkText(text: string): Chunk[] {
  const chunks: Chunk[] = [];
  let currentSection = "Content";

  // Split by paragraphs
  const paragraphs = text.split(/\n\n+/);

  let currentChunk = "";

  for (const paragraph of paragraphs) {
    const cleanedParagraph = cleanText(paragraph);

    if (!cleanedParagraph || cleanedParagraph.length < 50) {
      continue;
    }

    // Check for section change
    const newSection = detectSection(cleanedParagraph, currentSection);
    if (newSection !== currentSection && newSection !== "Content") {
      // Save current chunk if it exists
      if (currentChunk.length >= CHUNK_MIN_SIZE) {
        chunks.push({
          content: currentChunk.trim(),
          section: currentSection,
          hash: generateHash(currentChunk.trim()),
        });
        currentChunk = "";
      }
      currentSection = newSection;
    }

    // Skip references section content
    if (currentSection === "References") {
      continue;
    }

    // Add paragraph to current chunk
    const potentialChunk = currentChunk ? `${currentChunk} ${cleanedParagraph}` : cleanedParagraph;

    if (potentialChunk.length > CHUNK_MAX_SIZE) {
      // Save current chunk and start new one
      if (currentChunk.length >= CHUNK_MIN_SIZE) {
        chunks.push({
          content: currentChunk.trim(),
          section: currentSection,
          hash: generateHash(currentChunk.trim()),
        });
      }
      currentChunk = cleanedParagraph;
    } else {
      currentChunk = potentialChunk;
    }
  }

  // Add final chunk
  if (currentChunk.length >= CHUNK_MIN_SIZE && currentSection !== "References") {
    chunks.push({
      content: currentChunk.trim(),
      section: currentSection,
      hash: generateHash(currentChunk.trim()),
    });
  }

  return chunks;
}

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text.replace(/\n/g, " ").trim(),
  });
  return response.data[0].embedding;
}

async function ingestPDF(filePath: string, allMetadata: MetadataFile): Promise<void> {
  const fileName = path.basename(filePath);
  console.log(`\n📄 Processing: ${fileName}`);

  // Read PDF
  const dataBuffer = fs.readFileSync(filePath);
  const pdfData = await pdfParse(dataBuffer);

  console.log(`   Pages: ${pdfData.numpages}`);
  console.log(`   Text length: ${pdfData.text.length} characters`);

  // Get metadata from file or fail
  const metadata = allMetadata[fileName];
  if (!metadata) {
    console.error(`   ❌ No metadata found for ${fileName} in papers/metadata.json`);
    console.error(`   Add entry for "${fileName}" in metadata.json and retry.`);
    return;
  }

  console.log(`   Title: ${metadata.title}`);
  console.log(`   Authors: ${metadata.authors}`);
  console.log(`   Year: ${metadata.year}`);

  // Check if paper already exists
  const { data: existingPaper } = await supabase
    .from("papers")
    .select("id")
    .eq("file_name", fileName)
    .single();

  let paperId: string;

  if (existingPaper) {
    console.log(`   Paper already exists with ID: ${existingPaper.id}`);
    paperId = existingPaper.id;
  } else {
    // Insert paper
    const { data: newPaper, error: paperError } = await supabase
      .from("papers")
      .insert({
        title: metadata.title,
        authors: metadata.authors,
        year: metadata.year,
        journal: metadata.journal,
        doi: metadata.doi || null,
        study_type: metadata.study_type || null,
        file_name: fileName,
      })
      .select("id")
      .single();

    if (paperError) {
      throw new Error(`Failed to insert paper: ${paperError.message}`);
    }

    paperId = newPaper.id;
    console.log(`   Created paper with ID: ${paperId}`);
  }

  // Chunk the text
  const chunks = chunkText(pdfData.text);
  console.log(`   Generated ${chunks.length} chunks`);

  // Show section distribution
  const sectionCounts: Record<string, number> = {};
  chunks.forEach(c => {
    sectionCounts[c.section] = (sectionCounts[c.section] || 0) + 1;
  });
  console.log(`   Sections:`, Object.entries(sectionCounts).map(([k, v]) => `${k}(${v})`).join(", "));

  // Get existing chunk hashes for this paper
  const { data: existingChunks } = await supabase
    .from("paper_chunks")
    .select("content_hash")
    .eq("paper_id", paperId);

  const existingHashes = new Set((existingChunks || []).map((c) => c.content_hash));

  // Filter out chunks that already exist
  const newChunks = chunks.filter((c) => !existingHashes.has(c.hash));
  console.log(`   New chunks to process: ${newChunks.length}`);

  if (newChunks.length === 0) {
    console.log("   ✅ All chunks already ingested");
    return;
  }

  // Process chunks in batches
  const BATCH_SIZE = 10;
  let processedCount = 0;

  for (let i = 0; i < newChunks.length; i += BATCH_SIZE) {
    const batch = newChunks.slice(i, i + BATCH_SIZE);

    // Generate embeddings for batch
    const embeddings = await Promise.all(
      batch.map((chunk) => generateEmbedding(chunk.content))
    );

    // Prepare records for insert
    const records = batch.map((chunk, idx) => ({
      paper_id: paperId,
      section: chunk.section,
      topic: chunk.section,
      content: chunk.content,
      content_hash: chunk.hash,
      metadata: {
        char_count: chunk.content.length,
      },
      embedding: embeddings[idx],
    }));

    // Insert chunks
    const { error: chunkError } = await supabase
      .from("paper_chunks")
      .insert(records);

    if (chunkError) {
      console.error(`   ❌ Error inserting chunks: ${chunkError.message}`);
    } else {
      processedCount += batch.length;
      console.log(`   Processed ${processedCount}/${newChunks.length} chunks`);
    }

    // Small delay to avoid rate limiting
    if (i + BATCH_SIZE < newChunks.length) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  console.log(`   ✅ Ingestion complete`);
}

async function main(): Promise<void> {
  console.log("🚀 Starting PDF ingestion pipeline\n");

  const papersDir = path.join(process.cwd(), "papers");

  if (!fs.existsSync(papersDir)) {
    console.error("❌ Papers directory not found. Create 'papers/' and add PDFs.");
    process.exit(1);
  }

  // Load metadata
  const metadata = loadMetadata();
  const metadataCount = Object.keys(metadata).length;

  if (metadataCount === 0) {
    console.error("❌ No metadata.json found in papers/ directory.");
    console.error("   Create papers/metadata.json with paper information.");
    console.error("   Example:");
    console.error(`   {
     "paper-name.pdf": {
       "title": "Paper Title",
       "authors": "Author 1, Author 2",
       "year": 2023,
       "journal": "Journal Name"
     }
   }`);
    process.exit(1);
  }

  console.log(`Loaded metadata for ${metadataCount} paper(s)`);

  const pdfFiles = fs.readdirSync(papersDir).filter((f) => f.endsWith(".pdf"));

  if (pdfFiles.length === 0) {
    console.error("❌ No PDF files found in papers/ directory");
    process.exit(1);
  }

  console.log(`Found ${pdfFiles.length} PDF file(s)`);

  for (const file of pdfFiles) {
    try {
      await ingestPDF(path.join(papersDir, file), metadata);
    } catch (error) {
      console.error(`❌ Error processing ${file}:`, error);
    }
  }

  console.log("\n✅ Ingestion pipeline complete");
}

main().catch(console.error);
