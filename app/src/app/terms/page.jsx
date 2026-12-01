import React from "react";
import Link from "next/link";

export const metadata = {
  title: "Terms of Service - HireMe",
  description: "Terms of service and usage policies for the HireMe hiring platform.",
};

export default function TermsPage() {
  return (
    <div className="relative min-h-[calc(100vh-5rem)] py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="dark:hidden absolute inset-0 -z-10 bg-gradient-to-b from-slate-50 via-white to-slate-50" />
      <div className="hidden dark:block absolute inset-0 -z-10 bg-gradient-to-b from-zinc-950 via-[#090d18] to-zinc-950" />

      <div className="max-w-3xl mx-auto rounded-3xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 p-8 sm:p-10 shadow-xl space-y-6 animate-fade-up">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-zinc-800 pb-5">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Legal
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              Terms of Service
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
            Welcome to HireMe. By creating an account or accessing our platform, you agree to provide accurate account information and respect role boundaries across candidate, employer, and administrative workspaces.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
            1. Verified Listings & Fair Use
          </h2>
          <p>
            Employers must only publish genuine employment opportunities with clear compensation details. Automated scraping, spam applications, or misrepresentation of role credentials are prohibited.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
            2. Candidate Memberships & Billing
          </h2>
          <p>
            Pro and Premium VIP memberships unlock elevated application limits and priority candidate visibility through Stripe Checkout. Billing history and active entitlements remain available in your seeker dashboard.
          </p>
          <h2 className="text-base font-bold text-slate-900 dark:text-white pt-2">
            3. Account Responsibility
          </h2>
          <p>
            You are responsible for safeguarding your login credentials. Platform administrators reserve the right to moderate postings or suspend accounts that violate platform integrity.
          </p>
        </div>
      </div>
    </div>
  );
}
