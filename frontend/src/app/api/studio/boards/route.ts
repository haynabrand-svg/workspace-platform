import { backendFetch } from "@/lib/backend";

export async function GET() {
  try {
    const response = await backendFetch("/api/v1/workspaces/studio/boards/");
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "Student Studio is currently unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const response = await backendFetch("/api/v1/workspaces/studio/boards/", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(await request.json()),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "Student Studio is currently unavailable." }, { status: 503 });
  }
}
