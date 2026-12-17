import { NextResponse } from "next/server";
import { z } from "zod";
import { searchFlights } from "@/server/tools/flights";

const flightQuerySchema = z.object({
  from: z
    .string()
    .trim()
    .min(3, "Origin IATA airport code is required")
    .max(4)
    .regex(/^[A-Za-z0-9]+$/, "Origin must be an alphanumeric airport code")
    .transform((v) => v.toUpperCase()),
  to: z
    .string()
    .trim()
    .min(3, "Destination IATA airport code is required")
    .max(4)
    .regex(/^[A-Za-z0-9]+$/, "Destination must be an alphanumeric airport code")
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
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = flightQuerySchema.safeParse({
      from: searchParams.get("from") ?? "",
      to: searchParams.get("to") ?? "",
      date: searchParams.get("date") ?? "",
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid flight search parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { from, to, date } = parsed.data;
    if (from === to) {
      return NextResponse.json(
        { error: "Origin and destination airport codes must be different" },
        { status: 400 }
      );
    }

    const result = await searchFlights(from, to, date);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Flights API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to fetch flight availability",
      },
      { status: 500 }
    );
  }
}


//receives IATA airport codes,not city airport codes