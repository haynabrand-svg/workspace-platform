import { backendFetch } from "@/lib/backend";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/meetings/${encodeURIComponent(id)}/token/`, {
      method: "POST",
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "We couldn't prepare your meeting connection." }, { status: 503 });
  }
}
