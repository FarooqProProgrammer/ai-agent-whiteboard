import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Agent Whiteboard — Visual Multi-Agent Studio",
  description:
    "Infinite visual whiteboard for designing, generating, and running multi-agent AI workflows.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="h-full overflow-hidden bg-background text-foreground font-sans">{children}</body>
    </html>
  );
}
