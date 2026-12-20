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
  const clamped = Math.max(0, Math.min(1, score));
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const color = clamped >= 0.7 ? "#F3AD51" : clamped >= 0.45 ? "#38BDF8" : "#25AFA5";

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(220,234,244,0.12)"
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
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="visGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#25AFA5" stopOpacity={0.5} />
              <stop offset="95%" stopColor="#25AFA5" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(220,234,244,0.08)" />
          <XAxis dataKey="time" stroke="rgba(220,234,244,0.5)" fontSize={11} />
          <YAxis stroke="rgba(220,234,244,0.5)" fontSize={11} unit="m" />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0E1C2F",
              borderColor: "rgba(220,234,244,0.2)",
              borderRadius: "12px",
              color: "#F7FAFC",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="visibility"
            name="Visibility (m)"
            stroke="#25AFA5"
            strokeWidth={2.5}
            fill="url(#visGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
