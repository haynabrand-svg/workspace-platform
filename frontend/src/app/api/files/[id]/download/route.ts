import { backendFetch } from "@/lib/backend";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/files/${id}/download/`);
    const headers = new Headers();
    headers.set("content-type", response.headers.get("content-type") || "application/octet-stream");
    headers.set("content-disposition", response.headers.get("content-disposition") || 'attachment; filename="download"');
    headers.set("content-length", response.headers.get("content-length") || "");
    return new Response(await response.arrayBuffer(), { status: response.status, headers });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}
