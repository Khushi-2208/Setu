
import { loadEnvConfig } from "@next/env";
import { searchRules } from "../src/server/rag/search";
import type { TransportMode } from "../src/types/setu";

loadEnvConfig(process.cwd());

const testCases: {
    question: string;
    mode: TransportMode;
}[] = [
    {
        question: "What happens if I cancel a confirmed train ticket 10 hours before departure?",
        mode: "train",
    },
    {
        question: "When can I file a TDR for a delayed train?",
        mode: "train",
    },
    {
        question: "What happens if an airline denies boarding to a passenger?",
        mode: "flight",
    },
    {
        question: "What is the refund policy if an airline cancels my flight?",
        mode: "flight",
    },
];

async function main() {
    for (const test of testCases) {
        console.log("\n========================================");
        console.log("QUESTION:", test.question);
        console.log("MODE:", test.mode);
        console.log("========================================");

        try {
            const result = await searchRules(test.question, test.mode);

            console.log("\nLAST VERIFIED:", result.last_verified);
            console.log("MATCHING CHUNKS:", result.citations.length);

            result.citations.forEach((citation, index) => {
                console.log(`\n--- RESULT ${index + 1} ---`);
                console.log("SOURCE:", citation.source_name);
                console.log("EFFECTIVE DATE:", citation.effective_date);
                console.log("LAST VERIFIED:", citation.last_verified);
                console.log("URL:", citation.url);
                console.log("SNIPPET:", citation.snippet);
            });
        } catch (error) {
            console.error("SEARCH FAILED:", error);
        }
    }
}

main().catch(console.error);
