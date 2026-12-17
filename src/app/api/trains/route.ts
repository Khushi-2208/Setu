import { NextResponse } from "next/server";
import { z } from "zod";
import { searchTrains } from "@/server/tools/trains";

const trainQuerySchema = z.object({
  from: z
    .string()
    .trim()
    .min(2, "Origin station code is required")
    .max(10)
    .regex(/^[A-Za-z0-9]+$/, "Origin must be an alphanumeric station code")
    .transform((v) => v.toUpperCase()),
  to: z
    .string()
    .trim()
    .min(2, "Destination station code is required")
    .max(10)
    .regex(/^[A-Za-z0-9]+$/, "Destination must be an alphanumeric station code")
    .transform((v) => v.toUpperCase()),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
    .refine((val) => {
      const [y, m, d] = val.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return (
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === d
      );
    }, "Date must be a valid calendar date"),
  cls: z
    .string()
    .trim()
    .optional()
    .default("3A")
    .transform((v) => (v || "3A").toUpperCase())
    .refine(
      (v) => ["1A", "2A", "3A", "3E", "SL", "CC", "EC", "2S", "ALL"].includes(v),
      "Unsupported train class"
    ),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = trainQuerySchema.safeParse({
      from: searchParams.get("from") ?? "",
      to: searchParams.get("to") ?? "",
      date: searchParams.get("date") ?? "",
      cls: searchParams.get("cls") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid train search parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { from, to, date, cls } = parsed.data;
    if (from === to) {
      return NextResponse.json(
        { error: "Origin and destination station codes must be different" },
        { status: 400 }
      );
    }

    const result = await searchTrains(from, to, date, cls);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Trains API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to fetch train availability",
      },
      { status: 500 }
    );
  }
}
