
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import { createStore } from "../src/server/rag/store";
import type { StoredDocument } from "../src/server/rag/types";

async function main() {
    const store = createStore();

    const testId = "qdrant-connection-test";
    const embedderId = "qdrant-test:768";

    const vector = Array.from(
        { length: 768 },
        (_, index) => index === 0 ? 1 : 0
    );

    const testDocument: StoredDocument = {
        id: testId,
        source_name: "Qdrant Connection Test",
        url: "https://example.com/qdrant-test",
        transport_mode: "train",
        effective_date: "2026-12-18",
        last_verified: new Date().toISOString(),
        hash: "qdrant-test-hash",
        embedder_id: embedderId,
        version: 1,
        chunks: [
            {
                chunk_index: 0,
                section: "Test Section",
                text: "This is a test document for Qdrant vector database connectivity.",
                token_count: 12,
                embedding: vector,
            },
        ],
    };

    try {
        console.log("\n1. Saving test document...");

        await store.saveDocument(testDocument);
        console.log("SUCCESS: Document saved.");

        console.log("\n2. Retrieving test document...");

        const retrieved = await store.getDocument(testId);

        if (!retrieved) {
            throw new Error("Document was not retrieved.");
        }

        console.log("SUCCESS: Document retrieved.");
        console.log("Document ID:", retrieved.id);
        console.log("Chunk count:", retrieved.chunks.length);
        console.log("Vector dimensions:", retrieved.chunks[0].embedding.length);

        console.log("\n3. Testing vector search...");

        const results = await store.search(
            vector,
            embedderId,
            "train",
            5
        );

        console.log("Search results:", results.length);

        if (results.length === 0) {
            throw new Error("Vector search returned no results.");
        }

        console.log("Matched document:", results[0].document.source_name);
        console.log("Similarity score:", results[0].score);

        console.log("\n4. Deleting test document...");

        await store.deleteDocument(testId);

        const deletedDocument = await store.getDocument(testId);

        if (deletedDocument) {
            throw new Error("Test document was not deleted.");
        }

        console.log("SUCCESS: Test document deleted.");

        console.log("\nALL QDRANT TESTS PASSED!");

    } catch (error) {
        console.error("\nQDRANT TEST FAILED:");
        console.error(error);
        process.exitCode = 1;
    } finally {
        try {
            await store.deleteDocument(testId);
        } catch (cleanupError) {
            console.error("Cleanup warning:", cleanupError);
        }
    }
}

main();
