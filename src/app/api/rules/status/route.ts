// import { NextResponse } from "next/server";
// import sources from "@/server/rag/sources.json";

// export async function GET() {
//   return NextResponse.json({
//     last_verified: "Not yet ingested",
//     documents: sources,
//   });
// }
import { NextResponse } from "next/server";
import { getRulesStatus } from "@/server/rag/search";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getRulesStatus());
}
