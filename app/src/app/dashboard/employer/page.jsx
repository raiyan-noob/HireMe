"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { getEmployerJobs } from "@/lib/actions/jobs";
import { getEmployerApplications } from "@/lib/actions/applications";

export default function EmployerOverviewPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const loading = sessionLoading || (!!user?.email && isFetching);

  useEffect(() => {
    if (!user?.email) return;

    let active = true;
    Promise.allSettled([
      getEmployerJobs(user.email),
      getEmployerApplications(user.email),
    ]).then(([jobsRes, appsRes]) => {
      if (!active) return;
      if (jobsRes.status === "fulfilled" && Array.isArray(jobsRes.value)) {
        setJobs(jobsRes.value);
      }
      if (appsRes.status === "fulfilled" && Array.isArray(appsRes.value)) {
        setApplications(appsRes.value);
      }
      setIsFetching(false);
    });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const metrics = useMemo(() => {
    const pending = applications.filter((a) => (a.status || "pending") === "pending").length;
    const shortlisted = applications.filter((a) =>
      ["shortlisted", "interview", "accepted"].includes((a.status || "").toLowerCase())
    ).length;
    const remoteJobs = jobs.filter((j) =>
      String(j.workplaceType || "").toLowerCase().includes("remote")
    ).length;
    return {
      activeJobs: jobs.length,
      totalApps: applications.length,
      pendingReview: pending,
      shortlistedOrMore: shortlisted,
      remoteJobs,
    };
  }, [jobs, applications]);

  const companyDisplay = user?.companyName || user?.name || "Employer Workspace";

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
            background: `radial-gradient(560px circle at ${mousePos.x}px ${mousePos.y}px, rgba(59, 130, 246, 0.06), transparent 45%)`,
          }}
        />
      )}

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-xl animate-fade-up">
        <div className="pointer-events-none absolute -right-12 -top-12 w-60 h-60 rounded-full bg-white/15 blur-2xl" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/15 border border-white/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Employer Hiring Suite
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Welcome back, {companyDisplay}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
              Track your live job postings, prioritize VIP & Pro candidates, and manage your hiring brand in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/dashboard/employer/create-job"
              className="px-5 py-3 rounded-xl bg-white text-indigo-700 font-bold text-xs sm:text-sm shadow-lg hover:bg-slate-50 transition-all"
            >
              + Post New Job
            </Link>
            <Link
              href="/dashboard/employer/profile"
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm transition-all"
            >
              Company Profile
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up">
        {[
          {
            label: "Posted Jobs",
            value: loading ? "..." : metrics.activeJobs,
            sub: `${metrics.remoteJobs} remote friendly`,
            color: "text-blue-600 dark:text-blue-400",
          },
          {
            label: "Total Applications",
            value: loading ? "..." : metrics.totalApps,
            sub: "Priority sorted",
            color: "text-indigo-600 dark:text-indigo-400",
          },
          {
            label: "Pending Review",
            value: loading ? "..." : metrics.pendingReview,
            sub: "Awaiting decision",
            color: "text-amber-600 dark:text-amber-400",
          },
          {
            label: "Shortlisted & Active",
            value: loading ? "..." : metrics.shortlistedOrMore,
            sub: "Interview / Accepted",
            color: "text-emerald-600 dark:text-emerald-400",
          },
        ].map((card) => (
          <div
            key={card.label}
            className="p-5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              {card.label}
            </p>
            <p className={`text-2xl sm:text-3xl font-black mt-2 ${card.color}`}>
              {card.value}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Actions & Recent Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
        {/* Recent Applicants */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Recent Candidate Submissions
            </h2>
            <Link
              href="/dashboard/employer/applications"
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              View Pipeline →
            </Link>
          </div>

          {loading ? (
            <div className="py-10 flex justify-center">
              <div className="w-7 h-7 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
            </div>
          ) : applications.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-600 dark:text-zinc-300">
                No applications received yet
              </p>
              <p className="text-xs text-slate-400 dark:text-zinc-500">
                Candidates who apply to your posted positions will appear here ranked by tier.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 5).map((app) => (
                <div
                  key={app._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-800"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {app.name || app.email}
                      </span>
                      {app.priorityScore >= 3 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                          👑 VIP
                        </span>
                      ) : app.priorityScore === 2 ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                          ★ PRO
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                      Applied for <span className="font-semibold">{app.jobTitle || "Role"}</span>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold capitalize bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 self-start sm:self-auto shrink-0">
                    {app.status || "pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Postings & Shortcuts */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Your Active Listings
              </h2>
              <Link
                href="/dashboard/employer/manage-jobs"
                className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Manage All →
              </Link>
            </div>

            {jobs.length === 0 && !loading ? (
              <p className="text-xs text-slate-500 dark:text-zinc-400 py-4">
                You haven&apos;t posted any roles yet. Create your first listing to start receiving applications.
              </p>
            ) : (
              <div className="space-y-2.5">
                {jobs.slice(0, 4).map((job) => (
                  <div
                    key={job._id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/60 dark:border-zinc-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {job.jobTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        {job.workplaceType || "Flexible"} • {job.employmentType || "Full-time"}
                      </p>
                    </div>
                    {job.featured && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 shrink-0">
                        Featured
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
