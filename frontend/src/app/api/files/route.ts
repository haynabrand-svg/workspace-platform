import { backendFetch } from "@/lib/backend";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const folder = searchParams.get("folder");
    const suffix = folder ? `?folder=${encodeURIComponent(folder)}` : "";
    const response = await backendFetch(`/api/v1/files/${suffix}`);
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const response = await backendFetch("/api/v1/files/", { method: "POST", body: form });
    return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json" } });
  } catch {
    return Response.json({ detail: "The Files service is currently unavailable." }, { status: 503 });
  }
}
