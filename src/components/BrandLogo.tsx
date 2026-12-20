export function BrandLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="setuLogoGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#25AFA5" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="#0B192C" stroke="url(#setuLogoGrad)" strokeWidth="1.5" />
      {/* Minimal railway track rails */}
      <path d="M13 31L18.2 13" stroke="#DCEAF4" strokeWidth="2" strokeLinecap="round" />
      <path d="M27 31L21.8 13" stroke="#DCEAF4" strokeWidth="2" strokeLinecap="round" />
      {/* Sleepers */}
      <path d="M14.4 26.5H25.6" stroke="#25AFA5" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M16.2 21.5H23.8" stroke="#25AFA5" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      <path d="M17.8 16.8H22.2" stroke="#F3AD51" strokeWidth="1.5" strokeLinecap="round" />
      {/* Mist arcs */}
      <path
        d="M9 11.5C13 9.2 17.5 13 22 10.5C25.5 8.5 29 9.5 31.5 11"
        stroke="#DCEAF4"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.8"
      />
      <circle cx="20" cy="11.2" r="1.8" fill="#F3AD51" />
    </svg>
  );
}
