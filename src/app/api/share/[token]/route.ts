import { NextResponse } from "next/server";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_req: Request, context: RouteContext) {
  const { token } = await context.params;

  // Track 3: look up read-only journey by share_token and verify it has not expired
  return NextResponse.json({
    share_token: token,
    read_only: true,
    is_simulated: true,
    message: "Family share scaffold — connect Track 3 database lookup.",
  });
}
