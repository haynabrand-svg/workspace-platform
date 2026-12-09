import { backendFetch } from "@/lib/backend";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const payload = await request.json().catch(() => ({}));
    const response = await backendFetch(`/api/v1/meetings/${encodeURIComponent(id)}/token/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "We couldn't prepare your meeting connection." }, { status: 503 });
  }
}
