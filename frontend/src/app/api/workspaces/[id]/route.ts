import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/workspaces/${id}/`);
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Workspaces service is currently unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/workspaces/${id}/`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Workspaces service is currently unavailable." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/workspaces/${id}/`, { method: "DELETE" });
    return new Response(null, { status: response.status });
  } catch {
    return Response.json({ detail: "The Workspaces service is currently unavailable." }, { status: 503 });
  }
}
