
import type { SourceDefinition } from "../types";

export type Extractor = (data: Uint8Array) => Promise<string>;

/** Add a format (OCR, etc.) by adding one file here. Imports are lazy to keep API routes light. */
export async function getExtractor(format: SourceDefinition["format"]): Promise<Extractor> {
    switch (format) {
        case "pdf":
            return (await import("./pdf")).extractPdf;
        case "docx":
            return (await import("./docx")).extractDocx;
        case "html":
            return (await import("./html")).extractHtml;
        case "text":
            return (await import("./text")).extractText;
        default:
            throw new Error(`Unsupported source format: ${format}`);
    }
}
