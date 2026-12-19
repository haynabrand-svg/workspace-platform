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
    headers.set("content-security-policy", "sandbox allow-scripts; default-src 'self' data: blob: https:; script-src 'unsafe-inline' https: blob:; style-src 'unsafe-inline' https:; img-src data: blob: https:; font-src data: https:; connect-src https:; media-src data: blob: https:; object-src 'none'; base-uri 'none'; form-action 'none'");
    headers.set("cache-control", "private, no-store");
    return new Response(await response.arrayBuffer(), { status: response.status, headers });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}
