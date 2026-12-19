import { NextResponse } from "next/server";
import { getAwsStatus } from "@/server/aws/config";

export async function GET() {
  return NextResponse.json({
    aws: getAwsStatus(),
    qdrantConfigured: Boolean(process.env.QDRANT_URL?.trim()),
    geminiConfigured: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()),
    trainProvider: process.env.TRAIN_PROVIDER ?? "mock",
    flightProvider: process.env.FLIGHT_PROVIDER ?? "mock",
  });
}
