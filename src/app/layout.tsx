import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { EmergencyBanner } from "@/components/EmergencyBanner";
import { Navbar } from "@/components/Navbar";
import { MotionProvider } from "@/components/journey/SoftMotion";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Setu — India Winter Fog Travel Portal",
  description:
    "Institutional travel assistance portal for winter fog disruptions across India: live fog risk outlook, journey delay guidance, official IRCTC & DGCA refund deadlines, fog-safe routes, and station essentials.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-paper font-sans text-[#152432] antialiased">
        <MotionProvider>
          <EmergencyBanner />
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
          <footer className="mt-12 border-t border-slate-300/70 bg-white">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p>
                <span className="font-semibold text-navy">Setu</span> — Travel Information &amp; Fog Disruption Portal
              </p>
              <p>
                Always confirm refunds and live departures on official IRCTC, NTES, or airline portals.
              </p>
            </div>
          </footer>
        </MotionProvider>
      </body>
    </html>
  );
}
