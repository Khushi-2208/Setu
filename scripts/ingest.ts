import fs from "node:fs";
import path from "node:path";
import { ingestRuleDocuments } from "../src/server/rag/ingest";
import { searchRules } from "../src/server/rag/search";
import type { TransportMode } from "../src/types/setu";

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const SAMPLE_RULE_QUERIES: Array<{ query: string; mode: TransportMode }> = [
  { query: "train more than 3 hours late not travelling TDR refund deadline", mode: "train" },
  { query: "confirmed train ticket cancellation 72 hours 24 hours 8 hours refund", mode: "train" },
  { query: "Vande Bharat Sleeper cancellation charges less than 8 hours", mode: "train" },
  { query: "RAC or waitlisted e-ticket cancellation refund rules IRCTC", mode: "train" },
  { query: "train cancelled by railway automatic refund e-ticket", mode: "train" },
  { query: "domestic flight delayed more than 6 hours alternate flight or full refund", mode: "flight" },
  { query: "DGCA airline ticket refund timeline credit card cash booking 2026", mode: "flight" },
  { query: "denied boarding compensation DGCA CAR Series M Part IV", mode: "flight" },
  { query: "flight cancelled due to fog weather airline obligation meals hotel", mode: "flight" },
  { query: "bus ticket cancellation charges state RTC refund policy", mode: "bus" },
];

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));
  loadEnvFile(path.join(process.cwd(), ".env"));

  const args = new Set(process.argv.slice(2));
  const force = args.has("--force");
  const testOnly = args.has("--test-only");
  const runTests = args.has("--test") || testOnly;

  if (!testOnly) {
    console.log(`Starting Setu RAG rule ingestion (force=${force})...`);
    const summary = await ingestRuleDocuments({ force });
    console.log("Ingestion summary:", JSON.stringify(summary, null, 2));
  }

  if (runTests) {
    console.log("\nRunning 10 sample rule retrieval checks against Qdrant...");
    for (let i = 0; i < SAMPLE_RULE_QUERIES.length; i++) {
      const { query, mode } = SAMPLE_RULE_QUERIES[i];
      const res = await searchRules(query, mode, 3);
      const top = res.citations[0];
      console.log(
        `[${i + 1}/10] (${mode}) "${query}" -> ${res.citations.length} hits` +
          (top ? ` | top: ${top.source_name} (verified: ${top.last_verified})` : " | NO HIT")
      );
    }
  }
}

main().catch((err) => {
  console.error("Ingest failed:", err);
  process.exit(1);
});
