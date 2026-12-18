
import { loadEnvConfig } from "@next/env";
import { QdrantClient } from "@qdrant/js-client-rest";

loadEnvConfig(process.cwd());

async function main() {
    const url = process.env.QDRANT_URL;
    const apiKey = process.env.QDRANT_API_KEY;

    if (!url || !apiKey) {
        throw new Error("QDRANT_URL or QDRANT_API_KEY is missing");
    }

    const client = new QdrantClient({
        url,
        apiKey,
    });

    const collection = process.env.QDRANT_COLLECTION || "setu_rules";

    const indexes = [
        "document_id",
        "embedder_id",
        "transport_mode",
    ];

    console.log("Creating Qdrant payload indexes...");

    for (const field of indexes) {
        await client.createPayloadIndex(collection, {
            field_name: field,
            field_schema: "keyword",
            wait: true,
        });

        console.log(`SUCCESS: ${field} index created`);
    }

    const info = await client.getCollection(collection);

    console.log("\nPayload index setup completed.");
    console.log("Collection:", collection);
    console.log("Payload schema:", info.payload_schema);
}

main().catch((error) => {
    console.error("QDRANT INDEX SETUP FAILED:");
    console.error(error);
    process.exitCode = 1;
});
