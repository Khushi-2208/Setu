import * as cheerio from "cheerio";
import { extractText } from "unpdf";
import type { ChunkedSection } from "./types";

const MIN_CHUNK_TOKENS = 260;
const TARGET_CHUNK_TOKENS = 380;
const MAX_CHUNK_TOKENS = 500;
const OVERLAP_SENTENCES = 2;

export function estimateTokenCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words * 1.3));
}

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function looksLikeHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (/^#{1,4}\s+/.test(trimmed)) return true;
  if (/^(SECTION|RULE|CHAPTER|PART|CLAUSE|ANNEXURE|NOTIFICATION)\b/i.test(trimmed)) return true;
  if (/^\d+(\.\d+){0,2}\s+[A-Z][A-Za-z0-9\s,&()/-]{3,80}$/.test(trimmed)) return true;
  if (trimmed.length >= 6 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed)) {
    return true;
  }
  return false;
}

export async function extractPdfSections(buffer: ArrayBuffer): Promise<string> {
  const { text } = await extractText(new Uint8Array(buffer), { mergePages: false });
  const pages = Array.isArray(text) ? text : [String(text)];
  return normalizeWhitespace(pages.join("\n\n"));
}

export function extractHtmlSections(html: string): string {
  const $ = cheerio.load(html);
  $("script, style, noscript, iframe, svg, nav, footer, header").remove();

  const lines: string[] = [];
  const mainRoot = $("main, article, .content, #content, body").first();
  const root = mainRoot.length > 0 ? mainRoot : $("body");

  root.find("h1, h2, h3, h4, p, li, dt, dd, tr").each((_, el) => {
    const tag = (el as { tagName?: string }).tagName?.toLowerCase() ?? "";
    const text = normalizeWhitespace($(el).text());
    if (!text) return;

    if (tag === "h1" || tag === "h2" || tag === "h3" || tag === "h4") {
      lines.push(`## ${text}`);
    } else if (tag === "tr") {
      const cells = $(el)
        .find("th, td")
        .map((__, cell) => normalizeWhitespace($(cell).text()))
        .get()
        .filter(Boolean);
      if (cells.length > 0) {
        lines.push(cells.join(" | "));
      }
    } else if (text.length >= 20) {
      lines.push(text);
    }
  });

  if (lines.length === 0) {
    return normalizeWhitespace($("body").text());
  }

  return normalizeWhitespace(lines.join("\n\n"));
}

function splitParagraphIntoSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+(?=[A-Z0-9\u0900-\u097F("'])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Splits extracted rule text into 300–500 token chunks while preserving the
 * active section heading prefix (`Section: <heading>\n\n...`), matching the
 * existing Qdrant payload schema.
 */
export function chunkRuleDocument(rawText: string, fallbackSection = "General"): ChunkedSection[] {
  const normalized = normalizeWhitespace(rawText);
  if (!normalized) return [];

  const blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const sectionBuckets: Array<{ section: string; paragraphs: string[] }> = [];
  let currentSection = fallbackSection;
  let currentParagraphs: string[] = [];

  for (const block of blocks) {
    const firstLine = block.split("\n")[0]?.trim() ?? "";
    if (looksLikeHeading(block)) {
      if (currentParagraphs.length > 0) {
        sectionBuckets.push({ section: currentSection, paragraphs: currentParagraphs });
        currentParagraphs = [];
      }
      currentSection = block.replace(/^#{1,4}\s+/, "").trim();
      continue;
    }

    if (looksLikeHeading(firstLine) && block.includes("\n")) {
      if (currentParagraphs.length > 0) {
        sectionBuckets.push({ section: currentSection, paragraphs: currentParagraphs });
        currentParagraphs = [];
      }
      currentSection = firstLine.replace(/^#{1,4}\s+/, "").trim();
      const rest = block.slice(firstLine.length).trim();
      if (rest) currentParagraphs.push(rest);
      continue;
    }

    currentParagraphs.push(block);
  }

  if (currentParagraphs.length > 0) {
    sectionBuckets.push({ section: currentSection, paragraphs: currentParagraphs });
  }

  const chunks: ChunkedSection[] = [];
  let chunkIndex = 0;

  for (const bucket of sectionBuckets) {
    const sentences = bucket.paragraphs.flatMap((p) => {
      if (estimateTokenCount(p) <= MAX_CHUNK_TOKENS - 30) {
        return [p];
      }
      return splitParagraphIntoSentences(p);
    });

    let buffer: string[] = [];
    const flushChunk = () => {
      if (buffer.length === 0) return;
      const body = buffer.join(" ").trim();
      if (!body) return;
      const fullText = `Section: ${bucket.section}\n\n${body}`;
      chunks.push({
        chunk_index: chunkIndex++,
        section: bucket.section,
        text: fullText,
        token_count: estimateTokenCount(fullText),
      });
    };

    for (const sentence of sentences) {
      const candidate = [...buffer, sentence].join(" ");
      const candidateTokens = estimateTokenCount(`Section: ${bucket.section}\n\n${candidate}`);

      if (buffer.length > 0 && candidateTokens > MAX_CHUNK_TOKENS) {
        flushChunk();
        const overlap = buffer.slice(-OVERLAP_SENTENCES);
        buffer = [...overlap, sentence];
      } else {
        buffer.push(sentence);
        if (candidateTokens >= TARGET_CHUNK_TOKENS) {
          flushChunk();
          buffer = buffer.slice(-OVERLAP_SENTENCES);
        }
      }
    }

    // Flush trailing buffer; merge tiny tail into previous chunk of same section when safe
    if (buffer.length > 0) {
      const tailBody = buffer.join(" ").trim();
      const prev = chunks[chunks.length - 1];
      if (
        prev &&
        prev.section === bucket.section &&
        estimateTokenCount(tailBody) < MIN_CHUNK_TOKENS / 2 &&
        prev.token_count + estimateTokenCount(tailBody) <= MAX_CHUNK_TOKENS
      ) {
        prev.text = `${prev.text} ${tailBody}`;
        prev.token_count = estimateTokenCount(prev.text);
      } else {
        flushChunk();
      }
    }
  }

  return chunks;
}
