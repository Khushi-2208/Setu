"use client";

import { usePathname } from "next/navigation";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { Navbar } from "@/components/Navbar";

/**
 * Full-bleed routes (`/`, `/dashboard`) render their own bespoke dark command-center
 * or transparent-to-solid sticky navbar. Secondary routes keep the shared top chrome.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullBleed =
    pathname === "/" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup");

  if (isFullBleed) {
    return <>{children}</>;
  }

  return (
    <>
      <EmergencyBanner />
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
