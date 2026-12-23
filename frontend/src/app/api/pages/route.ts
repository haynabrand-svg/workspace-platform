import { backendFetch } from "@/lib/backend";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const box = searchParams.get("box");
    const suffix = box ? `?box=${encodeURIComponent(box)}` : "";
    const response = await backendFetch(`/api/v1/pages/${suffix}`);
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Pages service is currently unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const response = await backendFetch("/api/v1/pages/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Pages service is currently unavailable." }, { status: 503 });
  }
}
