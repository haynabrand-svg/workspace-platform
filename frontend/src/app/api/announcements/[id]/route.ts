import { backendFetch } from "@/lib/backend";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!/^\\d+$/.test(id)) return Response.json({ detail: "Invalid announcement id." }, { status: 400 });
    const payload = await request.json();
    const response = await backendFetch(`/api/v1/announcements/${id}/`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Announcements service is currently unavailable." }, { status: 503 });
  }
}
