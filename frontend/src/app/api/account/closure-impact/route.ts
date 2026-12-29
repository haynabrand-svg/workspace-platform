import { backendFetch } from "@/lib/backend";

export async function GET() {
  try {
    const response = await backendFetch("/api/v1/auth/closure/impact/");
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json", "cache-control": "no-store, private" },
    });
  } catch {
    return Response.json({ detail: "L'analyse du compte est momentanément indisponible." }, { status: 503 });
  }
}
