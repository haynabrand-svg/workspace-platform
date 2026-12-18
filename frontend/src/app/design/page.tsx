import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DesignStudio from "./design-studio";

export default async function DesignPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <DesignStudio />;
}
