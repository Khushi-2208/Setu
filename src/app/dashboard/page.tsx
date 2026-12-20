import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CommandCenterDashboard } from "@/components/dashboard/CommandCenterDashboard";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/server/aws/cognito";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);

  // Strict auth guard: dashboard MUST NOT open without signing in
  if (!user) {
    redirect("/login");
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07111F] text-sm text-[#DCEAF4]">
          Loading Setu Command Centre...
        </div>
      }
    >
      <CommandCenterDashboard user={user} />
    </Suspense>
  );
}
