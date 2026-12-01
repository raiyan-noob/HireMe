import React from "react";

export default function Loading() {
  return (
    <div className="relative min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center px-4 py-16 overflow-hidden">
      {/* Light Mode Background */}
      <div className="dark:hidden absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-slate-50 via-white to-slate-50">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[680px] h-[340px] bg-gradient-to-tr from-blue-300/30 via-indigo-200/30 to-violet-200/30 rounded-full blur-[110px]" />
      </div>

      {/* Dark Mode Background */}
      <div className="hidden dark:block absolute inset-0 -z-10 pointer-events-none bg-gradient-to-b from-zinc-950 via-[#090d18] to-zinc-950">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[680px] h-[340px] bg-gradient-to-tr from-blue-600/20 via-indigo-600/20 to-violet-600/20 rounded-full blur-[120px]" />
      </div>

      <div className="flex flex-col items-center gap-5 animate-fade-up">
        {/* Orbiting Ring & Brand Badge */}
        <div className="relative flex items-center justify-center w-20 h-20">
          <div className="absolute inset-0 rounded-3xl border-2 border-blue-500/25 dark:border-blue-400/20 animate-ping" />
          <div className="absolute inset-1 rounded-2xl border-2 border-t-blue-600 border-r-indigo-600 border-b-transparent border-l-transparent animate-spin" />
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
            <svg
              className="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
          </div>
        </div>

        {/* Loading Progress Bar & Caption */}
        <div className="text-center space-y-2.5">
          <div className="text-base font-black tracking-tight text-slate-900 dark:text-white">
            Hire<span className="text-blue-600 dark:text-blue-400">Me</span>
          </div>
          <div className="w-44 h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden mx-auto">
            <div className="w-1/2 h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600 animate-shimmer" />
          </div>
          <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
            Loading workspace...
          </p>
        </div>
      </div>
    </div>
  );
}
