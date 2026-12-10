import { backendFetch } from "@/lib/backend";
type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/files/folders/${id}/`, { method: "DELETE" });
    return new Response(null, { status: response.status });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}
