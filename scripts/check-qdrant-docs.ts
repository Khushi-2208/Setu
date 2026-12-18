import { loadEnvConfig } from "@next/env";
import { createStore } from "../src/server/rag/store";

loadEnvConfig(process.cwd());

async function main() {
    const store = createStore();
    const documents = await store.listDocuments();

    console.log("\nQDRANT DOCUMENT VERIFICATION");
    console.log("Total documents:", documents.length);

    for (const doc of documents) {
        console.log("\n-----------------------------");
        console.log("ID:", doc.id);
        console.log("Name:", doc.source_name);
        console.log("Mode:", doc.transport_mode);
        console.log("Chunks:", doc.chunks.length);
        console.log("Embedder:", doc.embedder_id);
    }

    console.log("\nTotal chunks:", documents.reduce(
        (total, doc) => total + doc.chunks.length, 0
    ));
}

main().catch(console.error);