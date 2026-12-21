import { cookies } from "next/headers";
import WorkspaceShell from "./workspace-shell";

export default async function LegalShell({ title, children }: { title: string; children: React.ReactNode }) {
  const cookieStore = await cookies();
  const authenticated = Boolean(cookieStore.get("workspace_access") || cookieStore.get("workspace_refresh"));
  if (!authenticated) return children;
  return <WorkspaceShell activeSection="profile" pageTitle={title}>{children}</WorkspaceShell>;
}
