export async function extractText(data: Uint8Array): Promise<string> {
    return new TextDecoder("utf-8").decode(data);
}
