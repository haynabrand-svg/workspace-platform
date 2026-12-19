import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import SearchWorkspace from "./search-workspace";

export default async function SearchPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <SearchWorkspace />;
}
