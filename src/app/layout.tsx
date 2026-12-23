import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NFC Review Stand",
  description: "NFC & QR Google review stand management and brand profile pages",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
