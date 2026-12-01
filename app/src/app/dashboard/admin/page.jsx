"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { getUsers } from "@/lib/actions/users";
import { getJobs } from "@/lib/actions/jobs";
import { getEmployerApplications } from "@/lib/actions/applications";
import { getAllPayments } from "@/lib/actions/payment";

export default function AdminDashboardOverview() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const loading = sessionLoading || (!!user?.email && isFetching);

  useEffect(() => {
    if (!user?.email) return;
    let active = true;

    Promise.allSettled([
      getUsers(),
      getJobs(),
      getEmployerApplications(),
      getAllPayments(),
    ]).then(([uRes, jRes, aRes, pRes]) => {
      if (!active) return;
      if (uRes.status === "fulfilled" && Array.isArray(uRes.value)) setUsers(uRes.value);
      if (jRes.status === "fulfilled" && Array.isArray(jRes.value)) setJobs(jRes.value);
      if (aRes.status === "fulfilled" && Array.isArray(aRes.value)) setApplications(aRes.value);
      if (pRes.status === "fulfilled" && Array.isArray(pRes.value)) setPayments(pRes.value);
      setIsFetching(false);
    });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const stats = useMemo(() => {
    const seekers = users.filter((u) => (u.role || "seeker") === "seeker").length;
    const employers = users.filter((u) => u.role === "employer").length;
    const paidUsers = users.filter((u) => u.pro || u.premium || u.plan === "pro" || u.plan === "premium").length;
    const totalRevenue = payments.reduce((sum, p) => {
      const amount = Number(p.amountTotal ?? p.amount ?? 0);
      return sum + (amount > 500 ? amount / 100 : amount);
    }, 0);

    return {
      totalUsers: users.length,
      seekers,
      employers,
      totalJobs: jobs.length,
      totalApps: applications.length,
      paidUsers,
      totalRevenue,
      transactions: payments.length,
    };
  }, [users, jobs, applications, payments]);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative max-w-6xl mx-auto space-y-6 pb-12"
    >
      {isHovered && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 hidden sm:block"
          style={{
            background: `radial-gradient(560px circle at ${mousePos.x}px ${mousePos.y}px, rgba(124, 58, 237, 0.07), transparent 45%)`,
          }}
        />
      )}

      {/* Admin Hero Command Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 text-white shadow-xl animate-fade-up">
        <div className="pointer-events-none absolute -right-14 -top-14 w-64 h-64 rounded-full bg-white/15 blur-2xl" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/15 border border-white/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Superadmin Console
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Platform Command Center
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100 max-w-xl">
              Monitor live platform growth, moderate job postings and company accounts, review Stripe revenue, and manage admin profile credentials.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/dashboard/admin/users"
              className="px-5 py-3 rounded-xl bg-white text-violet-700 font-bold text-xs sm:text-sm shadow-lg hover:bg-slate-50 transition-all"
            >
              Manage Users
            </Link>
            <Link
              href="/dashboard/admin/profile"
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm transition-all"
            >
              Admin Profile →
            </Link>
          </div>
        </div>
      </div>

      {/* Live Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
        {[
          {
            label: "Registered Users",
            value: loading ? "..." : stats.totalUsers,
            sub: `${stats.seekers} seekers • ${stats.employers} employers`,
            color: "text-violet-600 dark:text-violet-400",
          },
          {
            label: "Published Jobs",
            value: loading ? "..." : stats.totalJobs,
            sub: "Across all verified employers",
            color: "text-blue-600 dark:text-blue-400",
          },
          {
            label: "Total Applications",
            value: loading ? "..." : stats.totalApps,
            sub: "Platform-wide submissions",
            color: "text-indigo-600 dark:text-indigo-400",
          },
          {
            label: "Verified Revenue",
            value: loading ? "..." : `$${stats.totalRevenue.toFixed(0)}`,
            sub: `${stats.transactions} transactions • ${stats.paidUsers} paid`,
            color: "text-emerald-600 dark:text-emerald-400",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="p-5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              {item.label}
            </p>
            <p className={`text-2xl sm:text-3xl font-black mt-2 ${item.color}`}>
              {item.value}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
              {item.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Navigation Modules Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-fade-up">
        {[
          {
            title: "Users & Roles",
            desc: "Inspect accounts, promote or adjust seeker/employer roles, and manage subscriptions.",
            href: "/dashboard/admin/users",
            badge: `${stats.totalUsers} Users`,
          },
          {
            title: "Companies Directory",
            desc: "Audit employer organizations, hiring volume, and verified company profiles.",
            href: "/dashboard/admin/companies",
            badge: `${stats.employers} Employers`,
          },
          {
            title: "Jobs Moderation",
            desc: "Promote featured positions, inspect compensation details, or remove non-compliant jobs.",
            href: "/dashboard/admin/jobs",
            badge: `${stats.totalJobs} Jobs`,
          },
          {
            title: "Stripe Payments",
            desc: "Track Pro & Premium VIP purchases, verified session IDs, and revenue totals.",
            href: "/dashboard/admin/payments",
            badge: `${stats.transactions} Invoices`,
          },
          {
            title: "Admin Profile",
            desc: "Manage your superadmin identity card, department details, and security notes.",
            href: "/dashboard/admin/profile",
            badge: "Superadmin",
          },
          {
            title: "Platform Settings",
            desc: "Configure RBAC governance, moderation alerts, and workspace preferences.",
            href: "/dashboard/admin/settings",
            badge: "RBAC Active",
          },
        ].map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className="group p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm hover:shadow-xl hover:border-violet-400 dark:hover:border-violet-500/50 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/70 dark:border-violet-800/60">
                  {mod.badge}
                </span>
                <span className="text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-400 group-hover:translate-x-1 transition-all">
                  →
                </span>
              </div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                {mod.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                {mod.desc}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
