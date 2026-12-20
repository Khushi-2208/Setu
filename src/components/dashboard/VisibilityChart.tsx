"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { motion } from "framer-motion";
import { useTheme } from "@/components/ThemeProvider";

export interface VisibilityPoint {
  time: string;
  visibility: number;
  fogScore?: number;
}

export function FogRiskGauge({
  score = 0.78,
  classification = "High Risk",
  size = 164,
}: {
  score?: number;
  classification?: string;
  size?: number;
}) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const clamped = Math.max(0, Math.min(1, score));
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const color = clamped >= 0.7 ? (isLight ? "#b45309" : "#F3AD51") : clamped >= 0.45 ? (isLight ? "#0369a1" : "#38BDF8") : (isLight ? "#0f766e" : "#25AFA5");

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isLight ? "rgba(15,23,42,0.1)" : "rgba(220,234,244,0.12)"}
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold tracking-tight text-white">
          {clamped.toFixed(2)}
        </span>
        <span className="mt-0.5 text-xs font-bold" style={{ color }}>
          {classification}
        </span>
      </div>
    </div>
  );
}

export function VisibilityChart({ data }: { data: VisibilityPoint[] }) {
  const { theme } = useTheme();
  const isLight = theme === "light";

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="visGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={isLight ? "#0f766e" : "#25AFA5"} stopOpacity={0.35} />
              <stop offset="95%" stopColor={isLight ? "#0f766e" : "#25AFA5"} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#e2e8f0" : "rgba(220,234,244,0.08)"} />
          <XAxis dataKey="time" stroke={isLight ? "#475569" : "rgba(220,234,244,0.5)"} fontSize={11} />
          <YAxis stroke={isLight ? "#475569" : "rgba(220,234,244,0.5)"} fontSize={11} unit="m" />
          <Tooltip
            contentStyle={{
              backgroundColor: isLight ? "#ffffff" : "#181b21",
              borderColor: isLight ? "#cbd5e1" : "rgba(255,255,255,0.16)",
              borderRadius: "12px",
              color: isLight ? "#111827" : "#F7FAFC",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="visibility"
            name="Visibility (m)"
            stroke={isLight ? "#0f766e" : "#25AFA5"}
            strokeWidth={2.5}
            fill="url(#visGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
