/**
 * Validate Paper Chunks Script
 *
 * Checks that chunks in the database:
 * 1. Are correctly associated with their papers
 * 2. Contain actual content from the source PDF
 * 3. Have valid embeddings
 */

import * as fs from "fs";
import * as path from "path";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse");
import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface ValidationResult {
  paperId: string;
  paperTitle: string;
  fileName: string;
  totalChunks: number;
  validChunks: number;
  invalidChunks: number;
  missingInPdf: string[];
  issues: string[];
}

interface MetadataEntry {
  title: string;
  authors: string;
  year: number;
  journal: string;
  layers?: string[];
}

function loadMetadata(): Record<string, MetadataEntry> {
  const metadataPath = path.join(process.cwd(), "papers", "metadata.json");
  if (fs.existsSync(metadataPath)) {
    const content = fs.readFileSync(metadataPath, "utf-8");
    return JSON.parse(content);
  }
  return {};
}

async function extractPdfText(filePath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(filePath);
  const pdfData = await pdfParse(dataBuffer);
  return pdfData.text.toLowerCase();
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[""'']/g, "")
    .trim();
}

function findKeyPhrases(chunkContent: string): string[] {
  const normalized = normalizeText(chunkContent);
  const words = normalized.split(" ");
  const phrases: string[] = [];

  for (let i = 0; i < words.length - 5; i += 20) {
    const phrase = words.slice(i, i + 6).join(" ");
    if (phrase.length > 20) {
      phrases.push(phrase);
    }
  }

  return phrases.slice(0, 3);
}

async function validatePaper(
  paperId: string,
  paperTitle: string,
  fileName: string,
  pdfText: string
): Promise<ValidationResult> {
  const result: ValidationResult = {
    paperId,
    paperTitle,
    fileName,
    totalChunks: 0,
    validChunks: 0,
    invalidChunks: 0,
    missingInPdf: [],
    issues: [],
  };

  const { data: chunks, error } = await supabase
    .from("paper_chunks")
    .select("id, content, section, embedding")
    .eq("paper_id", paperId);

  if (error) {
    result.issues.push(`Error fetching chunks: ${error.message}`);
    return result;
  }

  if (!chunks || chunks.length === 0) {
    result.issues.push("No chunks found for this paper");
    return result;
  }

  result.totalChunks = chunks.length;
  const normalizedPdfText = normalizeText(pdfText);

  for (const chunk of chunks) {
    let isValid = true;
    const chunkIssues: string[] = [];

    if (!chunk.content || chunk.content.length < 100) {
      chunkIssues.push("Chunk content too short or empty");
      isValid = false;
    }

    if (!chunk.embedding || chunk.embedding.length === 0) {
      chunkIssues.push("Missing embedding");
      isValid = false;
    }

    if (chunk.content) {
      const keyPhrases = findKeyPhrases(chunk.content);
      let foundPhrases = 0;

      for (const phrase of keyPhrases) {
        if (normalizedPdfText.includes(phrase)) {
          foundPhrases++;
        }
      }

      if (keyPhrases.length > 0 && foundPhrases === 0) {
        chunkIssues.push(`No key phrases found in PDF`);
        result.missingInPdf.push(chunk.id);
        isValid = false;
      }
    }

    if (isValid) {
      result.validChunks++;
    } else {
      result.invalidChunks++;
      result.issues.push(`Chunk ${chunk.id} (${chunk.section}): ${chunkIssues.join(", ")}`);
    }
  }

  return result;
}

async function main(): Promise<void> {
  console.log("🔍 Validating Paper Chunks\n");
  console.log("=".repeat(60) + "\n");

  const papersDir = path.join(process.cwd(), "papers");
  const metadata = loadMetadata();

  const { data: papers, error } = await supabase
    .from("papers")
    .select("id, title, file_name");

  if (error) {
    console.error("❌ Error fetching papers:", error.message);
    process.exit(1);
  }

  if (!papers || papers.length === 0) {
    console.log("No papers found in database");
    process.exit(0);
  }

  console.log(`Found ${papers.length} paper(s) in database\n`);

  const results: ValidationResult[] = [];
  let totalValid = 0;
  let totalInvalid = 0;

  for (const paper of papers) {
    console.log(`📄 Validating: ${paper.title}`);
    console.log(`   File: ${paper.file_name}`);

    const pdfPath = path.join(papersDir, paper.file_name);
    if (!fs.existsSync(pdfPath)) {
      console.log(`   ⚠️  PDF file not found: ${paper.file_name}`);
      results.push({
        paperId: paper.id,
        paperTitle: paper.title,
        fileName: paper.file_name,
        totalChunks: 0,
        validChunks: 0,
        invalidChunks: 0,
        missingInPdf: [],
        issues: ["PDF file not found"],
      });
      continue;
    }

    const paperMeta = metadata[paper.file_name];
    if (!paperMeta) {
      console.log(`   ⚠️  No metadata entry for: ${paper.file_name}`);
    } else if (paperMeta.layers) {
      console.log(`   Layers: ${paperMeta.layers.join(", ")}`);
    }

    let pdfText: string;
    try {
      pdfText = await extractPdfText(pdfPath);
      console.log(`   PDF text length: ${pdfText.length} chars`);
    } catch (err) {
      console.log(`   ❌ Error reading PDF: ${err}`);
      results.push({
        paperId: paper.id,
        paperTitle: paper.title,
        fileName: paper.file_name,
        totalChunks: 0,
        validChunks: 0,
        invalidChunks: 0,
        missingInPdf: [],
        issues: [`Error reading PDF: ${err}`],
      });
      continue;
    }

    const result = await validatePaper(paper.id, paper.title, paper.file_name, pdfText);
    results.push(result);

    totalValid += result.validChunks;
    totalInvalid += result.invalidChunks;

    if (result.invalidChunks === 0 && result.issues.length === 0) {
      console.log(`   ✅ All ${result.totalChunks} chunks valid`);
    } else {
      console.log(`   ⚠️  ${result.validChunks}/${result.totalChunks} valid, ${result.invalidChunks} issues`);
      for (const issue of result.issues.slice(0, 3)) {
        console.log(`      - ${issue}`);
      }
      if (result.issues.length > 3) {
        console.log(`      ... and ${result.issues.length - 3} more issues`);
      }
    }
    console.log();
  }

  console.log("=".repeat(60));
  console.log("\n📊 VALIDATION SUMMARY\n");
  console.log(`Total papers: ${papers.length}`);
  console.log(`Total chunks: ${totalValid + totalInvalid}`);
  console.log(`Valid chunks: ${totalValid}`);
  console.log(`Invalid chunks: ${totalInvalid}`);

  const papersWithIssues = results.filter(r => r.issues.length > 0);
  if (papersWithIssues.length > 0) {
    console.log(`\n⚠️  Papers with issues (${papersWithIssues.length}):`);
    for (const p of papersWithIssues) {
      console.log(`   - ${p.fileName}: ${p.issues.length} issue(s)`);
    }
  }

  const papersInDb = papers.map(p => p.file_name);
  const papersInMetadata = Object.keys(metadata);
  const missingInDb = papersInMetadata.filter(f => !papersInDb.includes(f));

  if (missingInDb.length > 0) {
    console.log(`\n📝 Papers in metadata.json but NOT in database (${missingInDb.length}):`);
    for (const f of missingInDb) {
      console.log(`   - ${f}`);
    }
    console.log("\n   Run 'npx ts-node -P scripts/tsconfig.json scripts/ingest.ts' to ingest");
  }

  console.log("\n✅ Validation complete");
}

main().catch(console.error);
