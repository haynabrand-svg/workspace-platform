import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ id: string; member_id: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const { id, member_id } = await context.params;
    const body = await request.json();
    const response = await backendFetch(`/api/v1/workspaces/${id}/members/${member_id}/`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The member role service is currently unavailable." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const { id, member_id } = await context.params;
    const response = await backendFetch(`/api/v1/workspaces/${id}/members/${member_id}/`, { method: "DELETE" });
    return new Response(null, { status: response.status });
  } catch {
    return Response.json({ detail: "The member service is currently unavailable." }, { status: 503 });
  }
}
