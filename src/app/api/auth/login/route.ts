import { NextResponse } from "next/server";
import { z } from "zod";
import { loginUser, SESSION_COOKIE_NAME, signSessionToken } from "@/server/aws/cognito";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid login credentials" },
      { status: 400 }
    );
  }

  try {
    const result = await loginUser(parsed.data);
    const token = signSessionToken(result.user);
    const response = NextResponse.json({
      ok: true,
      user: result.user,
      message: result.message,
    });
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
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 401 }
    );
  }
}
