import { NextResponse } from "next/server";
import { planFogSafeRoutes } from "@/server/tools/routes";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "New Delhi";
  const to = searchParams.get("to") || "Agra";

  const routes = await planFogSafeRoutes(from, to);
  return NextResponse.json({ routes });
}
