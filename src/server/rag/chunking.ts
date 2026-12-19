import type { Chunk } from "./types";

export interface ChunkOptions {
    targetTokens?: number;
    maxTokens?: number;
    overlapTokens?: number;
}

/** Rough estimate (about 1.3 tokens per word). Swap for a real tokenizer if needed. */
export function countTokens(text: string): number {
    return Math.ceil(splitWords(text).length * 1.3);
}

function splitWords(text: string): string[] {
    return text.split(/\s+/).filter(Boolean);
}

/**
 * Recognises Markdown headings (from the HTML extractor) and the two styles common
 * in text pulled from PDFs: "12. REFUND OF FARE" and "CANCELLATION RULES".
 */
function parseHeading(line: string): { level: number; title: string } | null {
    const trimmed = line.trim();
    const markdown = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (markdown) return { level: markdown[1].length, title: markdown[2] };

    if (trimmed.length < 4 || trimmed.length > 90 || /[.,;:]$/.test(trimmed)) return null;

    const numbered = trimmed.match(/^(\d+(?:\.\d+)*)\.?\s+[A-Z][^.]*$/);
    if (numbered && splitWords(trimmed).length <= 12) {
        return { level: Math.min(numbered[1].split(".").length + 1, 6), title: trimmed };
    }

    const letters = trimmed.replace(/[^A-Za-z]/g, "");
    if (letters.length >= 4 && letters === letters.toUpperCase()) {
        return { level: 1, title: trimmed };
    }
    return null;
}

function splitSections(content: string): { section: string; body: string }[] {
    const sections: { section: string; body: string }[] = [];
    const trail: { level: number; title: string }[] = [];
    let body: string[] = [];

    const flush = () => {
        const text = body.join("\n").trim();
        if (text) {
            sections.push({ section: trail.map((h) => h.title).join(" > ") || "General", body: text });
        }
        body = [];
    };

    for (const line of content.replace(/\r\n?/g, "\n").split("\n")) {
        const heading = parseHeading(line);
        if (!heading) {
            body.push(line);
            continue;
        }
        flush();
        while (trail.length && trail[trail.length - 1].level >= heading.level) trail.pop();
        trail.push(heading);
    }
    flush();
    return sections;
}

/**
 * Splits into chunks of about `targetTokens`, never above `maxTokens` (heading included).
 * Consecutive chunks of the same section share `overlapTokens` of text.
 */
export function chunkDocument(content: string, options: ChunkOptions = {}): Chunk[] {
    const { targetTokens = 400, maxTokens = 500, overlapTokens = 60 } = options;
    if (targetTokens <= 0 || maxTokens < targetTokens || overlapTokens < 0 || overlapTokens >= targetTokens) {
        throw new Error("Invalid chunking configuration");
    }

    const toWords = (tokens: number) => Math.floor(tokens / 1.3);
    const chunks: Chunk[] = [];

    for (const { section, body } of splitSections(content)) {
        const header = `Section: ${section}\n\n`;
        const headerWords = splitWords(header).length;
        const target = Math.max(1, toWords(targetTokens) - headerWords);
        const max = Math.max(target, toWords(maxTokens) - headerWords);
        const overlap = Math.min(toWords(overlapTokens), target - 1);

        const words = splitWords(body);
        // Word positions where a paragraph ends: the preferred places to cut.
        const breaks: number[] = [];
        let position = 0;
        for (const paragraph of body.split(/\n\s*\n/)) {
            position += splitWords(paragraph).length;
            breaks.push(position);
        }

        let start = 0;
        while (start < words.length) {
            let end = words.length;
            if (end - start > max) {
                const fits = breaks.filter((b) => b > start + overlap && b - start <= target);
                end = fits.length ? fits[fits.length - 1] : start + target;
            }
            const text = header + words.slice(start, end).join(" ");
            chunks.push({ chunk_index: chunks.length, section, text, token_count: countTokens(text) });
            if (end >= words.length) break;
            start = Math.max(end - overlap, start + 1);
        }
    }
    return chunks;
}


// import type { Chunk } from "./types";

// export interface ChunkOptions {
//     targetTokens?: number;
//     maxTokens?: number;
//     overlapTokens?: number;
// }

// /** Rough estimate (about 1.3 tokens per word). Swap for a real tokenizer if needed. */
// export function countTokens(text: string): number {
//     return Math.ceil(splitWords(text).length * 1.3);
// }

// function splitWords(text: string): string[] {
//     return text.split(/\s+/).filter(Boolean);
// }

// /**
//  * Joins wrapped numbered headings from PDF extraction.
//  * Example:
//  * "7. Cancellation Charges for Train Running More than 3 Hours Late and Passenger not"
//  * "travelled"
//  */
// function normalizeHeadingLines(content: string): string {
//     const lines = content.replace(/\r\n?/g, "\n").split("\n");
//     const normalized: string[] = [];

//     for (let i = 0; i < lines.length; i++) {
//         let current = lines[i].trimEnd();

//         const isNumberedHeading =
//             /^\s*\d+(?:\.\d+)*\.\s+[A-Z]/.test(current);

//         if (isNumberedHeading && i + 1 < lines.length) {
//             const next = lines[i + 1].trim();

//             // Join only lowercase continuation lines.
//             if (/^[a-z]/.test(next)) {
//                 current = `${current} ${next}`;
//                 i++;
//             }
//         }

//         normalized.push(current);
//     }

//     return normalized.join("\n");
// }

// /**
//  * Recognises Markdown headings (from the HTML extractor) and the two styles common
//  * in text pulled from PDFs: "12. REFUND OF FARE" and "CANCELLATION RULES".
//  */
// function parseHeading(line: string): { level: number; title: string } | null {
//     const trimmed = line.trim();

//     const markdown = trimmed.match(/^(#{1,6})\s+(.+)$/);
//     if (markdown) return { level: markdown[1].length, title: markdown[2] };

//     if (trimmed.length < 4 || trimmed.length > 180 || /[.,;:]$/.test(trimmed)) {
//         return null;
//     }

//     // A dot after the section number is mandatory.
//     // This prevents TDR table rows such as "1 Train late..." from becoming headings.
//     const numbered = trimmed.match(/^(\d+(?:\.\d+)*)\.\s+[A-Z][^.]*$/);

//     if (numbered && splitWords(trimmed).length <= 30) {
//         return {
//             level: Math.min(numbered[1].split(".").length + 1, 6),
//             title: trimmed,
//         };
//     }

//     const letters = trimmed.replace(/[^A-Za-z]/g, "");
//     if (letters.length >= 4 && letters === letters.toUpperCase()) {
//         return { level: 1, title: trimmed };
//     }

//     return null;
// }

// function splitSections(content: string): { section: string; body: string }[] {
//     const sections: { section: string; body: string }[] = [];
//     const trail: { level: number; title: string }[] = [];
//     let body: string[] = [];

//     const flush = () => {
//         const text = body.join("\n").trim();

//         if (text) {
//             sections.push({
//                 section: trail.map((h) => h.title).join(" > ") || "General",
//                 body: text,
//             });
//         }

//         body = [];
//     };

//     const normalizedContent = normalizeHeadingLines(content);

//     for (const line of normalizedContent.split("\n")) {
//         const heading = parseHeading(line);

//         if (!heading) {
//             body.push(line);
//             continue;
//         }

//         flush();

//         while (trail.length && trail[trail.length - 1].level >= heading.level) {
//             trail.pop();
//         }

//         trail.push(heading);
//     }

//     flush();
//     return sections;
// }

// /**
//  * Splits into chunks of about `targetTokens`, never above `maxTokens` (heading included).
//  * Consecutive chunks of the same section share `overlapTokens` of text.
//  */
// export function chunkDocument(content: string, options: ChunkOptions = {}): Chunk[] {
//     const {
//         targetTokens = 400,
//         maxTokens = 500,
//         overlapTokens = 60,
//     } = options;

//     if (
//         targetTokens <= 0 ||
//         maxTokens < targetTokens ||
//         overlapTokens < 0 ||
//         overlapTokens >= targetTokens
//     ) {
//         throw new Error("Invalid chunking configuration");
//     }

//     const toWords = (tokens: number) => Math.floor(tokens / 1.3);
//     const chunks: Chunk[] = [];

//     for (const { section, body } of splitSections(content)) {
//         const header = `Section: ${section}\n\n`;
//         const headerWords = splitWords(header).length;

//         const target = Math.max(1, toWords(targetTokens) - headerWords);
//         const max = Math.max(target, toWords(maxTokens) - headerWords);
//         const overlap = Math.min(toWords(overlapTokens), target - 1);

//         const words = splitWords(body);

//         // Word positions where a paragraph ends: the preferred places to cut.
//         const breaks: number[] = [];
//         let position = 0;

//         for (const paragraph of body.split(/\n\s*\n/)) {
//             position += splitWords(paragraph).length;
//             breaks.push(position);
//         }

//         let start = 0;

//         while (start < words.length) {
//             let end = words.length;

//             if (end - start > max) {
//                 const fits = breaks.filter(
//                     (b) => b > start + overlap && b - start <= target
//                 );

//                 end = fits.length ? fits[fits.length - 1] : start + target;
//             }

//             const text = header + words.slice(start, end).join(" ");

//             chunks.push({
//                 chunk_index: chunks.length,
//                 section,
//                 text,
//                 token_count: countTokens(text),
//             });

//             if (end >= words.length) break;

//             start = Math.max(end - overlap, start + 1);
//         }
//     }

//     return chunks;
// }

// import type { Chunk } from "./types";

// export interface ChunkOptions {
//     targetTokens?: number;
//     maxTokens?: number;
//     overlapTokens?: number;
// }

// export function countTokens(text: string): number {
//     return Math.ceil(splitWords(text).length * 1.3);
// }

// function splitWords(text: string): string[] {
//     return text.split(/\s+/).filter(Boolean);
// }

// function parseHeading(
//     line: string
// ): { level: number; title: string } | null {
//     const trimmed = line.trim();

//     const markdown = trimmed.match(/^(#{1,6})\s+(.+)$/);
//     if (markdown) {
//         return { level: markdown[1].length, title: markdown[2] };
//     }

//     if (
//         trimmed.length < 4 ||
//         trimmed.length > 180 ||
//         /[.,;:]$/.test(trimmed)
//     ) {
//         return null;
//     }

//     // A section heading MUST have a period after its number.
//     // This prevents table rows such as "1 Train late..." becoming headings.
//     const numbered = trimmed.match(
//         /^(\d+(?:\.\d+)*)\.\s+([A-Z].*)$/
//     );

//     if (numbered && splitWords(trimmed).length <= 30) {
//         return {
//             level: Math.min(numbered[1].split(".").length + 1, 6),
//             title: trimmed,
//         };
//     }

//     const letters = trimmed.replace(/[^A-Za-z]/g, "");

//     if (letters.length >= 4 && letters === letters.toUpperCase()) {
//         return { level: 1, title: trimmed };
//     }

//     return null;
// }

// /**
//  * Reconstructs headings split across PDF lines.
//  */
// function normalizeHeadingLines(content: string): string {
//     const lines = content.replace(/\r\n?/g, "\n").split("\n");
//     const result: string[] = [];

//     for (let i = 0; i < lines.length; i++) {
//         let current = lines[i].trim();

//         const isNumberedHeading =
//             /^\d+(?:\.\d+)*\.\s+[A-Z]/.test(current);

//         if (isNumberedHeading) {
//             while (i + 1 < lines.length) {
//                 const next = lines[i + 1].trim();

//                 if (!next) break;
//                 if (/^\d+(?:\.\d+)*\.\s+/.test(next)) break;
//                 if (/^\d+\s+/.test(next)) break;
//                 if (/^[ivx]+\.\s+/i.test(next)) break;

//                 // Join lowercase wrapped heading continuation.
//                 if (!/^[a-z]/.test(next)) break;

//                 current += " " + next;
//                 i++;
//             }
//         }

//         result.push(current);
//     }

//     return result.join("\n");
// }

// /**
//  * Adds the table column context to every TDR record.
//  */
// function normalizeTdrTable(body: string): string {
//     const lines = body.split("\n");

//     const headerIndex = lines.findIndex(
//         (line) =>
//             /S\.\s*No\./i.test(line) &&
//             /TDR Filing Reasons/i.test(line)
//     );

//     if (headerIndex === -1) return body;

//     const header = lines[headerIndex].trim();
//     const beforeTable = lines.slice(0, headerIndex).join("\n").trim();

//     const rows: string[] = [];
//     let currentRow = "";

//     for (const rawLine of lines.slice(headerIndex + 1)) {
//         const line = rawLine.trim();

//         if (!line) continue;

//         // Table rows start with a number followed by whitespace,
//         // NOT a numbered section heading.
//         if (/^\d+\s+/.test(line)) {
//             if (currentRow) rows.push(currentRow);
//             currentRow = line;
//         } else if (currentRow) {
//             currentRow += " " + line;
//         }
//     }

//     if (currentRow) rows.push(currentRow);

//     const contextualRows = rows.map(
//         (row) => `Table columns: ${header}. TDR record: ${row}`
//     );

//     return [
//         beforeTable,
//         `TDR table: ${header}`,
//         ...contextualRows,
//     ]
//         .filter(Boolean)
//         .join("\n\n");
// }

// function splitSections(
//     content: string
// ): { section: string; body: string }[] {
//     const normalized = normalizeHeadingLines(content);

//     const sections: { section: string; body: string }[] = [];
//     const trail: { level: number; title: string }[] = [];

//     let body: string[] = [];

//     const flush = () => {
//         let text = body.join("\n").trim();

//         if (text) {
//             text = normalizeTdrTable(text);

//             sections.push({
//                 section:
//                     trail.map((heading) => heading.title).join(" > ") ||
//                     "General",
//                 body: text,
//             });
//         }

//         body = [];
//     };

//     for (const line of normalized.split("\n")) {
//         const heading = parseHeading(line);

//         if (!heading) {
//             body.push(line);
//             continue;
//         }

//         flush();

//         while (
//             trail.length &&
//             trail[trail.length - 1].level >= heading.level
//         ) {
//             trail.pop();
//         }

//         trail.push(heading);
//     }

//     flush();

//     return sections;
// }

// export function chunkDocument(
//     content: string,
//     options: ChunkOptions = {}
// ): Chunk[] {
//     const {
//         targetTokens = 400,
//         maxTokens = 500,
//         overlapTokens = 60,
//     } = options;

//     if (
//         targetTokens <= 0 ||
//         maxTokens < targetTokens ||
//         overlapTokens < 0 ||
//         overlapTokens >= targetTokens
//     ) {
//         throw new Error("Invalid chunking configuration");
//     }

//     const toWords = (tokens: number) => Math.floor(tokens / 1.3);
//     const chunks: Chunk[] = [];

//     for (const { section, body } of splitSections(content)) {
//         const header = `Section: ${section}\n\n`;
//         const headerWords = splitWords(header).length;

//         const target = Math.max(
//             1,
//             toWords(targetTokens) - headerWords
//         );

//         const max = Math.max(
//             target,
//             toWords(maxTokens) - headerWords
//         );

//         const overlap = Math.min(
//             toWords(overlapTokens),
//             target - 1
//         );

//         const words = splitWords(body);

//         // Prefer paragraph boundaries when splitting.
//         const breaks: number[] = [];
//         let position = 0;

//         for (const paragraph of body.split(/\n\s*\n/)) {
//             position += splitWords(paragraph).length;
//             breaks.push(position);
//         }

//         let start = 0;

//         while (start < words.length) {
//             let end = words.length;

//             if (end - start > max) {
//                 const fits = breaks.filter(
//                     (point) =>
//                         point > start + overlap &&
//                         point - start <= target
//                 );

//                 end = fits.length
//                     ? fits[fits.length - 1]
//                     : start + target;
//             }

//             const text =
//                 header + words.slice(start, end).join(" ");

//             chunks.push({
//                 chunk_index: chunks.length,
//                 section,
//                 text,
//                 token_count: countTokens(text),
//             });

//             if (end >= words.length) break;

//             start = Math.max(end - overlap, start + 1);
//         }
//     }

//     return chunks;
// }
