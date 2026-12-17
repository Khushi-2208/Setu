"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";

export function SoftMotionStyles() {
  return (
    <style>{`
      @keyframes setuFadeUp {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes setuPopIn {
        from {
          opacity: 0;
          transform: translateY(6px) scale(0.985);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      @keyframes setuMistDrift {
        0%, 100% {
          transform: translate(0px, 0px) scale(1);
        }
        50% {
          transform: translate(10px, -6px) scale(1.04);
        }
      }

      .setu-fade-up {
        animation: setuFadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      .setu-pop-in {
        animation: setuPopIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
      }

      .setu-mist-drift {
        animation: setuMistDrift 11s ease-in-out infinite;
      }

      @media (prefers-reduced-motion: reduce) {
        .setu-fade-up,
        .setu-pop-in,
        .setu-mist-drift {
          animation: none !important;
        }
      }
    `}</style>
  );
}

interface SafeIllustrationProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  fallbackIcon?: ReactNode;
}

export function SafeIllustration({
  src,
  alt,
  width,
  height,
  sizes = "(max-width: 768px) 100vw, 480px",
  priority = false,
  className = "",
  fallbackIcon,
}: SafeIllustrationProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-indigo-50/70 p-4 text-center text-sky-800/80 ${className}`}
      >
        {fallbackIcon}
        <span className="max-w-[220px] text-xs font-medium leading-snug text-slate-600">{alt}</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
