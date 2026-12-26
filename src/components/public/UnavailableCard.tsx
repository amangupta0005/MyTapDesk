import { Store } from "lucide-react";

export function UnavailableCard({ message }: { message?: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b0d12] px-5 py-12">
      <div className="w-full max-w-sm rounded-3xl border border-[#232a38] bg-[#131720] p-8 text-center shadow-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/logo-dark.png"
          alt="MyTapDesk"
          className="mx-auto mb-6 h-10 w-auto object-contain"
        />
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#2a3242] bg-[#181d28] text-slate-400">
          <Store className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-semibold text-white">Page Unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {message ||
            "This review page is currently paused or could not be found. Please check with the business staff for assistance."}
        </p>
      </div>
    </main>
  );
}
