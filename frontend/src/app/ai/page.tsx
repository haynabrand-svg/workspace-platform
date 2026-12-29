import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AiProviderCenter from "./provider-center";

export default async function AiPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <AiProviderCenter />;
}
