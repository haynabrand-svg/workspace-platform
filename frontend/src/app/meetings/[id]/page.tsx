import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MeetingCall from "./meeting-call";

type PageProps = { params: Promise<{ id: string }> };

export default async function MeetingCallPage({ params }: PageProps) {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  const { id } = await params;
  return <MeetingCall id={id} />;
}
