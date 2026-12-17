import type { Metadata } from "next";
import "./globals.css";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Setu — Fog Journey Copilot",
  description:
    "Full-stack Next.js AI copilot for winter fog disruptions across North India: live fog risk, journey status, refund deadlines with citations, alternatives, and nearby essentials.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <EmergencyBanner />
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
