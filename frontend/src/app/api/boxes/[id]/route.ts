import { backendFetch } from "@/lib/backend";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/boxes/${id}/`);
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "The Boxes service is currently unavailable." }, { status: 503 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const payload = await request.json();
    const response = await backendFetch(`/api/v1/boxes/${id}/`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return Response.json({ detail: "The Boxes service is currently unavailable." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/boxes/${id}/`, { method: "DELETE" });
    return new Response(null, { status: response.status });
  } catch {
    return Response.json({ detail: "The Boxes service is currently unavailable." }, { status: 503 });
  }
}
