import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyTapDesk — NFC & QR Review Stands",
  description: "Manage NFC & QR Google review stands, brand profile pages, and tap analytics.",
  icons: {
    icon: "/images/logo-light.png",
    apple: "/images/logo-light.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0b0d12] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
