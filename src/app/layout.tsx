import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyTapDesk — NFC & QR Review Stands",
  description: "Manage NFC & QR Google review stands, brand profile pages, and tap analytics.",
  icons: {
    icon: "/images/logo-dark.png?v=2",
    apple: "/images/logo-dark.png?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('mtd_theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-[#0b0d12] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
