import React from "react";
import Link from "next/link";

export const metadata = {
  title: "Privacy Policy - HireMe",
  description: "How HireMe collects, stores, and protects candidate and employer data.",
};

export default function PrivacyPage() {
  return (
    <div className="relative min-h-[calc(100vh-5rem)] py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="dark:hidden absolute inset-0 -z-10 bg-gradient-to-b from-slate-50 via-white to-slate-50" />
      <div className="hidden dark:block absolute inset-0 -z-10 bg-gradient-to-b from-zinc-950 via-[#090d18] to-zinc-950" />

      <div className="max-w-3xl mx-auto rounded-3xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 p-8 sm:p-10 shadow-xl space-y-6 animate-fade-up">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-zinc-800 pb-5">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Privacy
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              Privacy Policy
            </h1>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
          >
            ← Back Home
          </Link>
        </div>

        <div className="space-y-4 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
          <p>
            HireMe respects your privacy and limits personal data access by authenticated user role. Candidates control which applications they submit and may withdraw applications at any time.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
            1. Data Isolation
          </h2>
          <p>
            Employers can only inspect applications submitted directly to their own posted job openings. Candidate payment statuses and personal billing logs are visible solely to the account holder.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
            2. Payment Security
          </h2>
          <p>
            Payment processing is handled exclusively through Stripe. HireMe never stores raw credit card numbers or security codes on our application servers.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
            3. Profile Updates
          </h2>
          <p>
            You can update or clear optional profile fields from your Seeker, Employer, or Admin profile workspace at any time.
          </p>
        </div>
      </div>
    </div>
  );
}
