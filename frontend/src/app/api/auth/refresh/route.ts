import { cookies } from "next/headers";
import { refreshAuthSession } from "@/lib/backend";

export async function POST() {
  const result = await refreshAuthSession(await cookies());

  if (result === "refreshed") {
    return Response.json({ authenticated: true });
  }
  if (result === "invalid" || result === "missing") {
    return Response.json({ authenticated: false }, { status: 401 });
  }
  return Response.json(
    { detail: "Le service d'authentification est momentanément indisponible." },
    { status: 503 },
  );
}
