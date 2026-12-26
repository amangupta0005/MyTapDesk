import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { isAuthenticatedServer } from "@/lib/auth";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { ThemeToggle } from "@/components/admin/ThemeToggle";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authed = await isAuthenticatedServer();
  if (!authed) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-100">
      <header className="sticky top-0 z-20 border-b border-[#232a38] bg-[#0b0d12]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 transition hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dark.png?v=2"
                alt="MyTapDesk"
                className="logo-for-dark h-7 w-auto object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-light.png?v=2"
                alt="MyTapDesk"
                className="logo-for-light h-7 w-auto object-contain"
              />
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                href="/admin"
                className="rounded-lg border border-[#232a38] bg-[#131720] px-3 py-1.5 text-sm font-medium text-white transition hover:border-[#334155] hover:bg-[#181d28]"
              >
                Brands
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/admin/brands/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0044ff] px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm shadow-[#0044ff]/25 transition hover:bg-[#1a56ff]"
            >
              <Plus className="h-4 w-4" />
              <span>New Brand</span>
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">{children}</main>
    </div>
  );
}
