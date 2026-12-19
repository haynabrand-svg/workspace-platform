import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import BoxDetail from "./box-detail";

type PageProps = { params: Promise<{ id: string }> };

export default async function BoxDetailPage({ params }: PageProps) {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  const { id } = await params;
  return <BoxDetail id={id} />;
}
