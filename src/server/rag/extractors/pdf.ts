import { extractText, getDocumentProxy } from "unpdf";

/** Text-layer PDFs only. Scanned PDFs come out empty and need OCR. */
export async function extractPdf(data: Uint8Array): Promise<string> {
    // Copy: the PDF library may detach the buffer it is given.
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const { text } = await extractText(pdf, { mergePages: false });
    return (Array.isArray(text) ? text : [text]).join("\n\n");
}
