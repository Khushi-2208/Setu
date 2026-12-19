import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LandingClient } from "@/components/landing/LandingClient";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/server/aws/cognito";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);

  if (user) {
    redirect("/dashboard");
  }

  return <LandingClient />;
}
