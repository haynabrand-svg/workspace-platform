import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import JoinWorkspace from "./join-workspace";

type Props = { params: Promise<{ token: string }> };

export default async function JoinWorkspacePage({ params }: Props) {
  const { token } = await params;
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) {
    redirect(`/login?next=${encodeURIComponent(`/join/${token}`)}`);
  }
  return <JoinWorkspace token={token} />;
}
