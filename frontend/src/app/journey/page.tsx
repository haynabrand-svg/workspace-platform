import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import StudentJourney from "./student-journey";

export default async function JourneyPage() {
  const jar = await cookies();
  if (!jar.get("workspace_access") && !jar.get("workspace_refresh")) redirect("/login");
  return <StudentJourney />;
}
