import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import BoxesWorkspace from "./boxes-workspace";

export default async function BoxesPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <BoxesWorkspace />;
}
