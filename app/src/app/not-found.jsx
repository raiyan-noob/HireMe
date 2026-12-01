import React from "react";
import Link from "next/link";

export const metadata = {
  title: "404 - Page Not Found | HireMe",
  description: "The page you are looking for could not be found on HireMe.",
};

export default function NotFound() {
  return (
    <div className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 sm:px-6 py-16 overflow-hidden">
      {/* Light Mode Background */}
      <div className="dark:hidden absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-slate-50 via-white to-slate-50">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_75%_55%_at_50%_20%,#000_70%,transparent_100%)] opacity-55" />
        <div className="animate-float-slow absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-gradient-to-tr from-blue-300/35 via-indigo-200/35 to-violet-200/30 rounded-full blur-[120px]" />
      </div>

      {/* Dark Mode Background */}
      <div className="hidden dark:block absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-zinc-950 via-[#090d18] to-zinc-950">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_15%,#000_70%,transparent_100%)] opacity-35" />
        <div className="animate-float-slow absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-gradient-to-tr from-blue-600/20 via-indigo-600/20 to-violet-600/20 rounded-full blur-[130px]" />
      </div>

      <div className="w-full max-w-xl rounded-3xl bg-white/95 dark:bg-zinc-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-2xl p-8 sm:p-11 text-center space-y-6 animate-fade-up">
        {/* Animated 404 Emblem */}
        <div className="relative inline-flex items-center justify-center">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white shadow-xl shadow-blue-500/25 flex items-center justify-center animate-float-slow">
            <svg
              className="w-10 h-10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
              <path d="M8 11h6" />
            </svg>
          </div>
          <span className="absolute -top-2 -right-3 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500 text-white shadow-md">
            404
          </span>
        </div>

        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70">
            Route Not Found
          </span>

          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Oops! Wrong turn on your career path
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed max-w-md mx-auto">
            The page you requested could not be found or may have moved. Jump back to open opportunities or return home.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/"
            className="flex-1 py-3.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/25 transition-all text-center"
          >
            ← Back to Home
          </Link>
          <Link
            href="/jobs"
            className="flex-1 py-3.5 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 font-bold text-xs sm:text-sm border border-slate-200 dark:border-zinc-700 transition-all text-center"
          >
            Browse Jobs →
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-500 dark:text-zinc-400">
          <Link href="/company" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Companies
          </Link>
          <span>•</span>
          <Link href="/Login" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Sign In
          </Link>
          <span>•</span>
          <Link href="/SignUp" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
