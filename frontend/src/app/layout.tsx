import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import QuickCapture from "./quick-capture";
import FocusMode from "./focus-mode";

export const metadata: Metadata = {
  title: "Workspace Platform",
  description: "A modular digital workspace for organizing and collaborating.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const authenticated = Boolean(cookieStore.get("workspace_access") || cookieStore.get("workspace_refresh"));

  return (
    <html lang="en">
      <body>
        {children}
        {authenticated ? <><QuickCapture /><FocusMode /></> : null}
      </body>
    </html>
  );
}
