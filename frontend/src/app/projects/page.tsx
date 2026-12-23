import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ProjectsWorkspace from "./projects-workspace";

export default async function ProjectsPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <ProjectsWorkspace />;
}
