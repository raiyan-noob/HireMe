"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth-client";

const Footer = () => {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  // Dashboard shell has its own dedicated sidebar layout
  if (pathname?.startsWith("/dashboard")) {
    return null;
  }

  const role = (session?.user?.role || "seeker").toLowerCase();
  const dashboardHref =
    role === "admin"
      ? "/dashboard/admin"
      : role === "employer"
      ? "/dashboard/employer"
      : "/dashboard/seeker";

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
    setTimeout(() => setSubscribed(false), 4000);
  };

  return (
    <footer className="relative overflow-hidden border-t border-slate-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/90 backdrop-blur-xl transition-colors">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="dark:hidden absolute -bottom-32 left-1/4 w-[480px] h-[260px] bg-blue-200/30 rounded-full blur-[110px]" />
        <div className="dark:hidden absolute -bottom-32 right-1/4 w-[440px] h-[260px] bg-indigo-200/30 rounded-full blur-[110px]" />
        <div className="hidden dark:block absolute -bottom-36 left-1/4 w-[520px] h-[280px] bg-blue-600/15 rounded-full blur-[130px]" />
        <div className="hidden dark:block absolute -bottom-36 right-1/4 w-[520px] h-[280px] bg-violet-600/15 rounded-full blur-[130px]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2/3 max-w-4xl h-[1px] bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="group inline-flex items-center gap-2.5 focus:outline-none">
              <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 shadow-lg shadow-blue-500/25 group-hover:scale-105 transition-transform duration-300">
                <svg
                  className="w-5 h-5 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  <circle cx="12" cy="13" r="1.5" fill="currentColor" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  Hire
                  <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-500 bg-clip-text text-transparent">
                    Me
                  </span>
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500 -mt-1">
                  Career Ecosystem
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed max-w-sm">
              Connecting ambitious professionals with verified employers worldwide. Transparent salary brackets, priority hiring pipelines, and modern workspace tools.
            </p>

            {/* Live Status Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>All platform services operational</span>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/jobs" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link href="/company" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Companies
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Candidate Plans
                </Link>
              </li>
              <li>
                <Link href={session?.user ? dashboardHref : "/Login"} className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  {session?.user ? "My Dashboard" : "Member Sign In"}
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/SignUp" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/dashboard/employer/create-job" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Post a Job
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-slate-600 dark:text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Interactive Job Alert / Newsletter Card */}
          <div className="lg:col-span-4">
            <div className="p-5 rounded-2xl bg-slate-50/90 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Weekly Career Digest
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                  Free
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                Get curated remote roles, salary benchmarks, and hiring company spotlights delivered weekly.
              </p>
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer shrink-0"
                >
                  Subscribe
                </button>
              </form>
              {subscribed && (
                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 animate-fade-up">
                  ✓ Subscribed! Check your inbox for this week&apos;s roles.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-12 pt-6 border-t border-slate-200/70 dark:border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-zinc-500">
          <p>© 2026 HireMe Platform. Built for ambitious talent & modern teams.</p>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="hover:text-slate-900 dark:hover:text-zinc-300 transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-slate-900 dark:hover:text-zinc-300 transition-colors">
              Privacy
            </Link>
            <Link href="/company" className="hover:text-slate-900 dark:hover:text-zinc-300 transition-colors">
              Hiring Partners
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
