"use client";

export default function LogoutButton() {
  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  return <button className="logout-button" type="button" onClick={() => void signOut()}>Sign out</button>;
}
