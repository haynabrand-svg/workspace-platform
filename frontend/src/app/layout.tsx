import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import QuickCapture from "./quick-capture";
import FocusMode from "./focus-mode";
import PagePersonalization from "./page-personalization";
import CampusFlowOnboarding from "./campusflow-onboarding";

export const metadata: Metadata = {
  title: "CampusFlow",
  description: "Your student workspace, from school life to future opportunities.",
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
        {authenticated ? <><QuickCapture /><FocusMode /><PagePersonalization /><CampusFlowOnboarding /></> : null}
      </body>
    </html>
  );
}
