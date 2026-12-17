import Link from "next/link";
import { CloudFog } from "lucide-react";

const navLinks = [
  { href: "/", label: "Copilot" },
  { href: "/alternatives", label: "Trains & Flights" },
  { href: "/routes", label: "Fog-Safe Routes" },
  { href: "/nearby", label: "Nearby & Restrooms" },
];

export function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <CloudFog className="h-6 w-6 text-sky-600" />
          <span>Setu</span>
          <span className="rounded bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
            Fog Journey Copilot
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-600">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-2 py-1 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
