import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import WorkspacesWorkspace from "./workspaces-workspace";

export default async function WorkspacesPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <WorkspacesWorkspace />;
}
