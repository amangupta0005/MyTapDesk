import { Store } from "lucide-react";

export function UnavailableCard({ message }: { message?: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <Store className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">
          Page Unavailable
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {message ||
            "This review page is currently paused or could not be found. Please check with the business staff for assistance."}
        </p>
      </div>
    </main>
  );
}
