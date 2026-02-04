import type { SearchResult } from "./types";

// Re-export prompts from new modular system
export { buildQAPrompt } from "@/lib/prompts/qa-prompt";
export { buildMenuPrompt, NO_EVIDENCE_MENU_RESPONSE } from "@/lib/prompts/menu-prompt";

export function extractCitations(
  answer: string,
  searchResults: SearchResult[]
): { number: number; text: string; source: { title: string; year: number | null; section: string | null } }[] {
  const citations: { number: number; text: string; source: { title: string; year: number | null; section: string | null } }[] = [];
  const citationRegex = /\[(\d+)\]/g;
  let match;

  const usedCitations = new Set<number>();
  while ((match = citationRegex.exec(answer)) !== null) {
    const citationNum = parseInt(match[1], 10);
    if (!usedCitations.has(citationNum) && citationNum > 0 && citationNum <= searchResults.length) {
      usedCitations.add(citationNum);
      const result = searchResults[citationNum - 1];
      citations.push({
        number: citationNum,
        text: result.content.substring(0, 200) + "...",
        source: {
          title: result.paper_title,
          year: result.paper_year,
          section: result.section,
        },
      });
    }
  }

  return citations.sort((a, b) => a.number - b.number);
}
