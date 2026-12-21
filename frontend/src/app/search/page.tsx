import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import SearchWorkspace from "./search-workspace";

type SearchPageProps = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  const params = await searchParams;
  return <SearchWorkspace initialQuery={params.q ?? ""} />;
}
