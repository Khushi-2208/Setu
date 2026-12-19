import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/db/client";

export async function GET() {
  const database = await checkDatabaseHealth();
  const status = database.connected ? "ok" : "degraded";

  return NextResponse.json(
    {
      status,
      service: "setu-nextjs-fullstack",
      database,
      timestamp: new Date().toISOString(),
    },
    { status: database.connected ? 200 : 503 }
  );
}
