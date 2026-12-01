"use client";

import React from "react";
import Link from "next/link";

export default function DashboardError({ reset }) {
  return (
    <div className="min-h-[65vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white/95 dark:bg-zinc-900/95 border border-slate-200/80 dark:border-zinc-800 shadow-xl p-8 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-2xl font-black">
          !
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Dashboard Connection Interrupted
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400">
            A temporary server connection delay occurred while loading this page. Click below to retry cleanly.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm shadow-md cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="flex-1 py-3 px-4 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs sm:text-sm"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
