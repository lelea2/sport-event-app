import { getRoundRobinPageData } from "@/lib/db";
import RoundRobinPage from "./round-robin-page";

export const runtime = "nodejs";

export default function Page() {
  const roundRobinData = getRoundRobinPageData();

  return <RoundRobinPage {...roundRobinData} />;
}
