import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import StudentJourney from "./student-journey";

export default async function JourneyPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const jar = await cookies();
  if (!jar.get("workspace_access") && !jar.get("workspace_refresh")) redirect("/login");
  const params = await searchParams;
  const initialTab = ["dashboard", "profile", "matches", "saved", "applications", "documents"].includes(params.tab || "") ? params.tab! : "dashboard";
  return <StudentJourney initialTab={initialTab} />;
}
