
import * as mammoth from "mammoth";

/** Extracts text from DOCX paragraphs and tables. */
export async function extractDocx(data: Uint8Array): Promise<string> {
    const result = await mammoth.extractRawText({
        buffer: Buffer.from(data),
    });

    return result.value;
}
