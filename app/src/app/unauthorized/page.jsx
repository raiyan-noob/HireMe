import React from "react";
import Link from "next/link";

export const metadata = {
  title: "Unauthorized Access - HireMe",
  description: "You do not have permission to view this page on HireMe.",
};

export default function UnauthorizedPage() {
  return (
    <div className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-16 overflow-hidden">
      {/* Background Ambience */}
      <div className="dark:hidden absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-slate-50 via-white to-slate-50">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-gradient-to-tr from-rose-200/40 via-amber-200/30 to-indigo-200/30 rounded-full blur-[120px]" />
      </div>
      <div className="hidden dark:block absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-[#070a12] via-[#090d18] to-[#060910]">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-gradient-to-tr from-rose-600/15 via-amber-500/10 to-indigo-600/15 rounded-full blur-[120px]" />
      </div>

      <div className="w-full max-w-lg rounded-3xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-2xl p-8 sm:p-10 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-center mx-auto mb-5 shadow-sm">
          <svg
            className="w-8 h-8"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 mb-3">
          403 • Access Restricted
        </span>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Unauthorized Access
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-2.5 leading-relaxed">
          Your current account does not have permission to view this section. Please switch to an authorized account or return to the homepage.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Link
            href="/"
            className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/25 transition-all text-center"
          >
            Go Back Home
          </Link>
          
        </div>
      </div>
    </div>
  );
}
