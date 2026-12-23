import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import StudentStudio from "./student-studio";

export default async function StudioPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <StudentStudio />;
}
