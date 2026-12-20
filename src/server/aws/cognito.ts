import crypto from "node:crypto";
import { getAwsRegion } from "./config";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: "aws-cognito" | "local-demo";
}

const SESSION_COOKIE_NAME = "setu_session";
const DEMO_USERS = new Map<
  string,
  { id: string; email: string; name: string; passwordHash: string }
>();

export { SESSION_COOKIE_NAME };

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`setu:${password}`).digest("hex");
}

function getSessionSecret(): string {
  return process.env.AUTH_SESSION_SECRET?.trim() || process.env.CRON_SECRET?.trim() || "setu-dev-session-secret";
}

export function signSessionToken(user: AuthUser): string {
  const payload = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + 7 * 24 * 3600_000 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AuthUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as AuthUser & {
      exp?: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return { id: parsed.id, email: parsed.email, name: parsed.name, provider: parsed.provider };
  } catch {
    return null;
  }
}

function cognitoEndpoint(): string {
  return `https://cognito-idp.${getAwsRegion()}.amazonaws.com/`;
}

function computeSecretHash(username: string, clientId: string, clientSecret?: string): string | undefined {
  if (!clientSecret) return undefined;
  return crypto
    .createHmac("sha256", clientSecret)
    .update(username + clientId)
    .digest("base64");
}

export async function signUpUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser; requiresConfirmation?: boolean; message: string }> {
  const clientId = process.env.AWS_COGNITO_CLIENT_ID?.trim();
  const userPoolId = process.env.AWS_COGNITO_USER_POOL_ID?.trim();
  const clientSecret = process.env.AWS_COGNITO_CLIENT_SECRET?.trim();
  const email = params.email.trim().toLowerCase();

  if (clientId && userPoolId) {
    const secretHash = computeSecretHash(email, clientId, clientSecret);
    const body: Record<string, unknown> = {
      ClientId: clientId,
      Username: email,
      Password: params.password,
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "name", Value: params.name.trim() },
      ],
    };
    if (secretHash) body.SecretHash = secretHash;

    const res = await fetch(cognitoEndpoint(), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": "AWSCognitoIdentityProviderService.SignUp",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });

    const data = (await res.json()) as {
      UserSub?: string;
      UserConfirmed?: boolean;
      message?: string;
      __type?: string;
    };

    if (!res.ok) {
      throw new Error(data.message || data.__type || `AWS Cognito SignUp failed (${res.status})`);
    }

    return {
      user: {
        id: data.UserSub || crypto.randomUUID(),
        email,
        name: params.name.trim(),
        provider: "aws-cognito",
      },
      requiresConfirmation: !data.UserConfirmed,
      message: data.UserConfirmed
        ? "Account created with AWS Cognito."
        : "Account created! Please verify the confirmation code sent to your email.",
    };
  }

  // Local demo fallback when AWS Cognito env vars are not configured yet
  if (DEMO_USERS.has(email)) {
    throw new Error("An account with this email already exists.");
  }

  const record = {
    id: `local-${crypto.randomUUID().slice(0, 8)}`,
    email,
    name: params.name.trim(),
    passwordHash: hashPassword(params.password),
  };
  DEMO_USERS.set(email, record);

  return {
    user: {
      id: record.id,
      email: record.email,
      name: record.name,
      provider: "local-demo",
    },
    message: "Signed up in local demo mode (configure AWS Cognito env vars for production auth).",
  };
}

export async function confirmSignUpUser(params: {
  email: string;
  code: string;
}): Promise<{ message: string }> {
  const clientId = process.env.AWS_COGNITO_CLIENT_ID?.trim();
  const userPoolId = process.env.AWS_COGNITO_USER_POOL_ID?.trim();
  const clientSecret = process.env.AWS_COGNITO_CLIENT_SECRET?.trim();
  const email = params.email.trim().toLowerCase();

  if (!clientId || !userPoolId) {
    return { message: "Confirmed in local demo mode." };
  }

  const secretHash = computeSecretHash(email, clientId, clientSecret);
  const body: Record<string, unknown> = {
    ClientId: clientId,
    Username: email,
    ConfirmationCode: params.code.trim(),
  };
  if (secretHash) body.SecretHash = secretHash;

  const res = await fetch(cognitoEndpoint(), {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": "AWSCognitoIdentityProviderService.ConfirmSignUp",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as { message?: string; __type?: string };
  if (!res.ok) {
    throw new Error(data.message || data.__type || "Invalid or expired verification code.");
  }

  return { message: "Email verified with AWS Cognito! Signing you in..." };
}

export async function resendConfirmationCode(emailInput: string): Promise<{ message: string }> {
  const clientId = process.env.AWS_COGNITO_CLIENT_ID?.trim();
  const userPoolId = process.env.AWS_COGNITO_USER_POOL_ID?.trim();
  const clientSecret = process.env.AWS_COGNITO_CLIENT_SECRET?.trim();
  const email = emailInput.trim().toLowerCase();

  if (!clientId || !userPoolId) {
    return { message: "No code needed in local demo mode." };
  }

  const secretHash = computeSecretHash(email, clientId, clientSecret);
  const body: Record<string, unknown> = {
    ClientId: clientId,
    Username: email,
  };
  if (secretHash) body.SecretHash = secretHash;

  const res = await fetch(cognitoEndpoint(), {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": "AWSCognitoIdentityProviderService.ResendConfirmationCode",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  const data = (await res.json().catch(() => ({}))) as { message?: string; __type?: string };
  if (!res.ok) {
    throw new Error(data.message || data.__type || "Could not resend confirmation code.");
  }

  return { message: "A new verification code has been sent to your email." };
}

export async function loginUser(params: {
  email: string;
  password: string;
}): Promise<{ user: AuthUser; message: string }> {
  const clientId = process.env.AWS_COGNITO_CLIENT_ID?.trim();
  const userPoolId = process.env.AWS_COGNITO_USER_POOL_ID?.trim();
  const clientSecret = process.env.AWS_COGNITO_CLIENT_SECRET?.trim();
  const email = params.email.trim().toLowerCase();

  if (clientId && userPoolId) {
    const authParams: Record<string, string> = {
      USERNAME: email,
      PASSWORD: params.password,
    };
    const secretHash = computeSecretHash(email, clientId, clientSecret);
    if (secretHash) authParams.SECRET_HASH = secretHash;

    const res = await fetch(cognitoEndpoint(), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": "AWSCognitoIdentityProviderService.InitiateAuth",
      },
      body: JSON.stringify({
        AuthFlow: "USER_PASSWORD_AUTH",
        ClientId: clientId,
        AuthParameters: authParams,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = (await res.json()) as {
      AuthenticationResult?: { IdToken?: string; AccessToken?: string };
      message?: string;
      __type?: string;
    };

    if (!res.ok || !data.AuthenticationResult?.IdToken) {
      if (
        data.message &&
        /USER_PASSWORD_AUTH flow not enabled/i.test(data.message)
      ) {
        throw new Error(
          "AWS Cognito configuration needed: open AWS Console -> Cognito -> User Pool -> App Integration -> your App Client -> Edit Authentication flows, and enable ALLOW_USER_PASSWORD_AUTH."
        );
      }
      throw new Error(data.message || data.__type || "Invalid email or password.");
    }

    // Decode verified IdToken claims returned over TLS directly by Cognito
    let name = email.split("@")[0];
    let sub = email;
    try {
      const claimPart = data.AuthenticationResult.IdToken.split(".")[1];
      const claims = JSON.parse(Buffer.from(claimPart, "base64url").toString("utf-8")) as {
        sub?: string;
        name?: string;
      };
      if (claims.sub) sub = claims.sub;
      if (claims.name) name = claims.name;
    } catch {
      // Keep fallback name/sub
    }

    return {
      user: { id: sub, email, name, provider: "aws-cognito" },
      message: "Signed in with AWS Cognito.",
    };
  }

  // Local demo fallback when AWS Cognito env vars are not configured yet
  const existing = DEMO_USERS.get(email);
  if (existing) {
    if (existing.passwordHash !== hashPassword(params.password)) {
      throw new Error("Invalid email or password.");
    }
    return {
      user: { id: existing.id, email: existing.email, name: existing.name, provider: "local-demo" },
      message: "Signed in (local demo mode).",
    };
  }

  // Allow seamless demo sign-in for quick evaluation if user hasn't signed up yet
  const demoUser: AuthUser = {
    id: `local-${crypto.createHash("sha256").update(email).digest("hex").slice(0, 8)}`,
    email,
    name: email.split("@")[0],
    provider: "local-demo",
  };
  return {
    user: demoUser,
    message: "Signed in in local demo mode (set AWS_COGNITO_* env vars to enable live Cognito).",
  };
}
