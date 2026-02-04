/**
 * Show Sample Chunks Script
 *
 * Displays sample chunks from each paper to verify data quality
 */

import { createClient } from "@supabase/supabase-js";
import "dotenv/config";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function main(): Promise<void> {
  console.log("📚 SAMPLE CHUNKS FROM EACH PAPER\n");
  console.log("=".repeat(80) + "\n");

  // Get all papers
  const { data: papers, error } = await supabase
    .from("papers")
    .select("id, title, file_name, year")
    .order("title");

  if (error) {
    console.error("Error:", error.message);
    return;
  }

  if (!papers || papers.length === 0) {
    console.log("No papers in database");
    return;
  }

  console.log(`Found ${papers.length} papers in database\n`);

  for (const paper of papers) {
    console.log("=".repeat(80));
    console.log(`\n📄 ${paper.title}`);
    console.log(`   File: ${paper.file_name}`);
    console.log(`   Year: ${paper.year}\n`);

    // Get chunks for this paper
    const { data: chunks, error: chunkError } = await supabase
      .from("paper_chunks")
      .select("id, section, content")
      .eq("paper_id", paper.id)
      .order("section");

    if (chunkError) {
      console.log(`   Error fetching chunks: ${chunkError.message}\n`);
      continue;
    }

    if (!chunks || chunks.length === 0) {
      console.log("   ⚠️  No chunks found\n");
      continue;
    }

    console.log(`   Total chunks: ${chunks.length}\n`);

    // Group by section
    const bySection: Record<string, typeof chunks> = {};
    for (const chunk of chunks) {
      const section = chunk.section || "Unknown";
      if (!bySection[section]) bySection[section] = [];
      bySection[section].push(chunk);
    }

    console.log("   Sections:", Object.keys(bySection).join(", "));
    console.log();

    // Show 2 sample chunks
    const samples = chunks.slice(0, 2);

    for (let i = 0; i < samples.length; i++) {
      const chunk = samples[i];
      console.log(`   ─── Sample ${i + 1} [${chunk.section}] ───`);

      // Show first 500 chars of content
      const preview = chunk.content.substring(0, 500);
      const lines = preview.split(/(?<=\. )/);

      for (const line of lines) {
        if (line.trim()) {
          console.log(`   ${line.trim()}`);
        }
      }

      if (chunk.content.length > 500) {
        console.log(`   [...${chunk.content.length - 500} more chars...]`);
      }
      console.log();
    }
  }

  console.log("=".repeat(80));
  console.log("\n✅ Done\n");
}

main().catch(console.error);
