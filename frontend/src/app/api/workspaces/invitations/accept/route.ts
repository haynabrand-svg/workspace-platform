import { backendFetch } from "@/lib/backend";

export async function POST(request: Request) {
  try {
    const response = await backendFetch("/api/v1/workspaces/invitations/accept/", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The invitation service is currently unavailable." }, { status: 503 });
  }
}
