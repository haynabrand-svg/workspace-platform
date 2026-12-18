import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params;
  const response = await backendFetch(`/api/v1/workspaces/studio/boards/${id}/`);
  return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  const response = await backendFetch(`/api/v1/workspaces/studio/boards/${id}/`, {
    method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()),
  });
  return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
}

export async function DELETE(_request: Request, context: Context) {
  const { id } = await context.params;
  const response = await backendFetch(`/api/v1/workspaces/studio/boards/${id}/`, { method: "DELETE" });
  return new Response(null, { status: response.status });
}
