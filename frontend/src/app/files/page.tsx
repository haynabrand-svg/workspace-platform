import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import FilesWorkspace from "./files-workspace";

export default async function FilesPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <FilesWorkspace />;
}
