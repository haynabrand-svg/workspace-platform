import { backendFetch } from "@/lib/backend";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/files/${id}/preview/`);
    const headers = new Headers();
    headers.set("content-type", response.headers.get("content-type") || "application/octet-stream");
    headers.set("content-disposition", response.headers.get("content-disposition") || "inline");
    headers.set("x-content-type-options", "nosniff");
    headers.set("content-security-policy", "sandbox; default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:; media-src data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'");
    headers.set("cache-control", "private, no-store");
    return new Response(await response.arrayBuffer(), { status: response.status, headers });
  } catch {
    return Response.json({ detail: "Le service de fichiers est momentanément indisponible." }, { status: 503 });
  }
}
