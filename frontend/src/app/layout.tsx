import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import QuickCapture from "./quick-capture";
import FocusMode from "./focus-mode";
import PagePersonalization from "./page-personalization";
import Campus FlowOnboarding from "./campusflow-onboarding";

export const metadata: Metadata = {
  title: { default: "Campus Flow", template: "%s | Campus Flow" },
  description: "Campus Flow rassemble tes Boxes, tes notes et tes fichiers dans un espace personnel simple et organisé.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const authenticated = Boolean(cookieStore.get("workspace_access") || cookieStore.get("workspace_refresh"));

  return (
    <html lang="fr">
      <body>
        {children}
        {authenticated ? <><QuickCapture /><FocusMode /><PagePersonalization /><Campus FlowOnboarding /></> : null}
      </body>
    </html>
  );
}
