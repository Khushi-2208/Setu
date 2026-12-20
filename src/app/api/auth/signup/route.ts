import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE_NAME, signSessionToken, signUpUser } from "@/server/aws/cognito";

const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid signup details" },
      { status: 400 }
    );
  }

  try {
    const result = await signUpUser(parsed.data);
    const response = NextResponse.json({
      ok: true,
      user: result.user,
      requiresConfirmation: result.requiresConfirmation ?? false,
      message: result.message,
    });

    if (!result.requiresConfirmation) {
      const token = signSessionToken(result.user);
      const isHttps =
        req.headers.get("x-forwarded-proto") === "https" ||
        req.url.startsWith("https://");
      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 7 * 24 * 3600,
      });
    }

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Signup failed" },
      { status: 400 }
    );
  }
}
