
import { QdrantClient } from "@qdrant/js-client-rest";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function setupQdrant() {
    const url = process.env.QDRANT_URL;
    const apiKey = process.env.QDRANT_API_KEY;

    if (!url || !apiKey) {
        throw new Error("QDRANT_URL or QDRANT_API_KEY is missing");
    }

    const client = new QdrantClient({
        url,
        apiKey,
    });

    // Test connection
    const collections = await client.getCollections();

    console.log("Qdrant connected successfully!");
    console.log("Existing collections:", collections.collections);

    const collectionName = "setu_rules";

    const exists = collections.collections.some(
        (collection) => collection.name === collectionName
    );

    if (!exists) {
        await client.createCollection(collectionName, {
            vectors: {
                size: 768,
                distance: "Cosine",
            },
        });

        console.log("Collection created:", collectionName);
    } else {
        console.log("Collection already exists:", collectionName);
    }
}

setupQdrant().catch((error) => {
    console.error("Qdrant setup failed:", error);
    process.exit(1);
});
