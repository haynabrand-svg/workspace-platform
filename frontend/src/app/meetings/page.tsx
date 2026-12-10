import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import MeetingRooms from "./meeting-rooms";

export default async function MeetingRoomsPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <MeetingRooms />;
}
