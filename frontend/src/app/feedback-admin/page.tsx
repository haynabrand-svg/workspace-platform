import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import FeedbackAdminWorkspace from "./feedback-admin-workspace";

export default async function FeedbackAdminPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <FeedbackAdminWorkspace />;
}
