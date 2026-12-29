import { backendFetch } from "@/lib/backend";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try { const { id } = await context.params; const response = await backendFetch(`/api/v1/designs/${encodeURIComponent(id)}/`); return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } }); }
  catch { return Response.json({ detail: "Design could not be loaded." }, { status: 503 }); }
}
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try { const { id } = await context.params; const response = await backendFetch(`/api/v1/designs/${encodeURIComponent(id)}/`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()) }); return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } }); }
  catch { return Response.json({ detail: "Design could not be saved." }, { status: 503 }); }
}
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try { const { id } = await context.params; const response = await backendFetch(`/api/v1/designs/${encodeURIComponent(id)}/`, { method: "DELETE" }); return new Response(await response.text(), { status: response.status }); }
  catch { return Response.json({ detail: "Design could not be deleted." }, { status: 503 }); }
}
