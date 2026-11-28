import { cookies } from "next/headers";
import { setAuthCookies } from "@/lib/backend";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/token/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) {
      return Response.json({ detail: "Incorrect username or password." }, { status: response.status });
    }
    setAuthCookies(await cookies(), data);
    return Response.json({ authenticated: true });
  } catch {
    return Response.json({ detail: "The authentication service is unavailable." }, { status: 503 });
  }
}
