import { cookies } from "next/headers";
import { setAuthCookies } from "@/lib/backend";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const registration = await fetch(`${API_BASE_URL}/api/v1/auth/register/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    if (!registration.ok) {
      return new Response(await registration.text(), {
        status: registration.status,
        headers: { "content-type": "application/json" },
      });
    }

    const login = await fetch(`${API_BASE_URL}/api/v1/auth/token/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: payload.username, password: payload.password }),
      cache: "no-store",
    });
    if (!login.ok) {
      return Response.json({ detail: "Your account was created, but automatic sign-in failed. Please sign in." }, { status: 502 });
    }
    setAuthCookies(await cookies(), await login.json());
    return Response.json({ authenticated: true }, { status: 201 });
  } catch {
    return Response.json({ detail: "The authentication service is unavailable." }, { status: 503 });
  }
}
