import { backendFetch } from "@/lib/backend";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const response = await backendFetch(`/api/v1/workspaces/${id}/invitations/`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The invitations service is currently unavailable." }, { status: 503 });
  }
}
