"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { getUsers } from "@/lib/actions/users";
import { getJobs } from "@/lib/actions/jobs";

export default function AdminCompaniesPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [employers, setEmployers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCompany, setSelectedCompany] = useState(null);

  const loading = sessionLoading || (!!user?.email && isFetching);

  useEffect(() => {
    if (!user?.email) return;
    let active = true;

    Promise.allSettled([getUsers({ role: "employer" }), getJobs()]).then(
      ([empRes, jobRes]) => {
        if (!active) return;
        if (empRes.status === "fulfilled" && Array.isArray(empRes.value)) {
          setEmployers(empRes.value);
        }
        if (jobRes.status === "fulfilled" && Array.isArray(jobRes.value)) {
          setJobs(jobRes.value);
        }
        setIsFetching(false);
      }
    );

    return () => {
      active = false;
    };
  }, [user?.email]);

  const companies = useMemo(() => {
    const map = new Map();
    employers.forEach((emp) => {
      const key = (emp.companyName || emp.name || emp.email).toLowerCase();
      map.set(key, {
        name: emp.companyName || emp.name || "Unnamed Company",
        ownerName: emp.name || "Employer",
        ownerEmail: emp.email,
        industry: emp.industry || "General",
        location: emp.location || "Worldwide",
        companySize: emp.companySize || "Not set",
        website: emp.website || "",
        jobs: [],
      });
    });

    jobs.forEach((job) => {
      const compName = (job.companyName || "Hiring Partner").trim();
      const key = compName.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        for (const item of map.values()) {
          if (
            item.ownerEmail &&
            job.employerEmail &&
            item.ownerEmail.toLowerCase() === job.employerEmail.toLowerCase()
          ) {
            entry = item;
            break;
          }
        }
      }
      if (!entry) {
        entry = {
          name: compName,
          ownerName: job.employerName || "Employer",
          ownerEmail: job.employerEmail || "",
          industry: job.category || "General",
          location: job.location || "Global",
          companySize: "Growing",
          website: "",
          jobs: [],
        };
        map.set(key, entry);
      }
      entry.jobs.push(job);
    });

    return Array.from(map.values()).sort((a, b) => b.jobs.length - a.jobs.length);
  }, [employers, jobs]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.ownerEmail.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
    );
  }, [companies, searchQuery]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            Admin Directory
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            Employer Companies
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Audit registered hiring organizations, employer accounts, and active job counts.
          </p>
        </div>

        <Link
          href="/dashboard/admin/users"
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white shadow-md shadow-violet-500/20 self-start sm:self-auto"
        >
          Manage Employer Roles →
        </Link>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search companies by name, employer email, industry, or location..."
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-violet-500"
        />
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-violet-600 border-t-transparent animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-center text-sm text-slate-500">
          No companies match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c) => (
            <div
              key={`${c.name}-${c.ownerEmail}`}
              className="p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                      {c.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                      {c.ownerEmail || "Unlinked"}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shrink-0">
                    {c.jobs.length} Jobs
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                    {c.industry}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                    📍 {c.location}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCompany(c)}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-violet-50 dark:hover:bg-violet-950/50 hover:text-violet-700 dark:hover:text-violet-300 text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                Inspect Posted Roles →
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setSelectedCompany(null)}
        >
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {selectedCompany.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Owner: {selectedCompany.ownerName} ({selectedCompany.ownerEmail})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {selectedCompany.jobs.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No jobs posted by this company yet.</p>
            ) : (
              <div className="space-y-2">
                {selectedCompany.jobs.map((job) => (
                  <div
                    key={job._id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-800 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {job.jobTitle}
                      </p>
                      <p className="text-xs text-slate-500">
                        {job.location} • {job.workplaceType} • {job.category}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      {job.featured ? "★ Featured" : "Active"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
