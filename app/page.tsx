import { Landing } from "../components/landing";
import { waitlistReady } from "../lib/waitlist-config";

export const dynamic = "force-dynamic";
export default function Home() {
  return <Landing registrationsOpen={waitlistReady()} />;
}
