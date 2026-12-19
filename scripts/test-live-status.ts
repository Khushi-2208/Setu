import { liveData } from "../src/server/live-data";

async function main() {
  const train = await liveData.getJourneyStatus({
    mode: "train",
    number: "00000",
    date: "2026-12-18",
  });
  console.log("TRAIN:", JSON.stringify(train, null, 2));

  const flight = await liveData.getJourneyStatus({
    mode: "flight",
    number: "6E2045",
    date: "2026-12-18",
  });
  console.log("FLIGHT:", JSON.stringify(flight, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});