import { backendFetch } from "@/lib/backend";

type RouteContext = { params: Promise<{ id: string; invitationId: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id, invitationId } = await context.params;
    const response = await backendFetch(
      `/api/v1/meetings/${encodeURIComponent(id)}/invitations/${encodeURIComponent(invitationId)}/`,
      { method: "DELETE" },
    );
    if (response.status === 204) return new Response(null, { status: 204 });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "The meeting invitation service is unavailable." }, { status: 503 });
  }
}
