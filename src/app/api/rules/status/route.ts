import { NextResponse } from "next/server";
import sources from "@/server/rag/sources.json";

export async function GET() {
  return NextResponse.json({
    last_verified: "Not yet ingested",
    documents: sources,
  });
}
