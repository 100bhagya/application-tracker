import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import "@/src/reminders/cron";

export const metadata: Metadata = {
  title: "Application Tracker",
  description: "Local-first job application tracker"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

