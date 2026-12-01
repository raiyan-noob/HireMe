"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getJobs, updateJob, deleteJob } from "@/lib/actions/jobs";

export default function AdminJobsPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [jobs, setJobs] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState("all"); // "all" | "featured" | "remote"
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const loading = sessionLoading || (!!user?.email && isFetching);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!user?.email) return;
    let active = true;

    getJobs()
      .then((data) => {
        if (!active) return;
        setJobs(Array.isArray(data) ? data : []);
        setIsFetching(false);
      })
      .catch(() => {
        if (active) setIsFetching(false);
      });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return jobs.filter((job) => {
      if (filterMode === "featured" && !job.featured) return false;
      if (
        filterMode === "remote" &&
        !String(job.workplaceType || "").toLowerCase().includes("remote")
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (job.jobTitle || "").toLowerCase().includes(q) ||
        (job.companyName || "").toLowerCase().includes(q) ||
        (job.employerEmail || "").toLowerCase().includes(q) ||
        (job.category || "").toLowerCase().includes(q)
      );
    });
  }, [jobs, searchQuery, filterMode]);

  const handleToggleFeatured = async (job) => {
    setBusyId(job._id);
    try {
      await updateJob(job._id, { featured: !job.featured });
      setJobs((prev) =>
        prev.map((j) => (j._id === job._id ? { ...j, featured: !job.featured } : j))
      );
      showToast(
        !job.featured ? `"${job.jobTitle}" marked as Featured.` : `Removed Featured from "${job.jobTitle}".`
      );
    } catch (err) {
      showToast(err.message || "Failed to update job", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteJob = async (job) => {
    setBusyId(job._id);
    try {
      await deleteJob(job._id);
      setJobs((prev) => prev.filter((j) => j._id !== job._id));
      showToast(`Deleted "${job.jobTitle}" permanently.`);
    } catch (err) {
      showToast(err.message || "Failed to delete job", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-fade-up">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-bold ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-emerald-600 text-white border-emerald-500"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Content Moderation
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            Platform Jobs Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Promote verified jobs to Featured status or remove listings across all employer accounts.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-center self-start sm:self-auto">
          <div className="text-xl font-black text-blue-600 dark:text-blue-400">{jobs.length}</div>
          <div className="text-[10px] font-bold uppercase text-slate-500">Total Roles</div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search job title, company, employer email, or category..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-blue-500"
        />
        <div className="flex gap-2">
          {[
            { id: "all", label: "All" },
            { id: "featured", label: "★ Featured" },
            { id: "remote", label: "🌍 Remote" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                filterMode === tab.id
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border-slate-200 dark:border-zinc-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-center text-sm text-slate-500">
          No jobs match the active filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJobs.map((job) => (
            <div
              key={job._id}
              className="p-5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {job.jobTitle}
                  </h2>
                  {job.featured && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
                      ★ Featured
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  <span className="font-bold text-slate-700 dark:text-zinc-200">
                    {job.companyName || "Company"}
                  </span>{" "}
                  • {job.location || "Remote"} • {job.workplaceType || "Flexible"} •{" "}
                  {job.employerEmail || "No employer email"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId === job._id}
                  onClick={() => handleToggleFeatured(job)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
                    job.featured
                      ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                      : "bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-zinc-700 hover:bg-amber-50"
                  }`}
                >
                  {job.featured ? "Unfeature" : "★ Feature"}
                </button>
                <button
                  type="button"
                  disabled={busyId === job._id}
                  onClick={() => handleDeleteJob(job)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-60"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
