import { NextResponse } from "next/server";
import { z } from "zod";
import {
  confirmSignUpUser,
  loginUser,
  resendConfirmationCode,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/server/aws/cognito";

const confirmSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  code: z.string().trim().min(4, "Enter the verification code sent to your email").max(12),
  password: z.string().min(6).optional(),
});

const resendSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification input" },
      { status: 400 }
    );
  }

  try {
    const confirmed = await confirmSignUpUser({
      email: parsed.data.email,
      code: parsed.data.code,
    });

    const response = NextResponse.json({
      ok: true,
      message: confirmed.message,
    });

    // If password was retained in client state right after signup, auto sign-in via Cognito
    if (parsed.data.password) {
      try {
        const login = await loginUser({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        const token = signSessionToken(login.user);
        response.cookies.set(SESSION_COOKIE_NAME, token, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 7 * 24 * 3600,
        });
        return NextResponse.json({
          ok: true,
          autoLoggedIn: true,
          user: login.user,
          message: "Email verified and signed in with AWS Cognito!",
        }, { headers: response.headers });
      } catch {
        // Still confirmed; user can sign in on the login screen
      }
    }

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 400 }
    );
  }
}

export async function PUT(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = resendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Valid email is required" },
      { status: 400 }
    );
  }

  try {
    const res = await resendConfirmationCode(parsed.data.email);
    return NextResponse.json({ ok: true, message: res.message });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to resend code" },
      { status: 400 }
    );
  }
}
