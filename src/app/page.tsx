import { cookies } from "next/headers";
import { FogLandingPage } from "@/components/landing/FogLandingPage";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/server/aws/cognito";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);

  return <FogLandingPage isAuthenticated={Boolean(user)} />;
}
